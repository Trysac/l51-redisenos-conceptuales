"""Validate docs/pitch.md (commercial sheet, doc 00 §5.10, doc 06 §8 bis) against the rules
and the evidence (standard library only).

    pitch_check.py [--pitch docs/pitch.md] [--evidence evidence] [--manifest portfolio.yaml] [--strict]

Problems (exit 1):

- tagline over 12 words; elevator pitch not two sentences or without a figure in each;
- a proof that does not cite `evidence/<file>`; keywords outside 5-8;
- a generic name ("AI", "Smart", "Hub", ... alone);
- any figure in the sheet that is neither in `evidence/*.json` (values, x100 for rates,
  rounded to the written precision) nor in the "Assumptions behind the figures" section;
- `portfolio.yaml` tagline or commercial name not mirroring the sheet.

Fields still "pending" are warnings; with `--strict` (phase F6) they are problems.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

FIELDS = {
    "proper name": "name",
    "tagline": "tagline",
    "elevator pitch": "pitch",
    "proof 1": "proof1",
    "proof 2": "proof2",
    "proof 3": "proof3",
    "target audience": "audience",
    "differentiator": "differentiator",
    "launch-post hook": "hook",
    "search keywords": "keywords",
    "cover image": "cover",
}
GENERIC = {
    "ai",
    "smart",
    "hub",
    "app",
    "tool",
    "platform",
    "system",
    "bot",
    "assistant",
    "pro",
}
NUMBER = re.compile(r"(?<![\w./-])\d+(?:[.,]\d+)?(?![\w/-])")
NOT_FIGURES = re.compile(
    r"(evidence/\S+|\b\d{4}-\d{2}(-\d{2})?\b|\b[0-9a-f]{7,40}\b|\b1200x630\b|\bF\d\b|§\s*\S+)"
)


def parse_sheet(text: str) -> dict[str, str]:
    values: dict[str, str] = {}
    for line in text.splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) < 2:
            continue
        label = re.sub(r"\(.*?\)", "", cells[0]).strip().lower()
        if label in FIELDS:
            values[FIELDS[label]] = "|".join(cells[1:]).strip()
    return values


def assumptions(text: str) -> str:
    match = re.search(
        r"^## Assumptions behind the figures\s*$(.*?)(?=^## |\Z)",
        text,
        re.MULTILINE | re.DOTALL,
    )
    return match.group(1) if match else ""


def evidence_numbers(directory: Path) -> list[float]:
    numbers: list[float] = []

    def walk(node) -> None:
        if isinstance(node, dict):
            for value in node.values():
                walk(value)
        elif isinstance(node, list):
            for value in node:
                walk(value)
        elif isinstance(node, int | float) and not isinstance(node, bool):
            numbers.append(float(node))
            if 0 <= node <= 1:
                numbers.append(float(node) * 100)

    for path in sorted(directory.glob("*.json")) if directory.exists() else []:
        try:
            walk(json.loads(path.read_text(encoding="utf-8")))
        except json.JSONDecodeError:
            continue
    return numbers


def figures(text: str) -> list[str]:
    return NUMBER.findall(NOT_FIGURES.sub(" ", text))


def supported(figure: str, known: list[float], assumed: str) -> bool:
    if re.search(rf"(?<![\d.]){re.escape(figure)}(?![\d])", assumed):
        return True
    value = float(figure.replace(",", "."))
    decimals = (
        len(figure.replace(",", ".").split(".")[1]) if re.search(r"[.,]", figure) else 0
    )
    return any(abs(round(k, decimals) - value) < 1e-9 for k in known)


def is_pending(value: str) -> bool:
    return not value or value.lower().startswith("pending")


def check(args: argparse.Namespace) -> int:
    if not args.pitch.exists():
        print(f"PROBLEM {args.pitch} not found")
        return 1
    text = args.pitch.read_text(encoding="utf-8")
    sheet = parse_sheet(text)
    problems: list[str] = []
    warnings: list[str] = []
    for key in FIELDS.values():
        if is_pending(sheet.get(key, "")):
            (problems if args.strict else warnings).append(f"{key} is pending")
    name = re.sub(r"\(.*?\)", "", sheet.get("name", "")).strip()
    if (
        name
        and not is_pending(name)
        and set(re.findall(r"[a-z]+", name.lower())) <= GENERIC
    ):
        problems.append(f"name {name!r} is generic")
    tagline = sheet.get("tagline", "")
    if not is_pending(tagline) and len(tagline.split()) > 12:
        problems.append(f"tagline has {len(tagline.split())} words (max 12)")
    pitch = sheet.get("pitch", "")
    if not is_pending(pitch):
        sentences = [s for s in re.split(r"(?<=[.!?])\s+", pitch) if s.strip()]
        if len(sentences) != 2:
            problems.append(
                f"elevator pitch has {len(sentences)} sentences (must be 2)"
            )
        for i, sentence in enumerate(sentences[:2], start=1):
            if not figures(sentence):
                problems.append(f"elevator pitch sentence {i} has no figure")
    for key in ("proof1", "proof2", "proof3"):
        value = sheet.get(key, "")
        if not is_pending(value) and "evidence/" not in value:
            problems.append(f"{key} does not cite evidence/<file>")
    keywords = sheet.get("keywords", "")
    if not is_pending(keywords):
        count = len([k for k in re.split(r"[,;]", keywords) if k.strip()])
        if not 5 <= count <= 8:
            problems.append(f"{count} keywords (must be 5-8)")
    known = evidence_numbers(args.evidence)
    assumed = assumptions(text)
    for key in (
        "tagline",
        "pitch",
        "proof1",
        "proof2",
        "proof3",
        "differentiator",
        "hook",
    ):
        value = sheet.get(key, "")
        if is_pending(value):
            continue
        for figure in figures(value):
            if not supported(figure, known, assumed):
                problems.append(
                    f"{key}: figure {figure} is not in evidence/ nor in 'Assumptions behind the figures'"
                )
    if args.manifest.exists():
        manifest = args.manifest.read_text(encoding="utf-8")
        m_tagline = re.search(r"^tagline:\s*(.+?)\s*$", manifest, re.MULTILINE)
        if (
            m_tagline
            and not is_pending(tagline)
            and m_tagline.group(1).strip("'\"") != tagline
        ):
            problems.append("portfolio.yaml tagline differs from docs/pitch.md")
        m_name = re.search(
            r"^commercial:\s*\n(?:\s+.*\n)*?\s+name:\s*(.+?)\s*$",
            manifest,
            re.MULTILINE,
        )
        if (
            m_name
            and name
            and not is_pending(name)
            and m_name.group(1).strip("'\"") != name
        ):
            problems.append("portfolio.yaml commercial.name differs from docs/pitch.md")
    for warning in warnings:
        print(f"WARNING {warning}")
    for problem in problems:
        print(f"PROBLEM {problem}")
    print(f"pitch check: {len(problems)} problem(s), {len(warnings)} warning(s)")
    return 1 if problems else 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Validate docs/pitch.md against the rules and evidence/."
    )
    parser.add_argument("--pitch", type=Path, default=Path("docs/pitch.md"))
    parser.add_argument("--evidence", type=Path, default=Path("evidence"))
    parser.add_argument("--manifest", type=Path, default=Path("portfolio.yaml"))
    parser.add_argument(
        "--strict", action="store_true", help="pending fields are problems (phase F6)"
    )
    return check(parser.parse_args(argv))


if __name__ == "__main__":
    sys.exit(main())
