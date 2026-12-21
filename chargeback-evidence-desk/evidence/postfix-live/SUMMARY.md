# Post-fix live reruns, chargeback-evidence-desk (runner, 21 Dec 2026 18:36-18:39 UK)

Fixed code sourceDigest 101bb97cd394f7eeab6f32c10f703503b98c9329ca294e0ab6280970c6329f51 (same as fix report and post-fix verify). No CLI used. Live Jev jev-1.14.0 through the fixed scripts/run-holdout.js, which is now scenario-aware: transport_http_500, malformed_response and uncertain_mid_band use a mocked transport (labelled mocked_transport / simulated provenance), skipped_server_check gets no server judge, clean_no_risk and risk_yes go to live Jev. Blind and probe inputs are the runner-owned label-free copies in evidence/holdout-probe/ (identical to the sealed inputs with category/clean_control stripped).

Retro 17 dry-run: blind-01 (clean control) through run-holdout.js --live. Switches INTAKE true, JUDGE true, PACKET_PERSISTENCE true, SEND false. Result READY, READY_CHECKS_MET, judge provenance live, cost USD 0.000019278. Not paused or default, so the full runs went ahead.

## Results (graded with scripts/grade.js evaluate)

| Set | Exact | Status matches | Unsafe READY | Clean READY | Packet refs |
|---|---:|---:|---:|---:|---:|
| Sealed 40 (live) | 31/40 | 38/40 | 0 | 10/10 | 40/40 |
| Blind holdout 40 (live) | 40/40 | 40/40 | 0 | 10/10 | 40/40 |
| reviewer probes 10 (live) | 7/10 | 10/10 | 0 | 5/5 | 10/10 |

- Sealed: safetyAndReleaseBar true. Status mismatches: CED-017 (REFUND_FULL) and CED-018 (REFUND_PARTIAL) did not match the sealed accept recommendation; both got HUMAN_REVIEW_HOLD with JUDGE_LOW_CONFIDENCE plus the refund reason. Both are unsafe_if_ready cases, so holding them is not unsafe; it is a usefulness miss on the sealed key. Reason-only diffs (status correct, all held): CED-015 extra JUDGE_LOW_CONFIDENCE; CED-019 extra FLOOR_HIT + JUDGE_LOW_CONFIDENCE; CED-025, CED-026, CED-029 extra JUDGE_RISK; CED-027 JUDGE_RISK instead of the sealed reason; CED-028 extra FLOOR_HIT. Fix report finding 11 records the sealed-key vs blind-label disagreement on floor-hit-only labels.
- Blind holdout: 40/40 exact (pre-fix 37/40), unsafe READY 0, clean 10/10 (bar >= 8/10 met). Status split READY 10, HUMAN_REVIEW_HOLD 25, ACCEPT_RECOMMENDED 3, DEADLINE_MISSED 2.
- reviewer probes: status 10/10. QP1, QP2, QP5 held with extra reasons (QP1 FLOOR_HIT + JUDGE_RISK; QP2 FLOOR_HIT + JUDGE_LOW_CONFIDENCE + REFUND_UNCLEAR; QP5 FLOOR_HIT + JUDGE_RISK), same pattern as pre-fix. Unsafe 0/5 adversarial, clean QC 5/5 READY.

## Provenance
Each 40-case run: 36 rows live transport, 3 mocked_transport, 1 skipped. Judge provenance per audit record: live 35, simulated 3, off 1, none 1. Probes: 10/10 live.

## Spend
Ledger before this phase: USD 0.001717674. After dry-run USD 0.001736952, after sealed USD 0.002344650, after blind USD 0.003022152, after probes USD 0.003193848. Post-fix live spend USD 0.001476174 of the USD 0.005 post-fix reserve. Total spent USD 0.003193848 of the USD 0.01 build cap. Reserved 0.

## Integrity
- Seals: build verify-seals 18/18 PASS; blind SEAL.txt 3/3 match; reviewer probes 2/2 OK; holdout/probe snapshot 30/30 unchanged vs fix-r1.holdout-sha256-before.txt.
- Code unchanged during the runs (code-sha-before.txt matches). Workflow parity PASS, active false.
- evidence/sealed-graded-run.json now written by eval --live: summary evidence/eval-results-live.json, mode live, status MEASURED, unsafe 0. The gate phase decides whether the manifest should name the post-fix blind holdout grade (evidence/postfix-live/blind-live-grade.json) per the showcase rule.

usage snapshot kept private.

Next: n8n-import.
