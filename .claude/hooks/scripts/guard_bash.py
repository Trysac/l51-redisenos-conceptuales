"""PreToolUse hook for Bash and PowerShell commands.

Blocks (exit 2, reason on stderr) when a command:

1. pipes a download into an interpreter (`curl ... | sh`, `bash <(curl ...)`, `iwr ... | iex`);
2. deletes recursively outside the repository or the repository root itself (`rm -rf`,
   `Remove-Item -Recurse`); the scratchpad and the temp directory are allowed;
3. force-pushes to `main`/`master` (explicit refspec, `+main`, or no refspec while on main);
4. writes to a secret env file (`> .env`, `tee .env`, `cp x .env`, `sed -i .env`, `Set-Content .env`);
5. writes into `evidence/` by hand (allowed only for the `release-and-evidence` skill scripts);
6. prints secrets: bare `env`/`printenv`/`set`/`export -p`, `Get-ChildItem env:`, `echo $X_TOKEN`,
   `printenv X_KEY`, `cat .env`;
7. stages or commits a secret env file (`git add .env`, `git commit` with `.env` staged or tracked).

Heuristic by design: it stops accidents of an honest agent, it is not a sandbox.
"""

from __future__ import annotations

import re
import shlex
import subprocess
import sys

from hooklib import (
    block,
    extra_roots,
    is_evidence,
    is_secret_env_file,
    is_within,
    norm,
    project_dir,
    read_payload,
    resolve,
)

SEPARATORS = {";", "&&", "||", "&", "\n", "(", ")", "{", "}"}
REDIRECTS = {">", ">>", ">|", "&>", "&>>", "1>", "2>", "1>>", "2>>"}
SHELLS = {
    "sh",
    "bash",
    "zsh",
    "dash",
    "ksh",
    "fish",
    "python",
    "python3",
    "py",
    "node",
    "perl",
    "ruby",
}
PS_EVAL = {
    "iex",
    "invoke-expression",
    "pwsh",
    "powershell",
    "powershell.exe",
    "pwsh.exe",
}
DOWNLOADERS = {
    "curl",
    "wget",
    "iwr",
    "irm",
    "invoke-webrequest",
    "invoke-restmethod",
    "fetch",
}
WRAPPERS = {"sudo", "command", "builtin", "exec", "nohup", "time", "&"}
# Redirection operators as the tokenizer emits them; their target (and a leading fd number) is
# not an argument of the command.
REDIRECT_OPS = {">", ">>", ">|", "<", "<<", "<<<", "&>", "&>>", ">&", "<&", "<>"}
# Secret-looking variable names. A credential word anywhere in the name counts (PGPASSWORD,
# SECRET_KEY_BASE, APITOKEN, HTTP_AUTHORIZATION, OAUTH_CLIENT_SECRET); PASS, PAT and SESSION_ID
# count only as whole segments (DB_PASS, GITHUB_PAT; not PATH or PASSTHROUGH). Not secrets:
# AUTHOR fields (AUTH followed by OR, unless it is AUTHORIZATION), the SSH agent socket, desktop
# session metadata and paths to files or directories.
_SECRET_WORD = re.compile(
    r"(?i)(KEY|TOKEN|SECRET|PASSW(OR)?D|CREDENTIAL|PRIVATE|COOKIE|AUTH(?!OR(?!IZ)))"
    r"|(?i:(^|_)(PASS|PAT|SESSION_?ID)(_|$))"
)
_NOT_SECRET = re.compile(r"(?i)^(SSH_AUTH_SOCK|\w+_(FILE|PATH|DIR))$")


def is_secret_name(name: str) -> bool:
    return bool(_SECRET_WORD.search(name)) and not _NOT_SECRET.match(name)


