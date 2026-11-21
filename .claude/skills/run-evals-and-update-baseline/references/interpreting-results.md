# Interpreting eval results

Gate rules (same as the platform `eval-gate` action, doc 00 §5.6):

- **Regression**: the primary metric (`thresholds.yaml` `primary_metric`) may drop at most
  `max_drop_points` below the baseline. Metrics in [0, 1] are compared in percentage points
  (0.90 -> 0.84 is a 6-point drop); others in plain units. `higherIsBetter: false` metrics
  (latency, cost) regress when they rise. Skipped while the baseline has no value.
- **Floors / ceilings**: every listed metric must exist and stay within its limit.

Reading a delta:

| Observation | Likely meaning | Next step |
|---|---|---|
| primary metric moved by 1-2 cases on a small dataset | noise | run twice; report both runs |
| adversarial pass rate below 1.0 | a guard regressed (OWASP LLM01/LLM06) | treat as a bug; inspect the failing ids |
| cost per task up, quality flat | prompt grew, cache missed, or fallback model | check gateway spend and model in the summary |
| latency p95 up only | cold start, rate limit, provider fallback | compare p50; check Tempo spans |
| every metric 1.0 and `hardware` says "offline replay" | wiring test, measures nothing | do not promote, do not publish |

A baseline is promoted only when: the run is online (not replayed), the dataset version
matches the one the methodology names, two runs agree within noise, and the human confirms.
The dated record in `docs/evaluation/baseline-history/` keeps the previous baseline, the new
one, the deltas, the reason and who confirmed it, so a published figure can always be traced.
