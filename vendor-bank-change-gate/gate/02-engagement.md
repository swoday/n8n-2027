# P2: Engagement Design

Exclusions: 5
Done tests: 4

## Outcome

A redacted review card from synthetic supplied records. No client outcome or demand for a standalone gate has been measured. Parked, no offer.

## Scope

Typed intake, schema, links, supplied callback and approval checks, account comparison, exposure checks, text holds, output validation and demo audit receipts.

## Done tests

Recorded on 23 December 2026: sealed regression 40 of 40 status and reasons exact; blind regression 40 of 40 exact; supplied-probe regression 10 of 10 exact; fresh probes 35 of 35 status with 23 of 23 reason-labelled cases exact. Only the fresh set was new after the fix; 12 of 35 were status-only.

## Exclusions

Live supplier records, account edits, payments, callbacks and fraud detection are excluded. All companies and people are fictional.

## Run cost and residual risk

No model calls, hence zero model-call running cost. Hosting is unmeasured. Free text holds and real text-free share is unknown. A PASS or FULL_MATCH input does not prove authenticity. Input decision_at controls callback age. All four LOW findings remain open; see README. Hangs, aborts and terminal bypass were not tested.