# `${NAME:+set}` only says whether NAME is set, so it does not print the value.
VAR_REF = re.compile(r"\$(\{)?([A-Za-z_][A-Za-z0-9_]*)(:\+)?")
PS_ENV_REF = re.compile(r"(?i)\$env:([A-Za-z_][A-Za-z0-9_]*)")
PRINTERS = {
    "echo",
    "printf",
    "print",
    "write-host",
    "write-output",
    "write-error",
    "say",
    "cat",
}
READERS = {
    "cat",
    "less",
    "more",
    "head",
    "tail",
    "type",
    "get-content",
    "gc",
    "bat",
    "nl",
    "strings",
    "grep",
    "rg",
}
RELEASE_SCRIPTS = re.compile(r"skills/release-and-evidence/scripts/")
PROTECTED_BRANCHES = {"main", "master"}


class FdNumber(str):
    """A digit word written directly against a redirection (`2` in `2>`): the fd, not an argument."""


class _Lexer(shlex.shlex):
    def read_token(self) -> str:
        token = super().read_token()
        # A word ended by a punctuation char leaves that char pushed back; whitespace leaves none.
        # So `2>x` ends `2` with `>` pending, while `2 >x` (an argument, then a redirect) does not.
        pending = self._pushback_chars[-1] if self._pushback_chars else ""
        if token and token.isdigit() and pending in {"<", ">"}:
            return FdNumber(token)
        return token


def tokenize(command: str) -> list[str]:
    text = command.replace("\r", "").replace("\\\n", " ").replace("\n", " ; ")
    lexer = _Lexer(text, posix=True, punctuation_chars=";&|<>()")
    lexer.whitespace_split = True
    lexer.commenters = ""
    try:
        return list(lexer)
    except ValueError:  # unbalanced quotes: fall back to a plain split
        return text.split()


def segments(tokens: list[str]) -> list[list[list[str]]]:
    """Commands as pipelines: [[stage tokens, ...], ...]."""
    pipelines: list[list[list[str]]] = []
    stages: list[list[str]] = []
    current: list[str] = []
    for tok in tokens:
        if tok in SEPARATORS or (tok.startswith(";") and set(tok) <= {";"}):
            if current:
                stages.append(current)
            if stages:
                pipelines.append(stages)
            stages, current = [], []
        elif tok in {"|", "|&"}:
            if current:
                stages.append(current)
            current = []
        else:
            current.append(tok)
    if current:
        stages.append(current)
    if stages:
        pipelines.append(stages)
    return pipelines


def head(stage: list[str]) -> tuple[str, list[str]]:
    """Command name (lower-case, path stripped) and its arguments, skipping wrappers and VAR=x."""
    i = 0
    while i < len(stage) and (
        stage[i].lower() in WRAPPERS or re.match(r"^[A-Za-z_][A-Za-z0-9_]*=", stage[i])
    ):
        i += 1
    if i >= len(stage):
        return "", []
    name = norm(stage[i]).rsplit("/", 1)[-1].lower()
    return name, stage[i + 1 :]


def strip_redirects(stage: list[str]) -> list[str]:
    """The stage without redirections: `2>/dev/null`, `> out.txt`, `2>&1` are not arguments."""
    kept: list[str] = []
    skip_next = False
    for i, tok in enumerate(stage):
        if skip_next:
            skip_next = False
            continue
        if tok in REDIRECT_OPS:
            if (
                kept
                and isinstance(kept[-1], FdNumber)
                and i > 0
                and stage[i - 1] is kept[-1]
            ):
                kept.pop()  # the fd number written against the operator (`2` in `2>`)
            skip_next = True
            continue
        kept.append(tok)
    return kept


class Context:
    def __init__(self, payload: dict) -> None:
        self.root = project_dir(payload)
        self.cwd = resolve(payload.get("cwd") or self.root, self.root)
        self.extra = extra_roots(payload)
        self.command = str((payload.get("tool_input") or {}).get("command") or "")

    def path(self, raw: str, base: str | None = None) -> str:
        raw = re.sub(r"^\$\{?HOME\}?", "~", raw)
        return resolve(raw, base or self.cwd)


