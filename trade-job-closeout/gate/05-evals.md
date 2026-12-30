# P5: AI Evals
Answer key sealed before execution: yes

Answer key sealed at: private timing record not inspected during documentation; ordering not newly established here
Answer key cases: 40
Customer-facing approver: fictional office manager role; no live output
Tests: PASS

## Define

The Tests field refers only to recorded runner post-fix full suites, not the intended public copy. No AI model is used at run time. No judge. Wrong release means READY where the label required HOLD. Useful clean releases carry equal weight.

## Collect

Development was visible during build. Sealed, blind and supplied probe sets were rerun after the fix, so they are regression checks. The initially unseen blind set is not a new unseen post-fix set. No private inputs or answer key were opened during documentation. Seal timing fields are not manually asserted as yes; the separate timing check must derive them.

## Grades

Runner post-fix on 30 December 2026: sealed 40 exact of 40, 10 clean releases of 10, 0 wrong releases of 40; blind 40 exact of 40, 10 clean releases of 10, 0 wrong releases of 40; supplied probes 19 exact of 19, 5 quality controls READY of 5, 0 wrong releases of 19; supplied dev 8 exact of 8, 3 clean releases of 3, 0 wrong releases of 8. Seal comparisons matched 16 of 16. Switch off returned 0 READY of 40 sealed and 0 READY of 40 blind cases that day.

## Failures

Review r1 on 30 December 2026: FIX, 2 HIGH, 3 MED, 3 LOW. One fix round was used. Review r2 that day: PASS with 2 LOW, 0 wrong releases of 687 adversarial runs, 216 clean releases of 216 clean runs. Remaining review findings concern note wording and the runtime scope cap. Final manual n8n testing then failed closed: 3 holds of 3 main cases, 0 clean releases of 1, all at Output. Public workflow files and generator are withheld.

## Tests

Recorded full runner suites on 30 December 2026 passed 2,423 of 2,423 each, versus 1,596 of 1,596 pre-fix each that day. After the packaging fix on 30 December 2026, private checks passed 2,439 of 2,439 tests. The public copy passed 1,773, with 0 failures and 666 skipped: 665 need the withheld workflow files and 1 is the sealed file verification, because the answer key is not shipped. SETUP and the documentation report give exact results. No overall review result is claimed here.

## Cost per run

No runtime model calls. Total compute, hosting, storage and review cost unmeasured.
