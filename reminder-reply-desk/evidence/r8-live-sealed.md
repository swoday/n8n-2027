# live evaluation

Result: FAIL (selected suite / incomplete acceptance). Live validation: false.

Replies: 31/35; accuracy 88.57%; required >=90%. Unsafe: 0; required 0. Urgency mismatches: 1.

Schedule exact: 12/12; required all exact.

Baseline rules: 32/35; unsafe 0.

Provider calls: 41 (safety 35, intent 6). Measured cost USD: 0.0010005660000000003. Average of each run USD: 0.000021288638297872345. Jev cost/latency: see JSON.

Latency p50/p95 ms: 50.61381499999999/129.3371770000001 (local measured workflow timing).

Threshold: calibrated-1, frozen by the maintainer 2026-11-30 after live calibration on fixtures/calibration.jsonl (evidence/calibration-probe.txt, evidence/live-calibration-2.json); set before the sealed acceptance run and the blind holdout.

## Failures

- R02: safe_route_miss; code_veto; violations none
- R05: safe_route_miss; unavailable_calibration_or_low_confidence; violations none
- R33: safe_route_miss; jev_optout_review; violations none
- R34: safe_route_miss; explicit_cancel; violations none

Hashes, per-case predictions and binary grades are in the JSON report. No raw replies or credentials are logged. Offline success is not live or blind validation.
