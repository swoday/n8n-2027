# P2: Engagement Design

Exclusions: 5
Done tests: 5

## Outcome

A review card from synthetic supplied records. No client outcome is measured. Product parked, no offer.

## Scope

Schema, amounts, balance, periods, account eligibility, backup metadata, role separation, sign-offs, cap, seen register, currency, prose holds, output checks and demo receipts.

## Done tests

Synthetic status and reason agreement on 24 December 2026: dev 8 of 8, sealed regression 40 of 40, blind regression 40 of 40, supplied regression 10 of 10 and second-run fresh probes 38 of 38. Clean releases respectively 2 of 2, 10 of 10, 10 of 10, 5 of 5 and 10 of 10. Wrong releases respectively 0 of 8, 0 of 40, 0 of 40, 0 of 10 and 0 of 38. Only fresh probes were new after the fix, written by the same runner.

## Exclusions

Ledger posting, live accounting data, approving journals, fraud detection and foreign-currency release are excluded.

## Run cost and residual risk

No model calls, hence zero model-call running cost. Hosting unmeasured. Every non-blank prose field holds. Xero requires narration; most real journals may hold and the share is unknown. A backup reference does not prove the backup exists or supports the amount. All context is supplied; intake must stamp decision_at. The six open findings are in README.
