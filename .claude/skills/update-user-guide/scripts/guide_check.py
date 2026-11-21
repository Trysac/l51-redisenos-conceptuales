"""Check docs/user-guide/ structure and map code changes to sections (standard library only).

    guide_check.py [--guide docs/user-guide]                 # structure check
    guide_check.py --changed-since v0.3.0                     # which sections a change affects

Structure problems (exit 1): a missing or out-of-order section of the 12 (doc 00 §5.8), an
empty section, an image link that neither exists nor is a `TODO screenshot` placeholder, a TODO
placeholder not listed in `img/README.md`, a glossary section without a table. Sections still
saying "Pending" are reported as warnings (allowed before phase F6).

`--changed-since REF` lists the files changed in `REF..HEAD` (plus uncommitted ones) and the
sections they likely affect, by path and content keywords. Exit 0.
"""

from __future__ import annotations

import argparse
import re
import subprocess
import sys
from pathlib import Path

SECTIONS = (
    "Audience and roles",
    "Concepts and vocabulary",
    "Getting started",
    "Main workflows",
    "Interpreting AI output",
    "Actions that need human approval",
    "When something fails",
    "Privacy and data",
    "Known limits",
    "FAQ",
    "Glossary",
    "For administrators",
)
IMAGE_RE = re.compile(r"!\[([^\]]*)\]\(([^)\s]+)\)")
RULES = (
    (
        re.compile(
            r"(route|page|view|component|ui/|web/|cli|command|endpoint|api/|controller|handler)",
            re.IGNORECASE,
        ),
        (3, 4),
    ),
    (
        re.compile(
            r"(prompt|llm|model|citation|confidence|answer|rag|retriev)", re.IGNORECASE
        ),
        (5,),
    ),
    (re.compile(r"(approv|hitl|interrupt|human|review)", re.IGNORECASE), (6,)),
    (
        re.compile(r"(error|exception|fallback|soft.?cap|retry|degrad)", re.IGNORECASE),
        (7,),
    ),
    (
        re.compile(r"(log|retention|privacy|pii|redact|delete|gdpr)", re.IGNORECASE),
        (8,),
    ),
    (
        re.compile(
            r"(config|settings|\.env\.example|role|permission|auth|backup|restore|migration)",
            re.IGNORECASE,
        ),
        (12,),
    ),
)


def parse_sections(text: str) -> list[tuple[int, str, str]]:
    found = []
    matches = list(re.finditer(r"^## (\d+)\. (.+?)\s*$", text, re.MULTILINE))
    for i, match in enumerate(matches):
        end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
        found.append(
            (int(match.group(1)), match.group(2), text[match.end() : end].strip())
        )
    return found


def check(guide: Path) -> int:
    readme = guide / "README.md"
    if not readme.exists():
        print(f"PROBLEM {readme} not found")
        return 1
    text = readme.read_text(encoding="utf-8")
    sections = parse_sections(text)
    problems, warnings = [], []
    headings = [(n, t) for n, t, _ in sections]
    expected = list(enumerate(SECTIONS, start=1))
    if headings != expected:
        for number, title in expected:
            if (number, title) not in headings:
                problems.append(f"missing or renamed section '## {number}. {title}'")
        if not problems:
            problems.append("sections are out of order")
    for number, title, body in sections:
        if not body:
            problems.append(f"section {number} ({title}) is empty")
        elif re.match(r"^pending\b", body, re.IGNORECASE):
            warnings.append(f"section {number} ({title}) is still pending")
    img_index = guide / "img" / "README.md"
    listed = img_index.read_text(encoding="utf-8") if img_index.exists() else ""
    todo = 0
    for alt, target in IMAGE_RE.findall(text):
        if re.match(r"^https?://", target):
            problems.append(f"image {target} is remote; keep screenshots in img/")
            continue
        if (guide / target).exists():
            continue
        if alt.lower().startswith("todo screenshot"):
            todo += 1
            if Path(target).name not in listed:
                problems.append(f"placeholder {target} is not listed in img/README.md")
        else:
            problems.append(
                f"image {target} does not exist (use a 'TODO screenshot: ...' placeholder)"
            )
    glossary = next((body for n, _, body in sections if n == 11), "")
    if (
        glossary
        and not re.match(r"^pending\b", glossary, re.IGNORECASE)
        and "|" not in glossary
    ):
        problems.append("glossary (section 11) must be a table: | Term | Definition |")
    for warning in warnings:
        print(f"WARNING {warning}")
    for problem in problems:
        print(f"PROBLEM {problem}")
    print(
        f"user-guide check: {len(sections)} sections, {todo} TODO screenshot(s), {len(problems)} problem(s)"
    )
    return 1 if problems else 0


def changed(ref: str, root: Path) -> int:
    def git(*argv: str) -> list[str]:
        out = subprocess.run(
            ["git", "-C", str(root), *argv], capture_output=True, text=True, check=False
        )
        if out.returncode != 0:
            print(f"ERROR: git {' '.join(argv)}: {out.stderr.strip()}", file=sys.stderr)
        return [line for line in out.stdout.splitlines() if line.strip()]

    files = sorted(
        set(
            git("diff", "--name-only", f"{ref}..HEAD")
            + git("diff", "--name-only", "HEAD")
        )
    )
    files = [f for f in files if not f.startswith(("docs/user-guide/", "evidence/"))]
    if not files:
        print(f"no code changes since {ref}")
        return 0
    affected: dict[int, list[str]] = {}
    for name in files:
        path = root / name
        sample = name
        if path.is_file() and path.stat().st_size < 200_000:
            sample += " " + path.read_text(encoding="utf-8", errors="replace")[:20_000]
        for pattern, sections in RULES:
            if pattern.search(sample):
                for section in sections:
                    affected.setdefault(section, []).append(name)
    print(f"{len(files)} changed file(s) since {ref}")
    for section in sorted(affected):
        print(
            f"- section {section}. {SECTIONS[section - 1]}: {', '.join(sorted(set(affected[section]))[:8])}"
        )
    print(
        "- section 2/11 (concepts, glossary): check every new domain term in the files above"
    )
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Check the user guide or map changes to its sections."
    )
    parser.add_argument("--guide", type=Path, default=Path("docs/user-guide"))
    parser.add_argument("--root", type=Path, default=Path.cwd())
    parser.add_argument("--changed-since", metavar="REF")
    args = parser.parse_args(argv)
    if args.changed_since:
        return changed(args.changed_since, args.root)
    return check(args.guide)


if __name__ == "__main__":
    sys.exit(main())
