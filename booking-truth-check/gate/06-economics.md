# P6: AI Economics (Cost and Impact)

Cost per run method: average of each run
Cost per run: 0 USD
Monthly estimate: 0 USD (marginal runtime AI/API cost; local CLI committed fixed bill 0 USD; live volume unknown)
Range floor: 0 USD
Range ceiling: 0 USD
Y unit: audited booking claim (live monthly volume unknown)

## Cost per run
- **Dedicated automation key:** None required at runtime in `btc-1` (no runtime LLM or paid API call). In a live install, the salon's read-only booking-platform API credential is dedicated and named for this audit workflow and sits on **Fernhill Hair Studio**'s account.
- **Measured runtime cost per run (`[measured in our run]`):** Averaged over each evaluation run's own runtime API spend (`0 USD` per run across all `36` dev runs, `40` sealed-key runs, and `30` blind-probe runs), `Cost per run = 0 USD`.
- **Separation of development spend:** Build-time LLM token usage (plan, sealed key `USD 1.74` plan quota list basis, build part 1, blind probe, docs, review) is reported separately in [DESIGN.md](DESIGN.md) and is never divided by eval case count.

## Monthly range
- **Local showcase CLI:** `0 USD` per run × expected runs + `0 USD` committed fixed hosting bill = `0 USD` monthly estimate.
- **Approved `80%`-`140%` range:** Floor `0 USD` (`80%` of `0 USD`), ceiling `0 USD` (`140%` of `0 USD`).
- **Outside marginal AI cost (unmeasured here):** A live install on salon infrastructure incurs server/workflow hosting (e.g., n8n/Node runtime), any booking-platform API tier fees, and receptionist time spent reviewing `ALERT`s. In production, those hosting/API bills sit on the client's card (Fernhill Hair Studio).

## Value unit
- **Buyer unit (`Y`):** `audited booking claim` (Fernhill's live monthly claim volume is unknown and not invented).
- **P6 call: Hold.** This is a pre-launch showcase MVP with two read-only review rounds done (code fixes re-checked; doc corrections only) and synthetic evaluation only; there is no live operational data, no budget-backed buyer (`0` `[public source]` demand posts with budget), and no Sharpr prices until an offer file exists. Commercial Scale / Hold / Fix / Kill decisions belong after live operational measurement.
