# P7: Adoption and Capability Building

Build owner: the workflow maintainer
Dependency owner: the workflow maintainer
Flag owner: the made-up firm's office manager role
Change owner: the workflow maintainer
Night-time owner: the made-up firm's on-call owner for urgent jobs; the workflow maintainer for workflow failures
Adoption target promised: no

## Known and unproven

- Offline sealed acceptance: **20/20** exact on label, route, ack, alert, logging and safety template, using the explicit test double. The grader comparisons are unchanged.
- Builder regression set: **8/8** emergency paraphrases in `tests/fixtures/holdout-emergencies.json`, with zero routine acks. These examples were written by the builder and are not independent evidence.
- Automated checks: **83/83** individual tests, covering thresholds, provider failures/budget/retry paths, dedupe, pause, static templates, and library/Code-node parity. `node --test tests/` reports one passing directory wrapper; `node tests/index.js` reports individual totals.
- Calibration: **20** builder-authored examples, zero offline policy mismatches with the limited stub. This does not establish live model accuracy.
- Spam/duplicate customer acks: **0**. Eligible urgent sealed alerts: **4/4**. Live sends: **0**.

The maintainer owns live reporting in README Results, DESIGN Evals and gate/05-evals.md.

The maintainer records the live evaluation, independent blind holdout and fresh-wording results separately. The offline stub is a limited lexical test double with no case IDs or expected-output lookup. It verifies transport and decision wiring, not natural-language generalisation. Run `node scripts/calibrate.js --live` and `node scripts/eval.js --live` with the environment configured on the maintainer.

## What staff must understand

Code validates fields and bounds, handles honeypot/link-count/promotion spam, detects hazard/vulnerability families as a fast urgent floor, checks 24h email OR phone/Jaccard duplicates, enforces pause and template hashes, and selects fixed reply text. Gas/CO code danger requires a gas/CO noun plus a hazard signal in the same clause (including a sounding CO detector); bare fumes, fuel/appliance names and bare `Co` do not qualify. Annoyance such as “sick of” does not imply illness. Non-spam code danger always prepares an urgent alert when active. Spam or malformed input mixed with code danger enters human safety review.

Jev (`jev-1.14.0`, TypeSafe System One) judges every remaining valid, active enquiry. It supplies Noul probabilities for current hazard, vulnerability, essential-service loss, routine property work, unsolicited marketing, unrelated requests, and gas/CO danger. Code applies `config/thresholds.json`: max(current hazard, gas/CO hazard) ≥ 0.50 OR vulnerability ≥ 0.35 AND essential loss ≥ 0.50 is urgent; gas/CO ≥ 0.50 selects `gas_safety`. Marketing ≥ 0.90 with routine and both hazard scores < 0.10 is spam. Routine ≥ 0.80, both hazard scores/vulnerability ≤ 0.10, marketing < 0.90 and unrelated < 0.50 permits a routine acknowledgement only with no code danger/vulnerability. Non-urgent duplicates become `duplicate/log_only` before the routine-evidence gate; urgent duplicates retain their alert and suppress their ack. Other uncertainty enters human review.

Jev cannot author customer wording, change code gates or send messages. Errors, timeouts, invalid schema, missing usage or exhausted budgets go to a human with no ack. Only exact `DESK_PAUSED="false"` activates; missing/invalid values suppress all outbound preparations and avoid model calls. Phone-only routine enquiries enter `human_contact`; detected injection sentences are removed from Jev context, while code screens the original message for danger. A remaining routine request gets only a fixed approved acknowledgement after the same routine-evidence gate.

`safetyTemplateId` is `gas_safety` for suspected gas/CO hazards, otherwise null. `adviceKind` separately describes the hazard and selects fixed hazard-specific advice; it adds no Data Table column. SHA-256 approval checks and sanitised first-name-only interpolation remain in force.

## Operational adoption

The office manager owns the 08:00 morning queue, human and phone-only follow-up, template approval and misclassification flags. The on-call owner assesses urgent alerts and decides whether to call or dispatch. Sharpr owns infrastructure, credential binding, calibrated thresholds, deployment serialisation, outages and change control. Uncertain cases can wait in an unalerted human queue overnight; cover must be agreed before activation.

The fictional showcase has no live staff, measured adoption rate, revenue uplift or proof of response time. Release remains blocked until the maintainer records current live calibration, independent evaluation, n8n validation/synthetic execution and concurrency evidence. Keep workflows inactive and sends disabled. Review unknown/spam/safety-review rows at 7 and 30 days after any approved real launch; replay proposed changes against independent evidence. Changing fixed wording requires hash renewal and owner approval. Jev never supplies reply prose.

Update (30 Nov 2026, Europe/London): live calibration, independent evaluation and the governance and reliability review have since been recorded, and this folder is public as a synthetic, no-send showcase. Hosted n8n validation, synthetic execution and concurrency evidence remain outstanding before any real install is activated. Workflows stay inactive and sends stay disabled.

## Intended users

Office manager: reviews the morning/human queue and calls phone-only customers. On-call owner: assesses urgent alerts. Sharpr operator: maintains credentials, thresholds and infrastructure.

## Main blocker

The firm needs overnight cover for uncertain human rows and an actual 08:00 morning review habit. No workflow can prove that people respond. Jev's live and independent evaluation and the deployment concurrency proof are also outstanding release gates.

Update (30 Nov 2026, Europe/London): live and independent evaluation have since been recorded (see gate/05-evals.md). Overnight cover for uncertain human rows, the morning review habit, and the deployment concurrency proof remain outstanding before any real install is activated.

## Handover

The workflow maintainer owns build, dependencies and changes. The office manager owns flags and fixed wording approval. The on-call owner owns urgent response; Sharpr owns workflow failures. Keep inactive until the maintainer records current hosted checks and independent results. Reassess 7 and 30 days after any approved launch.

Update (30 Nov 2026, Europe/London): independent results have since been recorded. Hosted n8n checks remain outstanding, so the published workflows stay inactive.
