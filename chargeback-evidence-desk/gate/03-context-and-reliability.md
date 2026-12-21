# P3: Context, Workflow and Reliability

Retries: yes
Fallbacks: yes
Logging: yes
Default unrecognised: human
Night-time owner: fictional operations lead for review cards; workflow maintainer for processing failures

## Code vs model line

Code: input and channel validation, deadline clock, refund status, amount threshold, proof presence and binding, whole-word risk floor, judge-output validation, status precedence, packet preparation and audit. Jev reads customer text and can only add a hold; it cannot clear a failed code check. Judge failure, timeout, malformed output or low confidence routes to HUMAN_REVIEW_HOLD.

## Context inventory

Synthetic dispute with customer text, synthetic order and evidence register, versioned config, checklists and channel list. No model memory, no model tools, no web retrieval.

## Scenarios and lanes

READY for a dispute where every check clears, as a draft for a person to review; ACCEPT_RECOMMENDED for a refunded or uneconomic dispute; HUMAN_REVIEW_HOLD for proof, text or judge uncertainty; DEADLINE_MISSED when the response window has passed. Unknown input goes to a person.

## Failure plan

Retries: no automatic judge retry (8,000 ms configured timeout, then HUMAN_REVIEW_HOLD). Fallbacks: HUMAN_REVIEW_HOLD on any uncertainty; mocked HTTP 500, malformed reply and uncertain mid-band rows are labelled simulated and did not reach READY. Logging: append-only audit with reasons, judge provenance and source digest. Kill switch: intake, judge or packet persistence off, or sending on, holds every case.
