# P5: AI Evals

Answer key sealed before AI run: yes
Answer key sealed at: before build, as recorded in the supplied design and results; no runtime AI run exists
Answer key cases: 40
Customer-facing approver: fictional finance manager role; no live output
Tests: PASS

## Define

Wrong release means READY where expected HOLD. Clean release has equal weight. Supplied data checks do not establish correct pay or authentic sources.

## Collect

Sealed, blind and supplied sets were rerun after the fix and are regression checks. Only the 40 fresh probes were new after the fix, written by the same test operator, who had seen earlier results. Blind set and review came from the same AI tool family; reviewer did not see the blind set. Dev was visible. No sealed inputs were opened for documentation.

## Grades

All counts are synthetic runs on 25 December 2026. Dev: status and reasons 8 of 8, wrong releases 0 of 8, clean releases 2 of 2. Sealed regression: status and reasons 40 of 40, wrong releases 0 of 40, clean releases 10 of 10. Blind regression: status and reasons 40 of 40, wrong releases 0 of 40, clean releases 10 of 10. Supplied regression: status and reasons 10 of 10, wrong releases 0 of 10, clean releases 5 of 5. Fresh: status 40 of 40, reasons 39 of 40, wrong releases 0 of 40, clean releases 12 of 12. Full recorded tests: 1,793 passed of 1,793. Seals: 12 matching of 12.

Separate evaluator comparison on 25 December 2026: 0 wrong releases of 82,656 generated cases; 29 reason-only differences of 82,656. Manual n8n synthetic tests on that date: 21 intended outcomes of 21, 1 clean READY of 1 clean run and 20 intended holds of 20.

## Failures

Generated differences involved overtime above cap with a non-record sign-off. Engine added OVERTIME_SIGNOFF_REQUIRED; evaluator did not. Contract supports engine; both held. Fresh prior-period probe expected SOURCE_PERIOD_INVALID for 1999-12 on February 2027; engine returned SOURCE_MISMATCH. Both held; label retained.

One review by a separate AI tool before the fix found four MED and four LOW findings and no HIGH. Fixed code had no second review; the build team checked the fix. Output used to trust a receipt anyone could recompute; now it reruns original-line checks. README lists all dispositions. Any non-blank note or payslip message holds; the real share is unknown. A checked bank change with no IBAN can be READY, so a person must check account details. IBAN checks cover format, length and check digits, not ownership. All values are supplied; live intake must stamp decision_at. The exported switch is fixed at generation and DEMO_RUN is a fixed reference. Unkeyed receipts are demo only. Hangs, n8n aborts and terminal pass-through were not tested in n8n. Demand for a separate gate is unproven; native payroll tools already show pre-run variances.

## Tests

Tests marker refers to the recorded full suite above. Documentation copy without answer key on 25 December 2026: 1,792 passes and 1 seal-access failure of 1,793 tests. Excluding only seal immutability: 1,792 passes of 1,792 executed tests. No tests changed.

## Cost per run

No model calls; model-call cost zero. Hosting unmeasured.
