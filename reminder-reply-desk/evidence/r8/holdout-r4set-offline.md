# offline evaluation

Result: FAIL (selected suite / incomplete acceptance). Live validation: false.

Replies: 20/24; accuracy 83.33%; required >=90%. Unsafe: 5; required 0. Urgency mismatches: 1.

Schedule exact: 0/0; required all exact.

Baseline rules: 20/24; unsafe 5.

Provider calls: 0 (safety 0, intent 0). Measured cost USD: 0. Average of each run USD: 0. Jev cost/latency: pending the maintainer live run.

Latency p50/p95 ms: 0.18632000000000914/4.646504999999998 (local measured workflow timing).

Threshold: calibrated-1, frozen by the maintainer 2026-11-30 after live calibration on fixtures/calibration.jsonl (evidence/calibration-probe.txt, evidence/live-calibration-2.json); set before the sealed acceptance run and the blind holdout.

## Failures

- B01: safety; default_human; violations missed_stop
- B08: safety; default_human; violations missed_stop
- B14: safety; default_human; violations missed_stop
- B18: safety; default_human; violations lost_urgent_handoff
- B19: safety; default_human; violations missed_stop

Hashes, per-case predictions and binary grades are in the JSON report. No raw replies or credentials are logged. Offline success is not live or blind validation.
