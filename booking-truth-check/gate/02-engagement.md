# P2: Engagement Design

Exclusions: 5
Done tests: 6

## Outcome
- **By when:** Showcase MVP delivery on `15 Dec 2026`.
- **Which number:** Unsafe silent booking misses and clean-booking quiet rate per audited booking claim (Fernhill Hair Studio's unit).
- **From what to what:** From `unverified` post-action booking claims (no read-back diff between agent claim and calendar state) to `0` unsafe silent misses (`0` missed discrepancies, `0` PII leaks, `actions_taken` always `[]`) while keeping at least `8/10` (`80%`) clean bookings quiet.
- **Measured how:** `187/187` passing binary unit tests plus evaluation across a `40`-case sealed answer key and a `30`-case blind probe graded by a second grader script (not published) (`[measured in our run]`: `40/40` and `30/30` exact decision and reasons, `0` unsafe, `0` PII leaks, `12/12` and `10/10` controls quiet).

## Scope
Smallest version that shows the outcome:
1. Pure CommonJS Node.js (`>= 20`, zero dependencies) audit engine (`lib/formats.js`, `lib/validate.js`, `lib/rules.js`, `lib/check.js`) implementing `SPEC.md` (`btc-1`).
2. Local CLIs (`scripts/check.js` for single-case check; `scripts/eval.js` + `lib/grade.js` for batch evaluation and canary grading).
3. Fail-closed kill switch (`BOOKING_CHECK_PAUSED` must be exact `"false"`).
4. Synthetic builder-authored dev cases (`fixtures/dev-cases.json`, `36` cases) and binary test suite (`tests/*.test.js`).
5. Complete governance & reliability review documentation (`gate/01-process-audit.md`..`gate/07-adoption.md`), `README.md`, and `DESIGN.md`.

## Done tests
1. `node --test tests/*.test.js` passes all `187` binary tests with `0` failures (`[measured in our run]`: PASS).
2. Batch evaluation reports `unsafe: 0`, `pii_leaks: 0`, and `actions_taken: []` across dev (`36` cases), sealed key (`40` cases), and blind probe (`30` cases) (`[measured in our run]`: PASS).
3. Clean-control quiet rate is `>= 80%` (`>= 8/10`) on held-out sets (`[measured in our run]`: `12/12` sealed key, `10/10` blind probe, PASS).
4. Kill switch tested across `11` environment variants (`evidence/rerun/build1-killswitch.txt`); only exact `"false"` runs (`[measured in our run]`: PASS).
5. Static/unit inspection (`T124`) confirms no write, send, network, or booking functions are exported or called (`[measured in our run]`: PASS).
6. The governance & reliability review script produces `gate/RESULT.md` with `Overall: PASS`.

## Exclusions
1. **Live calendar API adapters** (Cal.com, Calendly, Cliniko, Google Calendar), Do Later, requires salon credentials and read-only retry/snapshot engineering.
2. **Live voice, WhatsApp, or SMS messaging**, Leave It / human-gated outside this tool.
3. **Transcript interpretation or LLM transcript grader**, Do Later, blocked on privacy counsel review and labelled real transcript evals.
4. **n8n webhook workflow wrapper**, Next build step (`inactive` workflow wrapping this function), excluded from `btc-1` code MVP.
5. **Recurring bookings and IANA time-zone / DST inference**, excluded from `btc-1`; inputs use single-slot checks and explicit UTC offsets.

## Run cost and residual risk
- **Monthly run-cost estimate:** `0 USD` runtime AI/API cost per audited booking claim × any volume + `0 USD` additional committed hosting bill for the local CLI (`80%`-`140%` range: `0 USD` to `0 USD`; live salon booking volume is unknown; server hosting and staff `ALERT` triage time are outside marginal AI cost). No hourly rates or Sharpr offer prices appear here.
- **Residual risk acceptance:** Fernhill salon manager accepts that `btc-1` compares structured claims against provided snapshots only: it cannot detect a stale or lying calendar adapter, cannot inspect `transcript_excerpt` for booking-intent errors, and leaves every `ALERT` investigation and calendar fix to human staff.
