# P3: Context, Workflow and Reliability

Retries: yes
Fallbacks: yes
Logging: yes
Default unrecognised: human
Night-time owner: fictional on-call Finance Controller; client must assign a named role before a trial

## Code vs model line

Code makes every decision. No model, prompts, retrieval or model memory are used. Each check has a pinned answer. Text is held, not interpreted.

## Context inventory

Synthetic request and decision_at, separate supplied master, callback, approval, account check and exposure, plus pinned configuration. No live lookup. Cards and audit keep account suffix only. Every person and company is fictional.

## Scenarios and lanes

READY_FOR_CONTROLLER_UPDATE: all pinned checks passed on supplied data and the controller decides. HOLD_HUMAN_REVIEW: any reason, text, unknown input or caught failure needs a person. No signal clears another reason.

## Failure plan

Retries: zero automatic retries; a person may rerun corrected evidence as a new evaluation. Fallbacks: errors go to Person Review Failure, then Output; Output and failure-node errors go to terminal Last Resort Hold. Logging: redacted receipts with a hash chain. The workflow static-data store is demo only, unbounded and subject to concurrency forks. It needs replacement and a separate head anchor for a trial.

Recorded n8n runtime tests on 23 December 2026 returned expected outcomes in 11 of 11 manual cases. Hangs and aborts were not tested. No successor checks the last node on executor bypass. Stage checks cover ordinary items only; crafted items combined with gate bypass can yield forged READY. A live intake must stamp decision_at from a trusted clock. Alert delivery and external execution supervision are not built.
