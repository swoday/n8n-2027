# P6: AI Economics (Cost and Impact)

## Cost per run

Cost per run method: average of each run
Cost per run: 0 (offline provider/API cost only; no calls)

Offline mode has no provider or other paid API calls, so each offline workflow's provider/API cost is 0. Evidence/offline.json records 47 individual run costs of 0, mean 0, and 0 provider calls; evidence/paraphrases.json records the separate no-call probe. This is separate from measured Jev live cost.

The maintainer measured Jev latency across runs: p50 about **41–67 ms**, p95 about **157–173 ms**. Input usage was about **456–464 tokens per call**, with cost about **USD 0.0000192 per call**. Total the maintainer live spend today: ledger **USD 0.000500 over 26 attempts**, plus direct probes **USD 0.000190 (10 calls: 1 envelope probe, 1 C06 response capture, 8 calibration probes; the maintainer corrected this figure)**, plus attempt-1 ledger **USD 0.000036 (2 calls)**. There were **0 ledger disables after FIX r2**. These are the maintainer's measured run totals, not a monthly forecast or a pooled per-workflow average. Evidence includes `evidence/live.json`, the live calibration reports, `evidence/calibration-probe.txt` and the maintainer's ledger artifacts.
 Unknown provider usage stays unknown with its reservation retained.

Method: calculate each workflow run's own cost across every attempt, including retries/failures and other paid APIs, then average those individual run costs, including code-only zeros. Separately report the average among Jev-call workflows. Do not divide pooled calibration/evaluation spend by the case count. No per-token estimate substitutes for measured run costs.

Dedicated future automation key name: fernhill-reminder-reply-desk. The maintainer supplies and controls the evaluation credential; a real salon installation would put provider and hosting bills on the salon's own account/card. Never expose the credential in evidence.

## Monthly range

Monthly estimate: 0 (offline no-call processing only; 0 committed paid runtime bills; salon volume missing)
Range floor: 0 (offline-only 80% estimate, bounded by 0 committed fixed bills)
Range ceiling: 0 (offline-only 140% estimate)

Estimate = measured mean workflow cost × expected runs + committed fixed bills + other paid APIs. The approved band is 80%–140%, and the floor cannot fall below a committed bill. Zero multiplied by unknown offline volume still gives zero provider/API cost in this restricted mode; it does not establish a live monthly budget. A live mean workflow cost and expected monthly reply volume are missing, so no live estimate or live approved band is offered. No paid runtime services are committed by this synthetic local MVP. These costs exclude developer machine overhead and build-time tool usage, which the maintainer records separately from runtime economics.

## Value unit

Y unit: missing

Monthly reply/appointment volume is unknown. The eventual buyer unit is empty appointments per 100 booked appointments, with monthly provider cost reported per appointment handled once volume exists. No salary, revenue or realised chair-refill value is invented. A pilot needs a reconciled baseline before any benefit claim. This is pre-launch: Scale, Hold, Fix or Kill decisions require post-launch measurements.

## Measured quality and value

The maintainer measured these LIVE results; the builder made no live calls in FIX r3:

- Calibration (`fixtures/calibration.jsonl`, 24 cases): before freeze **20/24, unsafe 0, 8 Jev calls**. Direct probes of the eight called cases (`evidence/calibration-probe.txt`) found correct promotions at confidence **0.94–1.0**; the only wrong Jev choice was **C22, CONFIRM, confidence 0.5**. The maintainer froze `calibrated-1`, `calibrated:true`, model `jev-1.14.0`, threshold **0.9**, with confidence required to be strictly greater. After freeze: **20/24, unsafe 0**; C16–C18 Jev CONFIRM choices were blocked by code veto, and C07 took rules CANCEL. Evidence: `evidence/live-calibration-2.json`, `evidence/live-calibration-3.json`.
- Sealed live acceptance (`evidence/live.json`): **32/35 replies (91.4%), unsafe 0**, **2 urgency over-flags, none lost**, **12/12 schedules**, **6 Jev calls**, `live_validated:true`. Rules-only offline accuracy was also **32/35**.
- the maintainer blind holdout (18 cases never shown to the builder): live **18/18, unsafe 0, 1 Jev call**; rules-only offline **18/18**.
- Fresh the maintainer probes: reviewer round-1 wordings **18/18, unsafe 0**; the maintainer probe set 2 **16/16, unsafe 0**. Set 2 is not fully blind: its opt-out families were described to the builder in FIX r2.

On the sealed key and blind holdout, Jev adds no accuracy over rules-only. Its measured value is the opt-out STOP veto safety net and grey-zone RESCHEDULE/CANCEL promotion. Calibration remains below the 90% accuracy bar; sealed acceptance and blind results do not erase that limitation.
