# P2: Engagement Design

Exclusions: 6
Done tests: 5

## Outcome

A synthetic review card for a person. No measured client outcome. Product PARKED, no offer.

## Scope

Closed schema, channels, GBP, PO approval, document links, item codes, price tolerance, amounts, cumulative receipt and prior-bill quantities, duplicates, role separation, text holds, audit receipt and guarded Output.

## Done tests

Five check groups define completion: Node tests, seal checks, labelled regression sets, clean controls and switch-off checks. On 28 December 2026, recorded post-fix Node tests passed 1,351 of 1,351 on each command and seals matched 11 of 11. Supplied dev matched 8 of 8, with 0 wrong releases of 8 and 2 clean releases of 2. Sealed regression matched 40 of 40, with 0 wrong releases of 40 and 10 clean releases of 10. Blind regression matched 40 of 40, with 0 wrong releases of 40 and 10 clean releases of 10. Supplied probe regression matched 12 of 12, with 0 wrong releases of 12 and 5 clean releases of 5. Switch-off regression returned 0 READY of 40 sealed and 0 READY of 40 blind cases. All are synthetic. Regression sets were rerun after the fix.

## Exclusions

Bill approval or payment, accounting posting, fraud detection, description interpretation, other free-text interpretation and currencies other than GBP are excluded.

## Run cost and residual risk

No runtime model calls exist. Hosting, storage and staff review cost are unmeasured. Real release rate is unknown. Legitimate split receipts with repeated references hold. All recorded n8n runs were pre-fix; the fixed workflow was checked offline only. README lists the remaining LOW findings and public-copy exclusion.
