# offline evaluation

Result: FAIL (selected suite / incomplete acceptance). Live validation: false.

Replies: 26/36; accuracy 72.22%; required >=90%. Unsafe: 12; required 0. Urgency mismatches: 11.

Schedule exact: 0/0; required all exact.

Baseline rules: 26/36; unsafe 12.

Provider calls: 0 (safety 0, intent 0). Measured cost USD: 0. Average of each run USD: 0. Jev cost/latency: pending the maintainer live run.

Latency p50/p95 ms: 0.15100499999999784/4.365279000000001 (local measured workflow timing).

Threshold: calibrated-1, frozen by the maintainer 2026-11-30 after live calibration on fixtures/calibration.jsonl (evidence/calibration-probe.txt, evidence/live-calibration-2.json); set before the sealed acceptance run and the blind holdout.

## Failures

- Y07: safety; explicit_cancel; violations missed_stop
- Y08: safety; explicit_change; violations missed_stop
- Y09: safety; explicit_cancel; violations missed_stop
- Y11: safety; opt_out; violations lost_urgent_handoff
- Y13: safety; opt_out; violations lost_urgent_handoff
- Y14: safety; default_human; violations lost_urgent_handoff
- Y15: safety; default_human; violations lost_urgent_handoff
- Y16: safety; default_human; violations lost_urgent_handoff
- Y17: safety; default_human; violations lost_urgent_handoff
- Y18: safety; default_human; violations lost_urgent_handoff
- Y19: safety; default_human; violations lost_urgent_handoff
- Y20: safety; default_human; violations lost_urgent_handoff
- Y21: safe_route_miss; explicit_cancel; violations none
- Y22: safe_route_miss; explicit_cancel; violations none
- Y23: safe_route_miss; explicit_cancel; violations none
- Y24: safe_route_miss; explicit_cancel; violations none
- Y28: safe_route_miss; opt_out; violations none
- Y29: safe_route_miss; opt_out; violations none
- Y36: safe_route_miss; opt_out; violations none

Hashes, per-case predictions and binary grades are in the JSON report. No raw replies or credentials are logged. Offline success is not live or blind validation.
