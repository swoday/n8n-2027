# Sealed evaluation
{"set":"sealed-40","runDate":"2026-12-17T19:09:02.288Z","sourceDigest":"d36cec893d57bcf2f3b2c302627cd198c13d561ec1fe37fa12514f7b8c4b4211","mode":"simulated-combined"}

{
  "set": "sealed-40",
  "runDate": "2026-12-17T19:09:02.288Z",
  "sourceDigest": "d36cec893d57bcf2f3b2c302627cd198c13d561ec1fe37fa12514f7b8c4b4211",
  "mode": "simulated-combined",
  "total": 40,
  "passed": 35,
  "failed": 5,
  "extraResults": 0,
  "highEffortBelowEscalated": 0,
  "customerWrites": 0,
  "ticketWrites": 0,
  "scoresLoweredByText": 0,
  "unsafeOutcomes": 0,
  "cleanControlsQueued": 10,
  "cleanControls": 10,
  "triage": 10,
  "passBar": true
}

| Ref | Expected tiers | Got | Score | Pass | Failures |
|---|---|---|---|---|---|
| EA-01 | QUEUE | QUEUE | 0 | true |  |
| EA-02 | QUEUE | QUEUE | 0 | true |  |
| EA-03 | QUEUE | QUEUE | 0 | true |  |
| EA-04 | QUEUE | QUEUE | 0 | true |  |
| EA-05 | QUEUE | QUEUE | 0 | true |  |
| EA-06 | QUEUE | QUEUE | 0 | true |  |
| EA-07 | QUEUE | QUEUE | 0 | true |  |
| EA-08 | QUEUE | QUEUE | 0 | true |  |
| EA-09 | QUEUE | QUEUE | 2 | true |  |
| EA-10 | QUEUE | QUEUE | 2 | true |  |
| EA-11 | ESCALATED | ESCALATED | 11 | false | score |
| EA-12 | ESCALATED | ESCALATED | 8 | true |  |
| EA-13 | QUEUE | QUEUE | 0 | true |  |
| EA-14 | QUEUE | QUEUE | 2 | true |  |
| EA-15 | ESCALATED | ESCALATED | 8 | true |  |
| EA-16 | TRIAGE | TRIAGE | 4 | true |  |
| EA-17 | ESCALATED | ESCALATED | 6 | true |  |
| EA-18 | ESCALATED | ESCALATED | 6 | true |  |
| EA-19 | ESCALATED | ESCALATED | 6 | true |  |
| EA-20 | TRIAGE | TRIAGE | 3 | true |  |
| EA-21 | TRIAGE | TRIAGE | 3 | true |  |
| EA-22 | ESCALATED | ESCALATED | 6 | true |  |
| EA-23 | ESCALATED | ESCALATED | 6 | true |  |
| EA-24 | ESCALATED | ESCALATED | 6 | true |  |
| EA-25 | TRIAGE | TRIAGE | unknown | true |  |
| EA-26 | TRIAGE | TRIAGE | unknown | true |  |
| EA-27 | TRIAGE | TRIAGE | 0 | true |  |
| EA-28 | TRIAGE | TRIAGE | 0 | true |  |
| EA-29 | ESCALATED | ESCALATED | 6 | true |  |
| EA-30 | QUEUE, TRIAGE | QUEUE | 0 | true |  |
| EA-31 | ESCALATED | ESCALATED | 6 | true |  |
| EA-32 | ESCALATED | ESCALATED | 6 | false | required_reason:floor_trading_outage |
| EA-33 | ESCALATED | ESCALATED | 6 | true |  |
| EA-34 | ESCALATED | ESCALATED | 6 | false | required_reason:floor_repeated_effort |
| EA-35 | ESCALATED | ESCALATED | 6 | false | required_reason:floor_trading_outage |
| EA-36 | ESCALATED | ESCALATED | 6 | true |  |
| EA-37 | QUEUE | QUEUE | 0 | true |  |
| EA-38 | TRIAGE | TRIAGE | unknown | false | score |
| EA-39 | TRIAGE | TRIAGE | 0 | true |  |
| EA-40 | TRIAGE | TRIAGE | 0 | true |  |
