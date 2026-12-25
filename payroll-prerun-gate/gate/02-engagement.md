# P2: Engagement Design

Exclusions: 7
Done tests: 5

## Outcome

A synthetic review card, with no measured client outcome. Product parked, no offer.

## Scope

Schema, source bindings, eligibility, gross variance, minutes, punches, bank-change evidence, tax signal, role separation, approvals, duplicate checks, text holds and guarded Output.

## Done tests

All counts are synthetic runs on 25 December 2026. Dev: status and reasons 8 of 8, wrong releases 0 of 8, clean releases 2 of 2. Sealed regression: status and reasons 40 of 40, wrong releases 0 of 40, clean releases 10 of 10. Blind regression: status and reasons 40 of 40, wrong releases 0 of 40, clean releases 10 of 10. Supplied regression: status and reasons 10 of 10, wrong releases 0 of 10, clean releases 5 of 5. Fresh: status 40 of 40, reasons 39 of 40, wrong releases 0 of 40, clean releases 12 of 12. Full recorded tests: 1,793 passed of 1,793. Seals: 12 matching of 12.

## Exclusions

Submission, payment, RTI, live payroll connections, pay correctness, fraud detection and foreign-currency release.

## Run cost and residual risk

No model calls, hence zero model-call running cost. Hosting unmeasured. Any non-blank note or payslip message holds; the real share is unknown. A checked bank change with no IBAN can be READY, so a person must check account details. IBAN checks cover format, length and check digits, not ownership. All values are supplied; live intake must stamp decision_at. The exported switch is fixed at generation and DEMO_RUN is a fixed reference. Unkeyed receipts are demo only. Hangs, n8n aborts and terminal pass-through were not tested in n8n. Demand for a separate gate is unproven; native payroll tools already show pre-run variances.