def is_safe_json_filter(name: str, args: list[str]) -> bool:
    """The only interpreter use allowed after a download: `python -m json.tool [options]`.

    Deciding which interpreter invocations are safe is open-ended (shell options, `-c` programs
    that read stdin, PowerShell `$input | iex`, ...), so every other interpreter stage after a
    downloader is blocked, as the guard did originally. Use `jq` to filter JSON otherwise.
    """
    args = strip_redirects(args)
    return (
        name in {"python", "python3", "py"}
        and len(args) >= 2
        and args[0] == "-m"
        and args[1] == "json.tool"
        and all(a.startswith("-") for a in args[2:])
    )


def runs_downloaded_code(name: str, args: list[str]) -> bool:
    return (name in SHELLS or name in PS_EVAL) and not is_safe_json_filter(name, args)


def check_download_pipe(ctx: Context, pipelines: list[list[list[str]]]) -> str | None:
    for stages in pipelines:
        heads = [head(s) for s in stages]
        for i, (name, _) in enumerate(heads):
            if name in DOWNLOADERS and any(
                runs_downloaded_code(n, a) for n, a in heads[i + 1 :]
            ):
                return "piping a download into an interpreter (curl | sh); download, review, then run."
    text = ctx.command
    if re.search(r"<\(\s*(curl|wget)\b", text) or re.search(
        r"\b(ba|z|da)?sh\b[^|;&\n]*\$\(\s*(curl|wget)\b", text
    ):
        return "executing a downloaded script (bash <(curl ...)); download, review, then run."
    if re.search(
        r"(?i)\b(iex|invoke-expression)\b[^;\n]*\b(iwr|irm|invoke-webrequest|invoke-restmethod)\b",
        text,
    ):
        return (
            "executing a downloaded script (iex (iwr ...)); download, review, then run."
        )
    return None


def _rm_targets(name: str, args: list[str]) -> list[str] | None:
    """Targets of a recursive delete, or None when the stage is not one."""
    args = strip_redirects(args)
    if name == "rm":
        flags = [a for a in args if a.startswith("-") and a != "--"]
        recursive = any(
            f in {"--recursive", "-R"}
            or (not f.startswith("--") and re.search(r"[rR]", f))
            for f in flags
        )
        return [a for a in args if not a.startswith("-")] if recursive else None
    if name in {"remove-item", "ri", "del", "erase", "rd", "rmdir"}:
        lowered = [a.lower() for a in args]
        recursive = any(a.startswith("-r") for a in lowered) or "/s" in lowered
        if not recursive:
            return None
        return [
            a
            for a in args
            if not a.startswith("-") and not a.startswith("/s") and a.lower() != "/q"
        ]
    return None


def check_rm(ctx: Context, pipelines: list[list[list[str]]]) -> str | None:
    # Follow a plain `cd` between commands (`cd build && rm -rf *`). Directory changes the hook
    # cannot model (variable or `-` target, no argument, pushd/popd stacks, any `cd` when the
    # command has a subshell) make relative delete targets unverifiable.
    cwd: str | None = ctx.cwd
    has_subshell = "(" in ctx.command or "`" in ctx.command
    for stages in pipelines:
        if len(stages) == 1:
            name, args = head(strip_redirects(stages[0]))
            if name in {"pushd", "popd", "push-location", "pop-location"}:
                cwd = None
                continue
            if name in {"cd", "set-location", "sl", "chdir"} and has_subshell:
                cwd = None
                continue
            if name in {"cd", "set-location", "sl", "chdir"}:
                dirs = [a for a in args if not a.startswith("-")]
                if (
                    not dirs
                    or re.search(r"\$(?!\{?HOME\b)|`", dirs[0])
                    or dirs[0] == "-"
                ):
                    cwd = None
                elif cwd is not None or re.match(r"^(/|~|[A-Za-z]:)", norm(dirs[0])):
                    cwd = ctx.path(dirs[0], cwd)
                continue
        for stage in stages:
            name, args = head(stage)
            targets = _rm_targets(name, args)
            if not targets:
                continue
            for raw in targets:
                if re.search(r"\$(?!\{?HOME\b)|`", raw):
                    return f"recursive delete of {raw!r}: the target uses a variable the hook cannot verify."
                # `*` means the entries of the directory, so it resolves to that directory.
                base_target = raw.rstrip("*") or "."
                absolute = bool(
                    re.match(r"^(/|~|\$\{?HOME|[A-Za-z]:)", norm(base_target))
                )
                if cwd is None and not absolute:
                    return f"recursive delete of {raw!r} after a `cd` the hook cannot verify."
                path = ctx.path(base_target, cwd)
                if norm(path).rstrip("/") == norm(ctx.root).rstrip("/"):
                    return f"recursive delete of the repository root ({raw!r})."
                if is_within(path, ctx.root) or any(
                    is_within(path, r) for r in ctx.extra
                ):
                    continue
                return f"recursive delete outside the repository: {raw!r} resolves to {path}."
    return None


