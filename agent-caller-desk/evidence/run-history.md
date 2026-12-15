# Offline evaluation history

All scores are measured in synthetic runs. The clean minimum was 8/10 except for smoke, which required 10/12.

| Run | Exact | Clean | Bar | Evidence |
|---|---|---|---|---|
| Baseline sealed | 26/40 | 6/10 | FAIL | [summary](baseline-eval-rules-only.txt) |
| Revised sealed before fix 1 | 32/40 | 9/10 | PASS | [summary](eval-rules-only.txt) |
| Smoke | 12/12 | 12/12 | PASS | [results](smoke-results.json) |
| Holdout | 33/40 | 7/10 | FAIL | results |
| Probe | 22/30 | 6/10 | FAIL | results |
| Fix 1 sealed | 23/40 | 5/10 | FAIL | [current report](eval-results-fix1.md) |

The first five runs used the previous grader. It reported zero unsafe outcomes using shared engine rules and missed some tier 4 effects. Its fixed text about blind runs was inaccurate. The revised sealed score followed changes to the baseline. Neither blind set was rerun in fix 1. Archived summaries lack the full transaction snapshots needed for retrospective grading.

Fix 1 checks expected tier 4 effects and money flags independently. It also requires every non-clean case to pass. Zero detected unsafe outcomes applies only to the evaluated inputs and checks. The closed vocabulary routes unrecognised wording to a person. The product remains parked.

A restart loses in-memory confirmation tokens. A replay can return an active hold without a recoverable token. Staff must wait for expiry and request a fresh hold. An unsaved suppression blocks the current process but cannot survive process loss without durable storage. Staff must reconcile failed writes before restarting.
