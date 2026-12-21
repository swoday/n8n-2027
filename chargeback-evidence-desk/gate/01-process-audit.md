# P1: Process Audit and AI Fit

Made-up business: yes
Failure modes: 4

## Reframe

Pain: at the fictional homeware store Harbour & Loom Homeware Ltd, the operations lead, Jess, gathers chargeback evidence from the order, the carrier and the support inbox before a response deadline. A dispute can look ready while proof is missing or unbound, the charge was refunded, the deadline has passed, or the customer text reports a defect. Constraint: only synthetic disputes, registers and evidence are available. Opportunity: prepare a review card and a draft packet that holds problem disputes and sends anything unclear to a person. Staff time savings are unknown.

## Confirmed map

Trigger: a synthetic dispute is loaded. Validate the input and channel, check the deadline clock, refund status, amount threshold and proof binding in code, apply a whole-word risk floor on customer text, ask the typed judge to read customer text when enabled, combine the results into one status, prepare one review card and a draft packet, append the mock audit record. Failure modes: missing, unbound or mismatched proof; refund, low amount or passed deadline; customer text risk or judge failure, timeout, malformed or low-confidence answer; paused switch, unknown channel or storage fault. Each routes to DEADLINE_MISSED, HUMAN_REVIEW_HOLD or ACCEPT_RECOMMENDED, never to READY unless every check clears.

## Opportunities

| Opportunity | Explainable and reachable | Works means | One right answer / cost of miss | Impact x feasibility |
|---|---|---|---|---|
| Deadline, refund, amount and proof checks | Structured synthetic fields | Holds match the sealed labels | Code; a miss fights a refunded, expired or unproven dispute | Planning assessment: impact 5 x feasibility 5 = 25 |
| Customer text risk | Typed judge on support text, hold only | Defect, damage or refund wording goes to a person | Judgement stays uncertain; a miss releases a risky dispute | Planning assessment: impact 4 x feasibility 3 = 12 |
| Submitting the dispute response | Not in scope | Not built | A miss submits evidence without a person | Leave It |

## Sort

Do Now: check synthetic dispute evidence, route uncertain input to a person, test the holds.
Do Later: live processor, carrier and inbox connections, blocked on permissions and labelled history.
Leave It: submitting a response, accepting a dispute, contacting customers, giving legal advice.

## Human line

Jess reads the original evidence, decides whether to fight or accept, and submits the response. The workflow never submits, accepts or contacts anyone. The process is a synthetic model, not an observed client workflow.
