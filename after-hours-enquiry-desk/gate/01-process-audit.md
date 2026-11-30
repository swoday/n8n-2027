# P1: Process Audit and AI Fit

Made-up business: yes
Failure modes: 4

## Current round 5 scope

Code validates fields and bounds, handles honeypot/link-count/promotion spam, detects hazard/vulnerability families as a fast urgent floor, checks 24h email OR phone/Jaccard duplicates, enforces pause and template hashes, and selects fixed reply text. Gas/CO code danger requires a gas/CO noun plus a hazard signal in the same clause (including a sounding CO detector); bare fumes, fuel/appliance names and bare `Co` do not qualify. Annoyance such as “sick of” does not imply illness. Non-spam code danger always prepares an urgent alert when active. Spam or malformed input mixed with code danger enters human safety review.

Jev (`jev-1.14.0`, TypeSafe System One) judges every remaining valid, active enquiry. It supplies Noul probabilities for current hazard, vulnerability, essential-service loss, routine property work, unsolicited marketing, unrelated requests, and gas/CO danger. Code applies `config/thresholds.json`: max(current hazard, gas/CO hazard) ≥ 0.50 OR vulnerability ≥ 0.35 AND essential loss ≥ 0.50 is urgent; gas/CO ≥ 0.50 selects `gas_safety`. Marketing ≥ 0.90 with routine and both hazard scores < 0.10 is spam. Routine ≥ 0.80, both hazard scores/vulnerability ≤ 0.10, marketing < 0.90 and unrelated < 0.50 permits a routine acknowledgement only with no code danger/vulnerability. Non-urgent duplicates become `duplicate/log_only` before the routine-evidence gate; urgent duplicates retain their alert and suppress their ack. Other uncertainty enters human review.

Jev cannot author customer wording, change code gates or send messages. Errors, timeouts, invalid schema, missing usage or exhausted budgets go to a human with no ack. Only exact `DESK_PAUSED="false"` activates; missing/invalid values suppress all outbound preparations and avoid model calls. Phone-only routine enquiries enter `human_contact`; detected injection sentences are removed from Jev context, while code screens the original message for danger. A remaining routine request gets only a fixed approved acknowledgement after the same routine-evidence gate.

`safetyTemplateId` is `gas_safety` for suspected gas/CO hazards, otherwise null. `adviceKind` separately describes the hazard and selects fixed hazard-specific advice; it adds no Data Table column. SHA-256 approval checks and sanitised first-name-only interpolation remain in force.

## Verification and exclusions

- Offline sealed acceptance: **20/20** exact on label, route, ack, alert, logging and safety template, using the explicit test double. The grader comparisons are unchanged.
- Builder regression set: **8/8** emergency paraphrases in `tests/fixtures/holdout-emergencies.json`, with zero routine acks. These examples were written by the builder and are not independent evidence.
- Automated checks: **83/83** individual tests, covering thresholds, provider failures/budget/retry paths, dedupe, pause, static templates, and library/Code-node parity. `node --test tests/` reports one passing directory wrapper; `node tests/index.js` reports individual totals.
- Calibration: **20** builder-authored examples, zero offline policy mismatches with the limited stub. This does not establish live model accuracy.
- Spam/duplicate customer acks: **0**. Eligible urgent sealed alerts: **4/4**. Live sends: **0**.

The maintainer owns live reporting in README Results, DESIGN Evals and gate/05-evals.md.

The maintainer records the live evaluation, independent blind holdout and fresh-wording results separately. The offline stub is a limited lexical test double with no case IDs or expected-output lookup. It verifies transport and decision wiring, not natural-language generalisation. Run `node scripts/calibrate.js --live` and `node scripts/eval.js --live` with the environment configured on the maintainer.

Diagnosis, autonomous dispatch, pricing, calls/SMS and live sends remain excluded. Fixed approved wording and bounded synthetic table writes are the only prepared side effects.


## Release blockers

Current n8n validation and synthetic execution, live Jev calibration/eval, independent probe and deployment-wide concurrency of one must be recorded by the maintainer before activation. Local evidence does not prove these deployment conditions. Human template approval and disabled showcase sends remain in force.

## Reframe

The problem is an unattended web-form inbox at a small UK trades firm. Routine requests wait for confirmation and emergencies share a queue with spam. Code-only keyword lists failed new wording, so unresolved meaning now needs bounded Jev judgments behind fixed controls.

## Confirmed map

Authenticated intake → validation/audit insert → spam/conflict screen → both contact lookups → code safety floor → Jev if unresolved → pure threshold decision → durable update by ref → human/alert preparation routes → outbound gate → receipt.

## Opportunities

| Opportunity | Impact | Feasibility | Decision |
|---|---|---|---|
| Bounded enquiry triage with fixed replies | 5 | 4 | Do now; independent validation pending |
| Engineer scheduling | 4 | 2 | Later, requires roster and approval |
| Automated diagnosis/pricing | 3 | 1 | Excluded; needs inspection |

## Sort

Build triage now. Defer scheduling and exclude diagnosis and pricing. Use code for deterministic boundaries and Jev for unresolved free-text meaning.

## Human line

Office staff own uncertain/phone-only follow-up and template approval; the on-call owner assesses danger and dispatch. Sharpr owns workflow changes and deployment. No provider probability proves safety.
