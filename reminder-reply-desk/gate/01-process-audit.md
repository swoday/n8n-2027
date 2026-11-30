# P1: Process Audit and AI Fit

Made-up business: yes
Failure modes: 5

## Reframe

Fernhill Hair Studio is a fictional, non-clinical salon. Its front desk wants fewer empty appointments, rather than another reminder sender. The pain is unattended replies and lost opportunities to offer a released slot. Constraints are opt-outs, possible service harm, ambiguous replies, quiet hours and staff approval. The opportunity is deterministic reminder timing plus a safe reply queue.

Assumed pilot target, not an observed result: by 31 January 2027 reduce empty appointments from 10 to 8 per 100 booked appointments, measured against a manually reconciled booking ledger. The offline MVP can prove routing and timing; it cannot prove fewer empty chairs.

Demand links reproduced from local products-2027.md entry 1, not independently verified here: [Notion research keeper]( [UK automation job](https://www.upwork.com/jobs/~022123839072672945806), [Singapore booking-system job](https://www.upwork.com/jobs/~022126233439416387702), [reminder discussion](https://www.reddit.com/r/CRM/comments/1y7l2my/), [reminder-workflow account](https://x.com/SocialVik/status/2112932169341624383). Jobs and social accounts are demand signals, not proof of this salon's results. No buyer interview or live salon observation occurred.

## Confirmed map

This is a simulated manual walkthrough of SPEC.md, not field observation. A person first works the synthetic sequence: record a booking; check consent; calculate reminders; read a reply; identify opt-out/harm/intent; hold or flag the booking; prepare a fixed draft; review it. Code reproduces those specified steps.

True trigger A: booking creation or change -> booked/opt-out validation -> London elapsed-time T24/T2 -> quiet-hour shift -> creation cutoff -> local reminder plan -> front-desk review. True trigger B: inbound reply -> pause -> STOP and harm rules -> clear intent or optional classifier -> code veto -> local state proposal and priority queue -> staff approval of customer-facing drafts. No transport or external database adapter exists in scope.

Five failure modes: (1) opt-out missed and reminders continue; (2) mixed intent wrongly confirms a chair; (3) possible harm misses urgent human review; (4) DST/quiet-hour/cutoff error schedules a disruptive message; (5) stale availability produces an unsuitable offer. Provider failure and uncertainty must enter the human lane.

## Opportunities

IF = Impact (1–5) × Feasibility (1–5). Scores are planning judgments, not measured business value.

| Opportunity | Explainable and reachable | Works / ground truth | One right answer and cost of a miss | Impact × Feasibility |
|---|---|---|---|---|
| Reminder timing | Finite schedule rules and supplied synthetic appointments | Exact ordered send times under SPEC.md | Yes: code owns it; a miss disrupts or loses contact | 4 × 5 = 20 |
| STOP, harm and clear reply routing | A bounded reply and explicit conservative rules | Binary safety and accepted-route grades | STOP and timing are objective; unclear/harm stays human; miss risks consent, trust or client safety | 5 × 4 = 20 |
| Fixed-template approval drafts | Supplied open-slot/waitlist snapshot | At most two real input slots; first eligible waitlist item; approval required | Selection constraints have one right answer; wrong offer loses trust | 3 × 5 = 15 |
| Classify recoverable grey-zone replies | One typed Jev Choice after code | Frozen independently calibrated thresholds; zero unsafe misses | Judgment is recoverable only behind vetoes and staff gates; no ground truth means HUMAN | 3 × 3 = 9 |
| Live sends and booking integration | Provider/calendar adapters are absent | Real provider and human-gated integration tests required | Wrong destination or booking change has high cost | 4 × 2 = 8 |
| Autonomous clinical advice or final booking changes | Outside a non-clinical desk's authority | No valid ground truth or authority here | High stakes; leave with qualified people | 1 × 1 = 1 |

## Sort

Do Now: deterministic reminders, conservative routing, local staff queue and fixed drafts. Do Now with release evidence required: optional grey-zone classifier, disabled when calibration/provider evidence is missing. Do Later: live messaging and booking adapters; blockers are provider choice, consent/legal review, hosting/processor verification, staff workflow observation and explicit approval boundaries. Leave It: diagnosis, legal decisions and autonomous final changes or sends.

## Human line

The made-up salon's front-desk manager resolves unknown/mixed/third-party cases and approves every customer-facing item. The made-up salon's owner handles urgent client messages. Clinical judgment, legal judgment, real booking changes and live sending remain outside this MVP: the cost of a wrong call exceeds the authority and evidence available.
