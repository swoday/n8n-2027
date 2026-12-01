# P2: Engagement Design

Exclusions: 6
Done tests: 5

## Outcome

By completion of this local build, move from no executable evidence to a recorded verdict for every supplied synthetic case, measured in watchdog check cycles and caught alert-required cases, proven by the test logs and per-case evaluator. This is a local acceptance target, not a promised client improvement.

## Scope

Five-flow Heartbeat, recent-success timing against expected windows, daily digest preparation and independent external-check simulation. Fixture transport and stub check-in are the default.

## Done tests

Binary tests: failure remains visible after success; quiet windows suppress absence only; strict pause retains history/check-in; overlapping reads do not prepare twice after committed state; missing external pings create an independent preparation. All are present in the executed test suite.

## Exclusions

No ID reconciliation; no synthetic bookings; no Jev; no language model; no sends; no automatic watched-flow repair. Live installation and follow-up independent review remain separate work.

## Run cost and residual risk

Run-cost estimate: Hosting assumption, not a quote: £0.02 per compute hour plus £5 fixed allocation per month, including an independent monitor. At 2,976 scheduled watchdog check cycles in December 2026 (every 15 minutes), measured mean compute converts to £0.000000013 per cycle under that assumed rate. With the fixed allocation, estimated cost is £0.00168012 per cycle and £5.00003930 per month. Estimated monthly range: £5.00000000–£7.00005501; the floor includes the fixed commitment. No hosting invoice was measured. Real supplier plans and retry volume must replace these assumptions.
Residual-risk acceptance: required from client before live use, not obtained in a synthetic demo. Metadata cannot prove a business result; real delivery and concurrent persistence remain unproven.
