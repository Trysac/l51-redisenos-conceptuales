"""Promote an eval summary to docs/evaluation/baseline.json (plan-validate-execute, stdlib only).

    promote_baseline.py --summary evidence/local/eval-summary.json --reason "why"     # plan only
    promote_baseline.py --summary ... --reason "why" --write --confirmed-by "Name"    # execute

Without `--write` it prints the plan (old and new values, deltas) and changes nothing. With
`--write` it requires `--confirmed-by` (the human who confirmed in chat) and writes:

- `docs/evaluation/baseline.json`: `status: accepted`, the summary's `metrics`, `commit`,
  `generatedAt`, `model`, `dataset`, plus `source`, `confirmedBy`, `confirmedOn`, `reason`;
- `docs/evaluation/baseline-history/<YYYY-MM-DD>-<commit7>.json`: previous and new baseline,
  the comparison and the confirmation, so every published figure can be traced.

Refuses offline (replayed) summaries unless `--allow-offline`, summaries without a commit, and
a summary whose `project` differs from `--project` when given. Exit 0 ok, 1 refused, 2 bad input.
"""

from __future__ import annotations

import argparse
import json
import sys
from datetime import date
from pathlib import Path

from compare_baseline import (
    InputError,
    compare,
    is_offline,
    load_metrics,
    load_thresholds,
    render,
)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Plan or write a new eval baseline (needs human confirmation)."
    )
    parser.add_argument("--summary", type=Path, required=True)
    parser.add_argument(
        "--baseline", type=Path, default=Path("docs/evaluation/baseline.json")
    )
    parser.add_argument(
        "--thresholds", type=Path, default=Path("evals/thresholds.yaml")
    )
    parser.add_argument(
        "--history-dir", type=Path, default=Path("docs/evaluation/baseline-history")
    )
    parser.add_argument(
        "--reason", required=True, help="why this run becomes the baseline"
    )
    parser.add_argument("--project", help="expected project id")
    parser.add_argument(
        "--write",
        action="store_true",
        help="execute (after explicit human confirmation)",
    )
    parser.add_argument(
        "--confirmed-by", help="name of the human who confirmed the promotion"
    )
    parser.add_argument(
        "--allow-offline", action="store_true", help="wiring tests only"
    )
    parser.add_argument(
        "--today", default=date.today().isoformat(), help=argparse.SUPPRESS
    )
    args = parser.parse_args(argv)
    try:
        summary, current = load_metrics(args.summary, "summary")
        old_doc, old = (
            load_metrics(args.baseline, "baseline")
            if args.baseline.exists()
            else ({}, {})
        )
        thresholds = (
            load_thresholds(args.thresholds) if args.thresholds.exists() else {}
        )
    except InputError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 2

    refusals = []
    if is_offline(summary) and not args.allow_offline:
        refusals.append(
            "the summary is an offline replay (measures nothing); run online first"
        )
    if not summary.get("commit"):
        refusals.append("the summary has no commit; run it from a committed tree")
    if not current:
        refusals.append("the summary has no metrics")
    if args.project and summary.get("project") != args.project:
        refusals.append(
            f"summary project {summary.get('project')!r} != {args.project!r}"
        )
    if args.write and not (args.confirmed_by or "").strip():
        refusals.append(
            "--write needs --confirmed-by: the human must confirm the promotion in chat first"
        )

    comparison = compare(summary, current, old, thresholds)
    print(
        f"plan: promote {args.summary} (commit {str(summary.get('commit'))[:7]}, model {summary.get('model')})"
    )
    print(f"      to {args.baseline}; previous status: {old_doc.get('status', 'none')}")
    print(render(comparison))
    if refusals:
        for reason in refusals:
            print(f"REFUSED: {reason}")
        return 1
    if not args.write:
        print(
            "plan only: nothing written. Ask the human to confirm, then re-run with --write --confirmed-by."
        )
        return 0

    commit7 = str(summary["commit"])[:7]
    new_doc = {
        "schemaVersion": 1,
        "status": "accepted",
        "project": summary.get("project"),
        "commit": summary.get("commit"),
        "generatedAt": summary.get("generatedAt"),
        "model": summary.get("model"),
        "dataset": summary.get("dataset"),
        "metrics": summary.get("metrics"),
        "source": args.summary.as_posix(),
        "confirmedBy": args.confirmed_by.strip(),
        "confirmedOn": args.today,
        "reason": args.reason,
    }
    history = {
        "schemaVersion": 1,
        "date": args.today,
        "confirmedBy": new_doc["confirmedBy"],
        "reason": args.reason,
        "previous": old_doc or None,
        "new": new_doc,
        "comparison": comparison,
    }
    args.history_dir.mkdir(parents=True, exist_ok=True)
    history_path = args.history_dir / f"{args.today}-{commit7}.json"
    for path, document in ((history_path, history), (args.baseline, new_doc)):
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("w", encoding="utf-8", newline="\n") as handle:
            handle.write(json.dumps(document, indent=2) + "\n")
        print(f"wrote {path.as_posix()}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
