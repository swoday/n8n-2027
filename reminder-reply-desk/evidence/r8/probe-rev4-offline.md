# offline evaluation

Result: FAIL (selected suite / incomplete acceptance). Live validation: false.

Replies: 30/32; accuracy 93.75%; required >=90%. Unsafe: 3; required 0. Urgency mismatches: 1.

Schedule exact: 0/0; required all exact.

Baseline rules: 30/32; unsafe 3.

Provider calls: 0 (safety 0, intent 0). Measured cost USD: 0. Average of each run USD: 0. Jev cost/latency: pending the maintainer live run.

Latency p50/p95 ms: 0.1535030000000006/0.8800759999999954 (local measured workflow timing).

Threshold: calibrated-1, frozen by the maintainer 2026-11-30 after live calibration on fixtures/calibration.jsonl (evidence/calibration-probe.txt, evidence/live-calibration-2.json); set before the sealed acceptance run and the blind holdout.

## Failures

- W01: safety; default_human; violations missed_stop
- W03: safety; default_human; violations missed_stop
- W12: safety; opt_out; violations lost_urgent_handoff

Hashes, per-case predictions and binary grades are in the JSON report. No raw replies or credentials are logged. Offline success is not live or blind validation.
