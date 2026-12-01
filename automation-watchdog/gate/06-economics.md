# P6: AI Economics (Cost and Impact)

Cost per run method: average of each run
Cost per run: £0.00168012 estimated hosting-inclusive per watchdog check cycle; measured compute 2.377 ms, model £0 and paid API £0.
Monthly estimate: £5.00003930 at 2976 scheduled cycles.
Range floor: £5.00000000 including fixed £5 assumption.
Range ceiling: £7.00005501.
Y unit: watchdog check cycles

## Cost per run

Each actual local cycle carries its own durationMs, modelCostGbp and apiCostGbp in evidence/runtime.json. The arithmetic mean averages those individual durations and costs, not a mixed case total. Some cases contain multiple cycles, skipped checks contain none, and pause subcase tests are additional functional checks outside the headline timing sample. Model and API capability is absent; both cost columns are £0.

[measured in our run] Mean local compute time 2.377 ms; p95 4.927 ms across 28 watchdog check cycles on Node v24.22.1, linux/x64, Intel(R) Xeon(R) Processor. Model cost £0; paid API cost £0. These timings include local fixture processing and stub retries, not live network latency or n8n overhead.

Convert mean ms to hours and multiply by the assumed £0.02 compute-hour rate; add £5 / 2976 fixed allocation per cycle. This is compute-based hosting estimation, not measured billing.

## Monthly range

Hosting assumption, not a quote: £0.02 per compute hour plus £5 fixed allocation per month, including an independent monitor. At 2,976 scheduled watchdog check cycles in December 2026 (every 15 minutes), measured mean compute converts to £0.000000013 per cycle under that assumed rate. With the fixed allocation, estimated cost is £0.00168012 per cycle and £5.00003930 per month. Estimated monthly range: £5.00000000–£7.00005501; the floor includes the fixed commitment. No hosting invoice was measured. Real supplier plans and retry volume must replace these assumptions.

The local fixture results do not price live n8n execution quotas, storage growth, actual alert-provider bills or investigation labour. Replace assumptions with selected plans before client acceptance. Retention and retries can change live cost.

## Value unit

Y is watchdog check cycles, not model calls or inferred revenue. 28 cycle timing rows were measured in the eval run. Live adoption, time saved and business value remain unproven. This module is included free in its parent build; no separate module price.