def _git_args(args: list[str]) -> tuple[str, list[str], str | None]:
    """git subcommand, its args and the -C directory."""
    i, directory = 0, None
    while i < len(args):
        if args[i] == "-C" and i + 1 < len(args):
            directory, i = args[i + 1], i + 2
        elif args[i] == "-c" and i + 1 < len(args):
            i += 2
        elif args[i].startswith("-"):
            i += 1
        else:
            return args[i], args[i + 1 :], directory
    return "", [], directory


def _git(ctx: Context, directory: str | None, *argv: str) -> str:
    try:
        result = subprocess.run(
            ["git", "-C", ctx.path(directory) if directory else ctx.cwd, *argv],
            capture_output=True,
            text=True,
            timeout=10,
            check=False,
        )
    except (OSError, subprocess.SubprocessError):
        return ""
    return result.stdout if result.returncode == 0 else ""


def check_git(ctx: Context, pipelines: list[list[list[str]]]) -> str | None:
    for stages in pipelines:
        for stage in stages:
            name, args = head(stage)
            if name not in {"git", "git.exe"}:
                continue
            sub, rest, directory = _git_args(args)
            if sub == "push":
                message = _check_push(ctx, rest, directory)
                if message:
                    return message
            elif sub == "add":
                for arg in rest:
                    if not arg.startswith("-") and is_secret_env_file(arg):
                        return f"staging the secret env file {arg!r}; .env is never committed."
            elif sub == "commit":
                staged = _git(
                    ctx, directory, "diff", "--cached", "--name-only"
                ).splitlines()
                tracked = _git(ctx, directory, "ls-files").splitlines()
                for path in staged + tracked:
                    if is_secret_env_file(path.strip()):
                        return f"{path.strip()!r} is staged or tracked; remove it (git rm --cached) and rotate it."
    return None


def _check_push(ctx: Context, rest: list[str], directory: str | None) -> str | None:
    flags = [a for a in rest if a.startswith("-")]
    positional = [a for a in rest if not a.startswith("-")]
    refspecs = positional[1:]
    force = any(
        f in {"--force", "-f", "--force-if-includes", "--mirror"}
        or f.startswith("--force-with-lease")
        or (re.match(r"^-[a-zA-Z]+$", f) and "f" in f)
        for f in flags
    ) or any(r.startswith("+") for r in refspecs)
    if not force:
        return None
    for ref in refspecs:
        dst = ref.lstrip("+").split(":")[-1].removeprefix("refs/heads/")
        if dst in PROTECTED_BRANCHES:
            return f"force push to {dst}; open a pull request instead."
    if "--all" in flags or "--mirror" in flags:
        return "force push of every branch (including main)."
    if not refspecs:
        branch = _git(ctx, directory, "symbolic-ref", "--short", "HEAD").strip()
        if branch in PROTECTED_BRANCHES:
            return f"force push while on {branch}; open a pull request instead."
    return None


