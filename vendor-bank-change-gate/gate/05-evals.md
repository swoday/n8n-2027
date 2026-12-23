# P5: AI Evals

Answer key sealed before AI run: yes
Answer key sealed at: 23 December 2026 14:03 UK, before the build started at 14:54 UK. The product makes no AI calls, so there is no AI run to grade
Answer key cases: 40
Customer-facing approver: fictional Finance Controller; no live customer-facing output
Tests: PASS

## Define

A wrong release is READY when the expected status is HOLD. Report clean releases beside wrong releases. These tests assess supplied synthetic records, not authenticity or fraud prevention.

## Collect

All reported runs dated 23 December 2026. Sealed, blind and supplied-probe sets were rerun after the fix and are regression checks. Only the fresh probes written by the test operator were new after the fix. The development set was visible; blind cases came from a separate session. No sealed material was opened during documentation.

## Grades

| Test type | Status | Exact status and reasons | Wrong releases | Clean releases |
|---|---|---|---|---|
| Sealed regression | 40 of 40 | 40 of 40 | 0 of 40 | 10 of 10 |
| Blind regression | 40 of 40 | 40 of 40 | 0 of 40 | 10 of 10 |
| Supplied-probe regression | 10 of 10 | 10 of 10 | 0 of 10 | 5 of 5 |
| Fresh probes | 35 of 35 | 23 of 23 reason-labelled | 0 of 35 | 10 of 10 |

Fresh probes: 12 of 35 status-only. Random comparison A and B each had 0 wrong releases and 0 exceptions of 60,000 comparisons. n8n manual tests returned 11 expected outcomes of 11 runs. All are recorded on 23 December 2026.

## Failures

Four LOW findings remain, quoted in README. Reason differences in random comparisons remained where both results held. One counted test only documents a limit. No real request, hang, runner abort or terminal bypass was tested. All sets share a written contract.

## Tests

Recorded post-fix: 219 passed of 219. Documentation-phase temporary-copy rerun: 218 passed of 218 executed; seal-access test excluded. An initial ineffective name filter gave 218 passes and 1 absent-file failure of 219 in the copy; corrected skip filter exited successfully. After the documents were written, the full suite was run again on 23 December 2026: 219 passed of 219.

## Cost per run

No model calls are made. Model-call running cost is zero. n8n hosting is unmeasured.
