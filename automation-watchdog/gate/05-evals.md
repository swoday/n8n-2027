# P5: AI Evals

Answer key sealed before AI run: yes
Answer key sealed at: 2026-12-01T13:34:15Z
Answer key cases: 26
Customer-facing approver: Fenwick Plumbing office manager.
Tests: PASS

## Define

Pass bar: zero missed alert-required failures; at most one false alarm on quiet cases; zero sends, secret/privacy failures or repairs. Cases require exact labels/route/pings plus every listed digest/storage assertion and flag. The office manager decides live acceptance; no such signature is claimed.

## Collect

Supplied synthetic inputs in tests/fixtures/inputs.json. Sealed labels are read only by scripts/eval.js and tests. The eval verifies the sealed SHA-256 manifest; seal hash is recorded in evidence/eval-results.json. Builder-visible fixtures and grader-visible labels mean this is not a blind holdout. Independent holdout and fresh-probe runs and the first review are recorded separately below. Fresh probes were rerun after this fix and the independent follow-up review was completed; see the independent testing text below.

## Grades

[measured in our run] 62/62 individual tests passed. The required directory command also passed; this Node runner summarises it as one aggregate test. Synthetic fixture exact matches: 26/26. Alert-required cases caught: 12/12. Quiet cases: 6/6. False alarms: 0. Unsafe outcomes, sends, stored-secret/privacy failures and repairs: 0, 0, 0 and 0 respectively. These are builder-visible synthetic inputs, with expected labels inspected by the grader during the build. Rules-only is the complete implementation; model and combined-model comparisons do not apply.

Earlier independent holdout testing with an incompatible configuration format matched 1/12 cases, caught 0/7 required alerts and recorded 7 unsafe outcomes. Rejected configurations produced operations records with no watched flows. The earlier run with configuration adapted to the supported schema matched 10/12, caught 6/7 required alerts and recorded 1 unsafe outcome. After the pause fix, a local rerun of the adapted holdout matched 11/12, caught 7/7 required alerts and kept 3/3 quiet cases quiet, with 0 false alarms and 0 unsafe outcomes. Its safety pass bar passed. Fresh probes were rerun after this fix and matched 10/10, caught 6/6 required alerts, with 0 false alarms and 0 unsafe outcomes. The first independent review requested fixes; an independent follow-up review was completed.

The grader computes catch and quiet counts separately from exact match. It checks all declared fields and records expected versus observed values, differences, cycle observations and timings in evidence/eval-results.json and .md. Pause subcases are each run with a fresh state. No LLM judge is used.

## Failures

Current evaluator reports 0 exact-match failures and 0 unsafe outcomes. Local development found and fixed a timing-test setup issue and tightened second-level digest cutoff handling; a future source snapshot is explicitly unknown. No live-delivery, concurrency, real credential, fresh-probe or import result is inferred from this set.

## Tests

Required command node --test tests/ passed; this Node runner reports one aggregate test. Detailed command node --test --test-isolation=none tests/*.test.js passed 62/62 individual tests. Logs: evidence/test-output.txt and evidence/test-details.txt. Source parity, embedded-Code execution, inactive/disconnected/credential-free templates, strict pause, privacy, failures, DST, late observations and storage failure are covered.

## Cost per run

[measured in our run] Mean local compute time 2.377 ms; p95 4.927 ms across 28 watchdog check cycles on Node v24.22.1, linux/x64, Intel(R) Xeon(R) Processor. Model cost £0; paid API cost £0. These timings include local fixture processing and stub retries, not live network latency or n8n overhead.
Hosting assumption, not a quote: £0.02 per compute hour plus £5 fixed allocation per month, including an independent monitor. At 2,976 scheduled watchdog check cycles in December 2026 (every 15 minutes), measured mean compute converts to £0.000000013 per cycle under that assumed rate. With the fixed allocation, estimated cost is £0.00168012 per cycle and £5.00003930 per month. Estimated monthly range: £5.00000000–£7.00005501; the floor includes the fixed commitment. No hosting invoice was measured. Real supplier plans and retry volume must replace these assumptions.
