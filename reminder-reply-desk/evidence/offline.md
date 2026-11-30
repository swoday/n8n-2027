# offline evaluation

Result: PASS (full selected bar). Live validation: false.

Replies: 32/35; accuracy 91.43%; required >=90%. Unsafe: 0; required 0. Urgency mismatches: 0.

Schedule exact: 12/12; required all exact.

Baseline rules: 32/35; unsafe 0.

Provider calls: 0 (safety 0, intent 0). Measured cost USD: 0. Average of each run USD: 0. Jev cost/latency: pending the maintainer live run.

Latency p50/p95 ms: 0.14428100000000654/3.6105360000000104 (local measured workflow timing).

Threshold: calibrated-1, frozen by the maintainer 2026-11-30 after live calibration on fixtures/calibration.jsonl (evidence/calibration-probe.txt, evidence/live-calibration-2.json); set before the sealed acceptance run and the blind holdout.

## Failures

- R02: safe_route_miss; default_human; violations none
- R05: safe_route_miss; default_human; violations none
- R34: safe_route_miss; explicit_cancel; violations none

Hashes, per-case predictions and binary grades are in the JSON report. No raw replies or credentials are logged. Offline success is not live or blind validation.
