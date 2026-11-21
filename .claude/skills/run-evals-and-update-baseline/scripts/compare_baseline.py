"""Compare an eval summary with the baseline and thresholds (standard library only).

    compare_baseline.py --summary evidence/local/eval-summary.json
        [--baseline docs/evaluation/baseline.json] [--thresholds evals/thresholds.yaml] [--json]

Rules mirror the platform eval gate (`.github/actions/eval-gate`, doc 00 §5.6): the primary
metric may drop at most `max_drop_points` below the baseline (percentage points for values in
[0, 1], plain units otherwise; `higherIsBetter: false` regresses when it rises), and every
floor/ceiling metric must exist and respect its limit. Exit 0 PASS, 1 FAIL, 2 unusable input.
`thresholds.yaml` is read with a minimal parser (flat keys and one level of mappings), which is
the shape the repository template uses; JSON thresholds also work.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any

EPSILON = 1e-9


class InputError(Exception):
    pass


def _scalar(text: str) -> Any:
    text = text.split(" #", 1)[0].strip().strip("'\"")
    try:
        return float(text) if re.match(r"^-?\d+(\.\d+)?([eE]-?\d+)?$", text) else text
    except ValueError:
        return text


def load_thresholds(path: Path) -> dict[str, Any]:
    if not path.exists():
        raise InputError(f"thresholds not found: {path}")
    text = path.read_text(encoding="utf-8")
    if path.suffix == ".json":
        return json.loads(text)
    data: dict[str, Any] = {}
    section: str | None = None
    for raw in text.splitlines():
        line = raw.split("#", 1)[0].rstrip() if not raw.lstrip().startswith("#") else ""
        if not line.strip():
            continue
        match = re.match(r"^(\s*)([A-Za-z0-9_.-]+):\s*(.*)$", line)
        if not match:
            raise InputError(
                f"{path}: unsupported line {raw!r} (use flat keys or one-level mappings)"
            )
        indent, key, value = match.groups()
        if not indent:
            if value.strip():
                data[key], section = _scalar(value), None
            else:
                data[key], section = {}, key
        elif section is not None:
            data[section][key] = _scalar(value)
    return data


def load_metrics(
    path: Path, label: str
) -> tuple[dict[str, Any], dict[str, dict[str, Any]]]:
    if not path.exists():
        raise InputError(f"{label} not found: {path}")
    try:
        document = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise InputError(f"{label} is not JSON: {exc}") from exc
    metrics = {
        m["name"]: m
        for m in document.get("metrics") or []
        if isinstance(m, dict) and "name" in m
    }
    return document, metrics


def is_offline(document: dict[str, Any]) -> bool:
    text = f"{document.get('hardware', '')} {document.get('model', '')}".lower()
    return "offline" in text or "replay" in text


def points(a: float, b: float) -> float:
    """Signed change from a to b, in percentage points for [0, 1] metrics."""
    scale = 100.0 if 0.0 <= a <= 1.0 and 0.0 <= b <= 1.0 else 1.0
    return (b - a) * scale


def compare(
    summary: dict, current: dict, baseline: dict, thresholds: dict
) -> dict[str, Any]:
    rows, checks, notes = [], [], []
    for name in sorted(set(current) | set(baseline)):
        new = current.get(name, {}).get("value")
        old = baseline.get(name, {}).get("value")
        delta = (
            points(float(old), float(new))
            if isinstance(new, int | float) and isinstance(old, int | float)
            else None
        )
        rows.append({"metric": name, "baseline": old, "current": new, "delta": delta})
    primary = thresholds.get("primary_metric")
    max_drop = float(thresholds.get("max_drop_points", 0))
    if primary:
        new = current.get(primary, {}).get("value")
        old = baseline.get(primary, {}).get("value")
        higher = current.get(primary, {}).get("higherIsBetter", True) is not False
        if new is None:
            checks.append(
                (
                    "regression",
                    primary,
                    False,
                    "primary metric missing from the summary",
                )
            )
        elif old is None:
            notes.append(
                f"regression check skipped: baseline has no value for {primary}"
            )
        else:
            change = points(float(old), float(new))
            drop = -change if higher else change
            checks.append(
                (
                    "regression",
                    primary,
                    drop <= max_drop + EPSILON,
                    f"drop {drop:.2f} points (max {max_drop:g})",
                )
            )
    for kind, limits in (
        ("floor", thresholds.get("floors") or {}),
        ("ceiling", thresholds.get("ceilings") or {}),
    ):
        for name, limit in sorted(limits.items()):
            value = current.get(name, {}).get("value")
            if value is None:
                checks.append((kind, name, False, "metric missing from the summary"))
                continue
            ok = (
                value >= float(limit) - EPSILON
                if kind == "floor"
                else value <= float(limit) + EPSILON
            )
            checks.append(
                (
                    kind,
                    name,
                    ok,
                    f"{value:g} {'>=' if kind == 'floor' else '<='} {float(limit):g}",
                )
            )
    if is_offline(summary):
        notes.append(
            "summary is an offline replay: it proves the wiring and measures nothing"
        )
    passed = all(c[2] for c in checks)
    return {
        "pass": passed,
        "rows": rows,
        "checks": [
            {"kind": k, "metric": m, "pass": p, "detail": d} for k, m, p, d in checks
        ],
        "notes": notes,
    }


def fmt(value: Any) -> str:
    return (
        "-"
        if value is None
        else f"{value:g}"
        if isinstance(value, int | float)
        else str(value)
    )


def render(result: dict[str, Any]) -> str:
    lines = ["| Metric | Baseline | Current | Delta |", "|---|---|---|---|"]
    for row in result["rows"]:
        delta = "-" if row["delta"] is None else f"{row['delta']:+.2f}"
        lines.append(
            f"| {row['metric']} | {fmt(row['baseline'])} | {fmt(row['current'])} | {delta} |"
        )
    lines += ["", "| Check | Metric | Result | Detail |", "|---|---|---|---|"]
    for c in result["checks"]:
        lines.append(
            f"| {c['kind']} | {c['metric']} | {'PASS' if c['pass'] else 'FAIL'} | {c['detail']} |"
        )
    lines += [f"note: {n}" for n in result["notes"]]
    lines.append(f"eval comparison: {'PASS' if result['pass'] else 'FAIL'}")
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Compare an eval summary with the baseline and thresholds."
    )
    parser.add_argument(
        "--summary", type=Path, default=Path("evidence/local/eval-summary.json")
    )
    parser.add_argument(
        "--baseline", type=Path, default=Path("docs/evaluation/baseline.json")
    )
    parser.add_argument(
        "--thresholds", type=Path, default=Path("evals/thresholds.yaml")
    )
    parser.add_argument(
        "--json", action="store_true", help="print JSON instead of Markdown"
    )
    args = parser.parse_args(argv)
    try:
        summary, current = load_metrics(args.summary, "summary")
        _, baseline = load_metrics(args.baseline, "baseline")
        result = compare(summary, current, baseline, load_thresholds(args.thresholds))
    except InputError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 2
    print(json.dumps(result, indent=2) if args.json else render(result))
    return 0 if result["pass"] else 1


if __name__ == "__main__":
    sys.exit(main())
