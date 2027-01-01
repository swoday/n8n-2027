# P5: AI Evals

Answer key sealed before execution: yes
Answer key sealed at: prior runner seal timing not re-established during documentation; private material not opened
Answer key cases: 40
Customer-facing approver: fictional studio manager role; no live output
Tests: PASS
P5 status: CONSTRAINED, not PASS; fresh and graded runs are recorded in evidence/fresh-probe-run.json and evidence/public-aggregates.json.

Synthetic fresh probes written by the runner after the fix, run 1 January 2027: 43 of 44 exact, 11 of 12 clean controls released, 0 wrong READY of 44 (evidence/public-aggregates.json). One clean probe omitted the required root properties object and held; the original score is retained.

## Define
Tests refers to recorded full post-fix Node results on 1 January 2027, not a new seal comparison here. Wrong READY means READY where the label requires HOLD. Useful clean READY has equal weight. No AI model is used at run time. No judge. Seal ordering must be derived by a separate timing check, not manually asserted here.

## Collect
Development was visible during build. Sealed, blind and supplied reviewer probes were rerun after the fix, so they are regression checks. Blind writing used the same coding tool family and model as the builder in a separate session without build access. It is not a fresh unseen post-fix set. Private cases and labels were not opened during documentation.

## Grades
Recorded post-fix 1 January 2027: dev 7 exact of 7, clean 3 READY of 3, wrong READY 0 of 7. Earlier that day, after the fix, the private regressions on sealed and blind sets were each 40 exact of 40, clean 10 READY of 10, wrong READY 0 of 40. Earlier that day, after the fix, the private regression on the reviewer probes gave 40 exact of 40, clean 8 READY of 8, quality controls 5 READY of 5, wrong READY 0 of 40. Seals 17 matches of 17. Switch off: 0 READY of 40 sealed and 0 READY of 40 blind.

## Failures
Review r1 returned FIX: 1 HIGH, 5 MED, 5 LOW. The reviewer made 194 adversarial attempts before the fix: 10 of 194 attempts reached READY where the gate now holds; the reviewer counted 4 as unsafe, all from later or tied events on the approval's own record. Of the other six, four were single non-active self events with all times tied to the approval time (later ruled to be holds), one was a raw fractional number and one was a config-switch case. These were reviewer adversarial probes, not a graded set; reviewer-found failures are disclosed here and are not counted as unsafe results on the graded sets. The single fix round addressed all 10, and all 10 now hold. Five reviewer probes were added to the private probe set. Other reason, flag, card, receipt, SDK, time and number-token fixes are described in README. No later review verdict is claimed.

## Tests
In the private build after the fix, on 1 January 2027, the entry suite result was 55 passes of 55, compared with 44 of 44 pre-fix, no drop. In the private build, the glob suite result was 53 passes of 53. SETUP records the public copy results. The public copy skips `sealed file verification` because the private answer key is absent. No overall review result is claimed by these files.

## Cost per run
No runtime model calls. Compute, hosting, storage and review cost unmeasured.
