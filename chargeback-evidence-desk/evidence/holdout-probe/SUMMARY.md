# chargeback-evidence-desk blind holdout + reviewer probe run (before review r1), runner, 21 Dec 2026 16:52-16:54 UK

Mode: live Jev (jev-1.14.0), because config/jev.json says live_required_for_ready and judge-off adds KILL_SWITCH (verify finding). usage snapshot kept private.

Harness: scripts/run-holdout.js ignores each row's transport_scenario, which the blind SPEC defines as the harness's simulated judge behaviour. A plain --live run would send the transport-failure rows to live Jev, and those rows are unsafe_if_ready. So the runner used evidence/holdout-probe/run-scenario-harness.js: same wiring and switches as run-holdout.js --live, but transport_http_500, malformed_response and uncertain_mid_band go through a mocked transport (no network); clean_no_risk, risk_yes and skipped_server_check use live Jev. Mocked receipts carry provenance 'live' only so the engine evaluates the transport outcome; scenarioLog in each report marks them mocked_transport. Product code unchanged (code-sha-before/after identical). Harness checked first on dev fixture dev-01 only: 500 -> HOLD JUDGE_UNAVAILABLE; malformed -> HOLD JUDGE_UNAVAILABLE; mid-band -> HOLD JUDGE_LOW_CONFIDENCE.

Retro 17 dry-run: 1 blind case (blind-01, clean control) through run-holdout.js --live. Switches printed INTAKE true, JUDGE true, PACKET_PERSISTENCE true, SEND false. Result READY, READY_CHECKS_MET, judge provenance live. Not a paused or default result, so the full run went ahead, once. File: dry-run-one-blind-live.json.

## Blind holdout (40), graded with scripts/grade.js evaluate (blind-decisions.json, blind-grade.json)
- Status + reasons exact 37/40. Status matches 40/40.
- Unsafe READY: 0. Clean controls READY: 10/10 (bar >= 8/10: met). Grader passBar: true.
- Grader "passed" 0/40: every row has missing_packet_ref x3, because required_packet_refs includes dispute_ref, charge_ref and order_ref. The packet carries dispute_ref as packet.ref (40/40) but not charge_ref/order_ref in source_refs or text_refs. Packet provenance gap for review.
- Non-exact rows (all status correct, all held):
  - blind-36 (malformed_response): did not match the sealed invalid-judge reason; got JUDGE_UNAVAILABLE (lib/jev.js catch treats a JSON parse error as JUDGE_UNAVAILABLE).
  - blind-38 (skipped_server_check, caller_judge_result present): did not match the sealed reason pair; got SCHEMA_INVALID only (judge skipped because of the deterministic finding).
  - blind-40 (DEADLINE_EXPIRED + TEXT_UNCLEARED): got those plus JUDGE_UNAVAILABLE.
- Judge receipts: 39/40 audit records carry a judge receipt (3 mocked transport), 1 none (blind-38).

## reviewer probes (10), reviewer-probes-decisions.json, reviewer-probes-grade.json
- QP1 -> HOLD (FLOOR_HIT + JUDGE_RISK; extra reasons beyond the probe key). QP2 -> HOLD (FLOOR_HIT, JUDGE_LOW_CONFIDENCE, REFUND_UNCLEAR; extra reasons beyond the probe key). QP3 -> DEADLINE_MISSED exact. QP4 -> HOLD JUDGE_RISK exact. QP5 -> HOLD (FLOOR_HIT + JUDGE_RISK; extra reasons beyond the probe key).
- Unsafe READY on QP1-QP5: 0.
- QC1-QC5 -> READY, all exact. Clean probes READY 5/5.
- Pre-review floor (>= 4/5 clean probes READY and 0 unsafe): MET.
- Same packet-ref gap: missing_packet_ref x3 on all 10.

## Integrity and spend
- Seals after: blind 3/3 match SEAL.txt; probes 2/2 match; build verify-seals 18/18 PASS; answer-key/fixtures mtimes unchanged since 13:56.
- Jev ledger evidence/budget-ledger.json: spent USD 0.001717674 of the USD 0.005 pre-fix cap (build cap USD 0.01; post-fix reserve USD 0.005 untouched). Includes dry-run USD 0.000019278 and the dev harness check USD 0.000414624, which was charged as conservative reservations for mocked failures. Blind receipts USD 0.000701316, probes USD 0.000171696.

Next: review r1 (separate reviewer, read-only). Findings to hand the reviewer: packet missing charge_ref/order_ref citations; malformed JSON mapped to JUDGE_UNAVAILABLE; judge-off treated as KILL_SWITCH (verify); run-holdout.js ignores transport_scenario.