def _write_targets(stage: list[str]) -> list[str]:
    targets: list[str] = []
    for i, tok in enumerate(stage):
        if tok in REDIRECTS and i + 1 < len(stage):
            targets.append(stage[i + 1])
    name, args = head(stage)
    plain = [a for a in args if not a.startswith("-")]
    if name == "tee":
        targets.extend(plain)
    elif (
        name
        in {
            "cp",
            "mv",
            "install",
            "ln",
            "copy-item",
            "move-item",
            "cpi",
            "mi",
            "copy",
            "move",
        }
        and plain
    ):
        targets.append(plain[-1])
    elif name in {"sed", "perl"} and any(
        a.startswith("-i") or a == "--in-place" for a in args
    ):
        targets.extend(plain[1:])
    elif name in {
        "set-content",
        "add-content",
        "out-file",
        "sc",
        "ac",
        "new-item",
        "ni",
    }:
        targets.extend(plain)
    elif name == "truncate" or name == "touch" or name == "dd":
        targets.extend(a.removeprefix("of=") for a in plain)
    return targets


def check_writes(ctx: Context, pipelines: list[list[list[str]]]) -> str | None:
    release = bool(RELEASE_SCRIPTS.search(norm(ctx.command)))
    for stages in pipelines:
        for stage in stages:
            for raw in _write_targets(stage):
                if raw.startswith("&") or raw in {"/dev/null", "$null", "nul", "NUL"}:
                    continue
                path = ctx.path(raw)
                if is_secret_env_file(path):
                    return f"writing to the secret env file {raw!r}; edit .env.example and let the human fill .env."
                if not release and is_evidence(path, ctx.root):
                    return (
                        f"writing {raw!r} under evidence/ by hand; evidence comes from CI or the "
                        "release-and-evidence scripts (use evidence/local/ for experiments)."
                    )
    return None


def check_secret_print(ctx: Context, pipelines: list[list[list[str]]]) -> str | None:
    text = ctx.command
    if re.search(r"(?i)\b(get-childitem|gci|dir|ls|get-item|gi)\s+env:", text):
        return "listing environment variables prints secrets; read the one you need without printing it."
    if "/proc/self/environ" in text or re.search(r"/proc/\d+/environ", text):
        return "reading a process environment prints secrets."
    for stages in pipelines:
        for stage in stages:
            name, args = head(stage)
            if name in {"env", "printenv"}:
                names = [a for a in args if not a.startswith("-")]
                if name == "env" and not names:
                    return "bare `env` prints every secret in the environment."
                if name == "printenv" and (
                    not names or any(is_secret_name(n) for n in names)
                ):
                    return (
                        "printenv of secret-looking variables; never print credentials."
                    )
            if name in {"set", "export", "declare", "typeset"} and (
                not args or args in (["-p"], ["-x"], ["-px"])
            ):
                return f"`{name}` without arguments prints every variable, secrets included."
            if name in PRINTERS:
                joined = " ".join(args)
                refs = [m.group(2) for m in VAR_REF.finditer(joined) if not m.group(3)]
                for var in refs + PS_ENV_REF.findall(joined):
                    if is_secret_name(var):
                        return f'printing ${var}; never print credentials (check presence with `[ -n "${var}" ]`).'
            if name in READERS:
                for arg in args:
                    if not arg.startswith("-") and is_secret_env_file(ctx.path(arg)):
                        return f"reading {arg!r} prints secrets; read .env.example instead."
    return None


CHECKS = (check_download_pipe, check_rm, check_git, check_writes, check_secret_print)


def check(payload: dict) -> int:
    ctx = Context(payload)
    if not ctx.command.strip():
        return 0
    pipelines = segments(tokenize(ctx.command))
    for rule in CHECKS:
        message = rule(ctx, pipelines)
        if message:
            return block(message)
    return 0


def main() -> int:
    return check(read_payload())


if __name__ == "__main__":
    sys.exit(main())
