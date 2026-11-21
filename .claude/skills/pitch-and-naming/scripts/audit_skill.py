"""Inventory a third-party skill before installing it (standard library only, read-only).

    audit_skill.py --dir <scratch>/<repo>/<skill-path> --source <repo-url> --commit <full-sha>
                   [--name <skill>] [--used-for "<purpose>"] [--out audit.md]

Lists every file with its SHA-256 and flags what needs a human read (doc 00 §5.11):

| Flag | Patterns |
|---|---|
| script | `.py .sh .bash .ps1 .js .mjs .cjs .ts .rb .pl`, executable bit, shebang |
| dependency | `package.json`, `requirements*.txt`, `pyproject.toml`, `Pipfile`, `go.mod`, `Gemfile` |
| network | `curl`, `wget`, `fetch(`, `requests.`, `urllib`, `httpx`, `axios`, `http://`, `https://`, `WebFetch`, `WebSearch` |
| exec | `subprocess`, `os.system`, `child_process`, `exec(`, `eval(`, `Invoke-Expression` |
| env | `os.environ`, `process.env`, `getenv`, `$env:` |
| install hook | `postinstall`, `preinstall`, `prepare` scripts |

It prints the Markdown audit and the row for `docs/ai-assets.md`. The verdict stays with the
human: the helper only finds what to read. Exit 0.
"""

from __future__ import annotations

import argparse
import hashlib
import os
import re
import sys
from datetime import date
from pathlib import Path

SCRIPT_EXT = {".py", ".sh", ".bash", ".ps1", ".js", ".mjs", ".cjs", ".ts", ".rb", ".pl"}
DEPENDENCY_FILES = {
    "package.json",
    "pyproject.toml",
    "Pipfile",
    "go.mod",
    "Gemfile",
    "Cargo.toml",
}
PATTERNS = {
    "network": re.compile(
        r"\b(curl|wget|fetch\(|requests\.|urllib|httpx|axios|WebFetch|WebSearch)|https?://",
        re.IGNORECASE,
    ),
    "exec": re.compile(
        r"\b(subprocess|os\.system|child_process|exec\(|eval\(|Invoke-Expression)"
    ),
    "env": re.compile(r"(os\.environ|process\.env|getenv|\$env:)"),
    "install hook": re.compile(r"\"(postinstall|preinstall|prepare)\"\s*:"),
}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Inventory a third-party skill before installing it."
    )
    parser.add_argument("--dir", type=Path, required=True)
    parser.add_argument("--source", required=True, help="repository URL")
    parser.add_argument(
        "--commit", required=True, help="full commit SHA the copy was checked out at"
    )
    parser.add_argument("--name", help="skill name (default: directory name)")
    parser.add_argument("--used-for", default="pending")
    parser.add_argument("--out", type=Path)
    args = parser.parse_args(argv)
    root = args.dir.resolve()
    if not (root / "SKILL.md").exists():
        print(f"ERROR: {root} has no SKILL.md", file=sys.stderr)
        return 2
    if not re.fullmatch(r"[0-9a-f]{40}", args.commit):
        print(
            "ERROR: --commit must be a full 40-character SHA (pin, never a branch)",
            file=sys.stderr,
        )
        return 2
    files = sorted(
        p
        for p in root.rglob("*")
        if p.is_file() and ".git" not in p.relative_to(root).parts
    )
    rows, flagged = [], []
    for path in files:
        rel = path.relative_to(root).as_posix()
        flags = []
        data = path.read_bytes()
        text = (
            data.decode("utf-8", errors="replace") if b"\0" not in data[:4096] else ""
        )
        if (
            path.suffix.lower() in SCRIPT_EXT
            or text.startswith("#!")
            or (os.name != "nt" and os.access(path, os.X_OK))
        ):
            flags.append("script")
        if path.name in DEPENDENCY_FILES or path.name.startswith("requirements"):
            flags.append("dependency")
        for flag, pattern in PATTERNS.items():
            if text and pattern.search(text):
                flags.append(flag)
        if not text and data:
            flags.append("binary")
        rows.append(
            f"| `{rel}` | {len(data)} | `{sha256(path)}` | {', '.join(flags) or '-'} |"
        )
        if flags:
            flagged.append(rel)
    skill_sha = sha256(root / "SKILL.md")
    name = args.name or root.name
    today = date.today().isoformat()
    summary = (
        f"{len(files)} file(s); {sum('script' in r for r in rows)} script(s); "
        f"flagged for reading: {', '.join(flagged) if flagged else 'none'}"
    )
    lines = [
        f"# Audit: {name}",
        "",
        f"- Source: {args.source}",
        f"- Commit: `{args.commit}`",
        f"- SKILL.md SHA-256: `{skill_sha}`",
        f"- Date: {today}",
        f"- Summary: {summary}",
        "",
        "| File | Bytes | SHA-256 | Flags |",
        "|---|---|---|---|",
        *rows,
        "",
        "Human verdict (required before install): approve / reject, reason, reviewer.",
        "",
        "Row for docs/ai-assets.md:",
        "",
        f"| `{name}` | {args.source} | commit `{args.commit}`, SHA-256 `{skill_sha}` | {today}: {summary} | {args.used_for} |",
    ]
    text = "\n".join(lines) + "\n"
    if args.out:
        args.out.write_text(text, encoding="utf-8", newline="\n")
    sys.stdout.write(text)
    return 0


if __name__ == "__main__":
    sys.exit(main())
