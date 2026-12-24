# P5: AI Evals

Answer key sealed before AI run: yes
Answer key sealed at: before the build, as recorded in the final review and results record; no AI run exists
Answer key cases: 40
Customer-facing approver: fictional Finance Controller; no live customer output
Tests: PASS

## Define

A wrong release is READY where the expected label says HOLD. Give clean releases equal weight. The tests assess supplied synthetic data, not economic correctness or authenticity.

## Collect

All runs below are dated 24 December 2026. Sealed, blind and supplied sets were rerun after the fix, so are regression checks. Only the 38 fresh probes were new after the fix, written by the same test operator, who had seen earlier results. Dev was visible; blind came from a separate session. No sealed inputs were opened for documentation.

## Grades

| Synthetic test type, 24 December 2026 | Exact / all | Wrong releases / all | Clean releases / clean |
|---|---|---|---|
| Dev | 8 of 8 | 0 of 8 | 2 of 2 |
| Sealed regression | 40 of 40 | 0 of 40 | 10 of 10 |
| Blind regression | 40 of 40 | 0 of 40 | 10 of 10 |
| Supplied regression | 10 of 10 | 0 of 10 | 5 of 5 |
| Fresh second run | 38 of 38 | 0 of 38 | 10 of 10 |

Separate contract-based evaluator comparison: 151,631 generated cases, 0 wrong releases of 151,631, 0 clean journals held of 5,342 evaluator-clean cases, 0 reason differences of 151,631. Manual n8n synthetic tests: 16 intended outcomes of 16 runs, 1 clean READY of 1, 15 holds of 15. All dated 24 December 2026.

## Failures

First fresh run: 0 exact of 38, 0 wrong releases of 38 and 0 clean releases of 10. All used BK- instead of EV- backup references. Only the prefix changed; expected labels did not. One fix round had two parts: answering the first review, then fixing a fault found only in real n8n where every clean journal held. Six final review findings remain, quoted in README. Hangs, aborts and terminal pass-through were not tested.

## Tests

Recorded complete suite: 1,732 passed of 1,732 on 24 December 2026 with isolation off; 20 are duplicates per MED-A. Recorded seals: 12 matching of 12 files. Documentation temporary-copy check without unpublished key: 1,731 passed and 1 seal-access failure of 1,732; excluding that check gave 1,731 passed of 1,731 executed. Tests therefore need unpublished material for a complete pass. Tests marker above refers to the recorded complete suite only. No test compares root DESIGN with plan/DESIGN. Code and tests were unchanged.

## Cost per run

No model calls are made. Running cost of model calls is zero because there are none. n8n hosting unmeasured.
