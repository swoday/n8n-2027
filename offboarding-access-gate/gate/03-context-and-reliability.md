# P3: Context, Workflow and Reliability

Retries: yes
Fallbacks: yes
Logging: yes
Default unrecognised: human
Night-time owner: fictional IT/Ops on-call role for failures; Dan for review cards

## Code vs model line

Code: every decision, including the hold on any written note. The judge, Jev, suggests labels for the reader and can never clear a ticket.

## Context inventory

One synthetic ticket with its register, exports and read-backs, plus versioned rules and channel files. The judge sees note text and field paths only. No model memory, tools or web retrieval.

## Scenarios and lanes

READY_CLOSE_TICKET: every listed item was read back as cleared; Dan decides. HOLD_ACTIVE_TOKEN_OR_ADMIN: a credential or admin role is not cleared. HOLD_REASSIGN_AGENT: an automation needs a valid owner. HOLD_PERSON_REVIEW: a note, legal hold, bad evidence or failure. Unknown input goes to a person.

## Failure plan

Retries: the retry policy is zero automatic judge retries, with a 5,000 ms timeout and then a hold; a person may start a fresh review. Fallbacks: a hold on any judge error, timeout, malformed reply or low confidence. Logging: hash-chained local audit records with reasons, judge state and source digest. Alert delivery is not built. This plan was measured in Node.js only: the n8n copy failed without marking a hold.
