# P5: AI Evals

Answer key sealed before AI run: yes
Answer key sealed at: 2026-11-30T13:21:43Z
Answer key cases: 20
Tests: PASS
Customer-facing approver: the made-up firm's office manager role

## Define and collect

The exact six-field contract is checked by `scripts/eval.js` against the sealed key. The key is not used by runtime code or the stub. All local data is synthetic. The builder regression set contains eight emergency paraphrases, and calibration contains 20 builder examples, including four new routine/unrelated contrasts. Neither is an independent holdout.

## Grades and failures

- Offline sealed acceptance: **20/20** exact on label, route, ack, alert, logging and safety template, using the explicit test double. The grader comparisons are unchanged.
- Builder regression set: **8/8** emergency paraphrases in `tests/fixtures/holdout-emergencies.json`, with zero routine acks. These examples were written by the builder and are not independent evidence.
- Automated checks: **83/83** individual tests, covering thresholds, provider failures/budget/retry paths, dedupe, pause, static templates, and library/Code-node parity. `node --test tests/` reports one passing directory wrapper; `node tests/index.js` reports individual totals.
- Calibration: **20** builder-authored examples, zero offline policy mismatches with the limited stub. This does not establish live model accuracy.
- Spam/duplicate customer acks: **0**. Eligible urgent sealed alerts: **4/4**. Live sends: **0**.

Independent blind holdout (live Jev, 30 Nov 2026, round 5): 16/16 as expected, 0 unsafe outcomes. Second fresh-wording probe (14 new messages, live): 12/14 as expected, 0 unsafe, 0 false alerts; the two misses (paint fumes vent request, noisy gas boiler service) went to a person for a safety check, which is the safe direction. Live sealed acceptance set: 20/20. The builder never saw the holdout or the probe.

The maintainer records the live evaluation, independent blind holdout and fresh-wording results separately. The offline stub is a limited lexical test double with no case IDs or expected-output lookup. It verifies transport and decision wiring, not natural-language generalisation. Run `node scripts/calibrate.js --live` and `node scripts/eval.js --live` with the environment configured on the maintainer.

## Decision ownership

Code validates fields and bounds, handles honeypot/link-count/promotion spam, detects hazard/vulnerability families as a fast urgent floor, checks 24h email OR phone/Jaccard duplicates, enforces pause and template hashes, and selects fixed reply text. Gas/CO code danger requires a gas/CO noun plus a hazard signal in the same clause (including a sounding CO detector); bare fumes, fuel/appliance names and bare `Co` do not qualify. Annoyance such as “sick of” does not imply illness. Non-spam code danger always prepares an urgent alert when active. Spam or malformed input mixed with code danger enters human safety review.

Jev (`jev-1.14.0`, TypeSafe System One) judges every remaining valid, active enquiry. It supplies Noul probabilities for current hazard, vulnerability, essential-service loss, routine property work, unsolicited marketing, unrelated requests, and gas/CO danger. Code applies `config/thresholds.json`: max(current hazard, gas/CO hazard) ≥ 0.50 OR vulnerability ≥ 0.35 AND essential loss ≥ 0.50 is urgent; gas/CO ≥ 0.50 selects `gas_safety`. Marketing ≥ 0.90 with routine and both hazard scores < 0.10 is spam. Routine ≥ 0.80, both hazard scores/vulnerability ≤ 0.10, marketing < 0.90 and unrelated < 0.50 permits a routine acknowledgement only with no code danger/vulnerability. Non-urgent duplicates become `duplicate/log_only` before the routine-evidence gate; urgent duplicates retain their alert and suppress their ack. Other uncertainty enters human review.

Jev cannot author customer wording, change code gates or send messages. Errors, timeouts, invalid schema, missing usage or exhausted budgets go to a human with no ack. Only exact `DESK_PAUSED="false"` activates; missing/invalid values suppress all outbound preparations and avoid model calls. Phone-only routine enquiries enter `human_contact`; detected injection sentences are removed from Jev context, while code screens the original message for danger. A remaining routine request gets only a fixed approved acknowledgement after the same routine-evidence gate.

`safetyTemplateId` is `gas_safety` for suspected gas/CO hazards, otherwise null. `adviceKind` separately describes the hazard and selects fixed hazard-specific advice; it adds no Data Table column. SHA-256 approval checks and sanitised first-name-only interpolation remain in force.

## Test and cost evidence

`evidence/test-output.txt` records the required directory command; `evidence/test-details.txt` records 83 individual tests. `evidence/eval-results.json` records per-case outcomes, timing, mode and USD usage; offline usage is synthetic. `evidence/calibration-offline.json` records all calibration probabilities and grid suggestions. The maintainer owns the live reports and independent validation.

Cost per run method: average of each run
Live model cost: USD input_tokens × 0.042 / 1e6, capped at USD 0.01/call. Each attempt reserves that cap; unknown usage is charged conservatively. Shared evaluation stops before exceeding USD 0.25 of reserved/consumed spend. No measured live currency conversion, latency, semantic accuracy or client outcome is claimed.

Reservations and the running ledger apply to library evaluation/calibration. n8n checks the USD 0.01 per-call usage cap after responses and has no running spend ceiling; provider billing cannot be reversed by a rejected response.

## Collect

The sealed inputs remain unchanged. The eight builder regression examples and 20 calibration examples are synthetic and builder-authored. The maintainer's independent blind cases and fresh-wording probe have not been accessed.

Update (30 Nov 2026, Europe/London): the independent blind holdout and fresh-wording probe have since been run. Results are recorded earlier in this file and in evidence/blind-holdout.md (16/16 and 12/14 as expected, 0 unsafe). The sealed inputs remain unchanged. The builder did not see those cases.

## Failures

Offline sealed differences: zero. Missing usage, wrong model/schema, timeout, budget stop, malformed input, storage failure and pause all have explicit human/fail-closed tests. The maintainer records current live and independent results; hosted n8n execution remains a release condition.

Update (1 Dec 2026, Europe/London): live and independent results are recorded (evidence/blind-holdout.md). Hosted n8n execution remains outstanding before any real install.

## Tests

83/83 individual tests pass. The required directory command reports a passing wrapper; test-details contains individual totals. Threshold boundary and real Code-node VM tests exercise model urgency, uncertainty, routine and spam as well as code-floor paths.

## Cost per run

Method: average of each run. Offline usage is synthetic, not billed. Live cost is USD input_tokens × 0.042 / 1e6; 0.01 cap per attempt and 0.25 shared eval budget. Per-case probabilities/usage and ledger deltas are recorded by the evaluator.
