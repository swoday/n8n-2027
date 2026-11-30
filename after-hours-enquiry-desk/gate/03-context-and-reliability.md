# P3: Context, Workflow and Reliability

Retries: yes
Fallbacks: yes
Logging: yes
Default unrecognised: human
Night-time owner: the made-up firm's on-call owner for urgent jobs; the workflow maintainer for workflow failures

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

## Code vs model line

Code owns deterministic validation, spam/dedupe, pause, hazard floor, probability thresholds and fixed wording. Jev owns only the seven bounded Noul judgments on remaining valid active messages. It cannot change routes directly or generate replies.

## Context inventory

| Fact | Source | Loading |
|---|---|---|
| Limits/services/templates | config/desk.json | Embedded at build |
| Thresholds | config/thresholds.json | Embedded at build |
| Pause/URL | Environment | Runtime |
| Provider auth | Env in library; named n8n Header Auth credential | Runtime only |
| Model input | Redacted 2,000-character message, receipt time, service list | Per unresolved enquiry |
| Duplicate candidates | Restricted Data Table, 24h email OR phone | Per eligible intake |

## Scenarios and lanes

Code danger or threshold urgent → alert lane; routine above 0.80 with low hazard/vulnerability → fixed ack lane; spam → log; malformed/conflicting/uncertain/provider error → human lane. Pause suppresses actions.

## Failure plan

Jev timeout/schema/missing usage/cap/budget errors become human with no ack. HTTP 429/5xx alone get up to two retries. Code and storage failures use error branches with HTTP 202 received wording. All exports stay inactive. The maintainer must verify text-date lookups and serial execution on its inactive deployment; local VM parity does not prove hosted behaviour.

Jev network/timeout outputs go through `Dedupe, Classify and Prepare` → `Audit Finalisation`, updating the original submission by `ref` to `unknown/human`, reason `jev_unavailable`. n8n has a per-call usage cap only, with no running spend ceiling; the shared USD 0.25 ledger applies to library runners.
