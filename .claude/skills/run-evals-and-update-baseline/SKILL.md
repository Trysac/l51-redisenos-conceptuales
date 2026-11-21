---
name: run-evals-and-update-baseline
description: Runs the project's evaluation suite (the platform harness pfeval when installed, otherwise make eval), interprets the summary against evals/thresholds.yaml and docs/evaluation/baseline.json (deltas, floors, ceilings, regression gate), and updates the baseline only after the human explicitly confirms, writing a dated record of the change. Use when asked to run evals, check for a quality, latency or cost regression, explain an eval-gate failure, or promote new results to the baseline.
license: Apache-2.0
metadata:
  author: portfolio-platform
  version: "1.0.0"
---

# Run evals and update the baseline

## Activation Contract

Load for "run the evals", "did quality drop", "eval gate failed", "compare with the baseline",
"update/promote the baseline". Not for unit tests or for load tests.

## Hard Rules

- Default to the cheap path: `EVAL_OFFLINE=1` or `EVAL_MODEL=mock/echo`; the final model runs
  only when the human asks (doc 00 §5.5 bis). Never put a provider key anywhere: gateway only.
- Never edit `docs/evaluation/baseline.json` or `evidence/` by hand.
- Plan-validate-execute for the baseline: show the plan (`promote_baseline.py` without
  `--write`), get an explicit "yes, promote" from the human in chat, then run it with `--write`
  and `--confirmed-by "<name>"`. No confirmation, no write.
- Offline (replayed) summaries measure nothing: never promote them; `--allow-offline` exists
  only for wiring tests the human requests.
- Report numbers exactly as the summary has them; no rounding into nicer figures.

## Decision Gates

| Situation | Action |
|---|---|
| `pfeval` on PATH (or `uv run pfeval` works) | `pfeval run <dataset> ...` per the project's `evals/README.md` |
| otherwise | `make eval` (writes `evidence/local/eval-summary.json`) |
| gate FAIL on the primary metric | find the cases that changed before proposing anything; a regression is a bug, not a new baseline |
| results better and stable (two runs agree) | propose promotion with the plan |
| baseline `status: pending` | first promotion still needs the human's confirmation |

## Execution Steps

1. Run the suite (gate above). Note model, dataset version, case count, offline or not.
2. Compare: `python3 .claude/skills/run-evals-and-update-baseline/scripts/compare_baseline.py --summary evidence/local/eval-summary.json`
   (defaults: `docs/evaluation/baseline.json`, `evals/thresholds.yaml`). It prints a delta
   table and the gate verdict with the same rules as the CI eval gate; exit 1 on FAIL.
3. Interpret: which metrics moved, beyond noise or not, which cases explain it.
4. Only if the human wants a new baseline: plan with
   `python3 .claude/skills/run-evals-and-update-baseline/scripts/promote_baseline.py --summary <file> --reason "<why>"`,
   show the plan, wait for explicit confirmation, then re-run with `--write --confirmed-by "<name>"`.
   It writes `docs/evaluation/baseline.json` and `docs/evaluation/baseline-history/<date>-<commit>.json`.
5. Validate: re-run step 2 against the new baseline; it must PASS with zero deltas.

## Output Contract

Return the delta table, the verdict, the explanation of the main movements, and either "baseline
unchanged" or the two written paths with who confirmed. Never claim a figure that is not in the summary.

## References

- [references/interpreting-results.md](references/interpreting-results.md): noise, regressions, what to look at.
- `evals/README.md`, `evals/thresholds.yaml`, `docs/evaluation/methodology.md` of the project.
