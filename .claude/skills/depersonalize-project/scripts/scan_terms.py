"""Search a repository for the context-inventory terms, in the tree and in the git history.

    scan_terms.py --repo <path> --terms terms.txt [--out report.md] [--json report.json]
                  [--no-history] [--max-excerpts 5] [--no-excerpts]

`terms.txt`: one term per line, case-insensitive literal; `re:<regex>` for a regular
expression; `#` starts a comment. Terms come from CONTEXT-INVENTORY.md (doc 06 §7 step 3).

Scanned (standard library + the git CLI):

- tree: file paths and contents of every file git knows plus untracked, non-ignored files
  (or every file under the directory when it is not a git repository); binary files are
  searched as bytes and listed for manual review when they are images, PDFs or office files;
- history (unless --no-history): `git log -p --all` (every patch of every ref), commit
  messages, author and committer names and e-mails, and ref names.

Excerpts redact secret-looking tokens (20+ characters mixing letters and digits) so a report
never republishes a credential. Exit 0 when no term is found, 1 when any is found, 2 on error.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
from collections import defaultdict
from pathlib import Path

REVIEW_EXTENSIONS = {
    ".png", ".jpg", ".jpeg", ".gif", ".webp", ".avif", ".svg", ".ico", ".bmp", ".tif", ".tiff",
    ".pdf", ".docx", ".xlsx", ".pptx", ".odt", ".ods", ".odp", ".key", ".psd", ".ai", ".fig",
    ".mp4", ".mov", ".webm", ".mp3", ".wav", ".ttf", ".otf", ".woff", ".woff2", ".zip",
}  # fmt: skip
SECRET_TOKEN = re.compile(
    r"(?=[A-Za-z0-9_+/=-]*\d)(?=[A-Za-z0-9_+/=-]*[A-Za-z])[A-Za-z0-9_+/=-]{20,}"
)
MAX_LINE = 160


def load_terms(path: Path) -> list[tuple[str, re.Pattern[str]]]:
    terms = []
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        pattern = line[3:] if line.startswith("re:") else re.escape(line)
        terms.append((line, re.compile(pattern, re.IGNORECASE)))
    if not terms:
        raise ValueError(f"{path} has no terms")
    return terms


def redact(text: str) -> str:
    text = SECRET_TOKEN.sub("[REDACTED]", text.strip())
    return text if len(text) <= MAX_LINE else text[: MAX_LINE - 3] + "..."


def git(repo: Path, *argv: str) -> str:
    result = subprocess.run(
        ["git", "-C", str(repo), "-c", "core.quotepath=off", *argv],
        capture_output=True,
        check=False,
    )
    if result.returncode != 0:
        raise RuntimeError(
            f"git {' '.join(argv[:2])} failed: {result.stderr.decode(errors='replace').strip()}"
        )
    return result.stdout.decode("utf-8", errors="replace")


def is_git(repo: Path) -> bool:
    return (
        subprocess.run(
            ["git", "-C", str(repo), "rev-parse", "--git-dir"],
            capture_output=True,
            check=False,
        ).returncode
        == 0
    )


def has_commits(repo: Path) -> bool:
    return (
        subprocess.run(
            ["git", "-C", str(repo), "rev-parse", "HEAD"],
            capture_output=True,
            check=False,
        ).returncode
        == 0
    )


def tree_files(repo: Path) -> list[str]:
    if is_git(repo):
        listed = git(
            repo, "ls-files", "-z", "--cached", "--others", "--exclude-standard"
        ).split("\0")
        return sorted({f for f in listed if f and (repo / f).is_file()})
    files = []
    for root, dirs, names in os.walk(repo):
        dirs[:] = [d for d in dirs if d != ".git"]
        files.extend(Path(root, n).relative_to(repo).as_posix() for n in names)
    return sorted(files)


def scan_tree(repo: Path, terms, hits, review: list[str]) -> int:
    files = tree_files(repo)
    for rel in files:
        path = repo / rel
        data = path.read_bytes()
        binary = b"\0" in data[:8192] or path.suffix.lower() in REVIEW_EXTENSIONS
        if path.suffix.lower() in REVIEW_EXTENSIONS:
            review.append(rel)
        text = (
            data.decode("latin-1") if binary else data.decode("utf-8", errors="replace")
        )
        for term, pattern in terms:
            if pattern.search(rel):
                hits[term].append(("tree", rel, 0, f"(file path) {rel}"))
            if binary:
                if pattern.search(text):
                    hits[term].append(
                        ("tree", rel, 0, "(binary content match: review the file)")
                    )
                continue
            for number, line in enumerate(text.splitlines(), start=1):
                if pattern.search(line):
                    hits[term].append(("tree", rel, number, redact(line)))
    return len(files)


def scan_history(repo: Path, terms, hits) -> int:
    if not is_git(repo) or not has_commits(repo):
        return 0
    commits = [c for c in git(repo, "rev-list", "--all").split() if c]
    meta = git(
        repo, "log", "--all", "--format=%H%x1f%an%x1f%ae%x1f%cn%x1f%ce%x1f%B%x1e"
    )
    for record in meta.split("\x1e"):
        fields = record.strip().split("\x1f")
        if len(fields) < 6:
            continue
        sha, *identity, body = fields
        for term, pattern in terms:
            for label, value in zip(
                ("author name", "author e-mail", "committer name", "committer e-mail"),
                identity,
            ):
                if pattern.search(value):
                    hits[term].append(
                        ("history", sha[:12], 0, f"({label}) {redact(value)}")
                    )
            for line in body.splitlines():
                if pattern.search(line):
                    hits[term].append(
                        ("history", sha[:12], 0, f"(commit message) {redact(line)}")
                    )
    for ref in git(repo, "for-each-ref", "--format=%(refname)").splitlines():
        for term, pattern in terms:
            if pattern.search(ref):
                hits[term].append(("history", ref, 0, "(ref name)"))
    sha, current_file = "", ""
    patch = git(
        repo,
        "log",
        "-p",
        "--all",
        "--full-history",
        "--no-color",
        "--no-ext-diff",
        "--format=@@COMMIT %H",
    )
    for line in patch.splitlines():
        if line.startswith("@@COMMIT "):
            sha = line[9:21]
            continue
        if line.startswith(("+++ b/", "--- a/")):
            current_file = line[6:]
        if not line.startswith(("+", "-")) or line.startswith(("+++", "---")):
            continue
        for term, pattern in terms:
            if pattern.search(line):
                hits[term].append(("history", f"{sha} {current_file}", 0, redact(line)))
    return len(commits)


def report_markdown(
    repo: Path, terms, hits, files: int, commits: int, review: list[str], args
) -> str:
    total = sum(len(v) for v in hits.values())
    lines = [
        "# Term scan report",
        "",
        f"- Repository: `{repo.name}`",
        f"- Tree files scanned: {files}",
        f"- Commits scanned: {commits}"
        + (" (history skipped)" if args.no_history else ""),
        f"- Terms: {len(terms)}",
        f"- Matches: {total}",
        f"- Verdict: {'TERMS FOUND' if total else 'CLEAN'}",
        "",
        "| Term | Tree matches | History matches |",
        "|---|---|---|",
    ]
    for term, _ in terms:
        tree = sum(1 for h in hits[term] if h[0] == "tree")
        hist = sum(1 for h in hits[term] if h[0] == "history")
        lines.append(f"| `{term}` | {tree} | {hist} |")
    if not args.no_excerpts:
        for term, _ in terms:
            if not hits[term]:
                continue
            lines += ["", f"## `{term}`", ""]
            for where, location, number, excerpt in hits[term][: args.max_excerpts]:
                suffix = f":{number}" if number else ""
                lines.append(
                    f"- {where} `{location}{suffix}`: {excerpt.replace('|', '/')}"
                )
            if len(hits[term]) > args.max_excerpts:
                lines.append(f"- ... {len(hits[term]) - args.max_excerpts} more")
    lines += [
        "",
        "## Files for manual review (images, PDFs, office documents, fonts, archives)",
        "",
    ]
    lines += [f"- `{f}`" for f in review] or ["- none"]
    return "\n".join(lines) + "\n"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Search a repository tree and history for inventory terms."
    )
    parser.add_argument("--repo", type=Path, required=True)
    parser.add_argument("--terms", type=Path, required=True)
    parser.add_argument(
        "--out", type=Path, help="Markdown report path (default: stdout)"
    )
    parser.add_argument("--json", type=Path, help="also write a JSON report")
    parser.add_argument("--no-history", action="store_true")
    parser.add_argument("--max-excerpts", type=int, default=5)
    parser.add_argument("--no-excerpts", action="store_true")
    args = parser.parse_args(argv)
    try:
        terms = load_terms(args.terms)
        repo = args.repo.resolve()
        hits: dict[str, list[tuple[str, str, int, str]]] = defaultdict(list)
        review: list[str] = []
        files = scan_tree(repo, terms, hits, review)
        commits = 0 if args.no_history else scan_history(repo, terms, hits)
    except (OSError, ValueError, RuntimeError) as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 2
    text = report_markdown(repo, terms, hits, files, commits, review, args)
    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(text, encoding="utf-8", newline="\n")
    else:
        sys.stdout.write(text)
    total = sum(len(v) for v in hits.values())
    if args.json:
        summary = {
            "repository": repo.name,
            "treeFiles": files,
            "commits": commits,
            "matches": total,
            "terms": {
                t: {
                    "tree": sum(1 for h in hits[t] if h[0] == "tree"),
                    "history": sum(1 for h in hits[t] if h[0] == "history"),
                }
                for t, _ in terms
            },
            "manualReview": review,
        }
        args.json.parent.mkdir(parents=True, exist_ok=True)
        args.json.write_text(
            json.dumps(summary, indent=2) + "\n", encoding="utf-8", newline="\n"
        )
    print(
        f"scan_terms: {total} match(es) for {len(terms)} term(s) in {files} files and {commits} commits",
        file=sys.stderr,
    )
    return 1 if total else 0


if __name__ == "__main__":
    sys.exit(main())
