# P2: Engagement Design

Exclusions: 6
Done tests: 5

## Outcome

A synthetic proposal card for human review. Product PARKED. No offer or measured client outcome.

## Scope

Closed schema and catalogue, channels, units, quantity and time arithmetic, independent recounts, applied state, prior adjustments, duplicate and conflicting records, cross-list gaps, role separation, text holds, receipts and final-output checks.

## Done tests

Five groups define the synthetic checks: Node tests, seals, labelled regressions, clean controls and switch-off checks. Runner post-fix on 29 December 2026: full Node commands each passed 2,518 of 2,518 tests; seal comparisons matched 12 of 12; supplied dev matched 7 of 7 with 2 clean releases of 2 and 0 wrong releases of 7; sealed and blind regressions each matched 40 of 40 with 10 clean releases of 10 and 0 wrong releases of 40. Supplied probe regression matched 14 of 14 with QC 5 READY of 5 and 0 wrong releases of 14. Switch off returned 0 READY of 40 sealed and 0 READY of 40 blind cases. Sealed, blind and supplied probe sets were rerun after the fix.

## Exclusions

Stock approval, stock application, inventory posting, theft detection, title/binName wording interpretation and replacing manager review are excluded.

## Run cost and residual risk

No runtime model calls exist. Hosting, compute, storage and review cost are unmeasured. Real usefulness and movement-header compatibility remain open. All recorded n8n runs predate the fix. The fixed workflow was checked offline only. See README Known limits.
