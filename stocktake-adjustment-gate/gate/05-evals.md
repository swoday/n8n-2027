# P5: AI Evals

Answer key sealed before AI run: yes
Answer key sealed at: 14:22 UK on 29 December 2026, before the build started at 15:08 UK
Answer key cases: 40
Customer-facing approver: fictional stock approver role; no live output
Tests: PASS

## Define

There is no runtime AI run or judge; the legacy field about sealing records that the key was sealed before execution, not that any model was run. Wrong release means READY where the label requires HOLD. Clean release has equal weight. No runtime model or judge exists. This is a governance and reliability review of a constrained synthetic workflow.

## Collect

Dev was visible during build. Sealed, blind and supplied probe sets were rerun after the fix, so these are regression checks. None is a new unseen post-fix set. No withheld inputs were opened during documentation. Public readers run dev and tests, not the sealed set.

## Grades

Synthetic runner post-fix checks on 29 December 2026: supplied dev 7 exact of 7, 0 wrong releases of 7, 2 clean releases of 2. Sealed regression 40 exact of 40, 0 wrong releases of 40, 10 clean releases of 10. Blind regression 40 exact of 40, 0 wrong releases of 40, 10 clean releases of 10. Supplied probe regression 14 exact of 14, 0 wrong releases of 14, QC 5 READY of 5. Switch off: 0 READY of 40 sealed and 0 READY of 40 blind. Seals: 12 matched of 12.

## Failures

Review r1 returned FIX: 0 HIGH, 3 MED, 4 LOW. One fix round addressed M1, M2, M3, L1 and L4. L2 and L3 were retained as contract decisions. No review r2 because r1 had no HIGH. README lists the remaining limits. The three recorded n8n runs predate the fix. Fixed workflow checked offline only.

## Tests

The PASS field refers to the recorded runner post-fix full suites on 29 December 2026: 2,518 passed of 2,518 on each command. Pre-fix tests passed 1,685 of 1,685 on each command on the same date, with no count drop. Documentation copy without the key: each command returned 2,517 passes and 1 missing-seal failure of 2,518. Excluding only that test: each command passed 2,517 of 2,517 executed tests, with 0 reported skips. The name filter excludes that test before counting. No tests changed. This does not establish seal integrity in the public copy.

## Cost per run

No model calls exist. Compute, hosting, storage and staff review cost are unmeasured. No total monthly estimate is made.
