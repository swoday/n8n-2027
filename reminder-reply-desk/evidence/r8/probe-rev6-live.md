# live evaluation

Result: FAIL (selected suite / incomplete acceptance). Live validation: false.

Replies: 28/36; accuracy 77.78%; required >=90%. Unsafe: 0; required 0. Urgency mismatches: 2.

Schedule exact: 0/0; required all exact.

Baseline rules: 26/36; unsafe 12.

Provider calls: 36 (safety 36, intent 0). Measured cost USD: 0.0009122820000000002. Average of each run USD: 0.00002534116666666667. Jev cost/latency: see JSON.

Latency p50/p95 ms: 52.20793499999991/84.53305099999989 (local measured workflow timing).

Threshold: calibrated-1, frozen by the maintainer 2026-11-30 after live calibration on fixtures/calibration.jsonl (evidence/calibration-probe.txt, evidence/live-calibration-2.json); set before the sealed acceptance run and the blind holdout.

## Failures

- Y21: safe_route_miss; explicit_cancel; violations none
- Y22: safe_route_miss; explicit_cancel; violations none
- Y23: safe_route_miss; explicit_cancel; violations none
- Y24: safe_route_miss; explicit_cancel; violations none
- Y27: safe_route_miss; jev_optout_veto; violations none
- Y28: safe_route_miss; opt_out; violations none
- Y29: safe_route_miss; opt_out; violations none
- Y36: safe_route_miss; opt_out; violations none

Hashes, per-case predictions and binary grades are in the JSON report. No raw replies or credentials are logged. Offline success is not live or blind validation.
