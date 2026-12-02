# P3: Context, Workflow and Reliability

Retries: yes
Fallbacks: yes
Logging: yes
Default unrecognised: human
Night-time owner: the made-up firm's on-call owner for urgent jobs; the workflow maintainer for workflow failures

## Code vs model line

Code validates facts, identity, inbound halt, floor suppression, timing, drafting, guards and final veto. Optional Jev classifies additional withdrawal meaning and can only add suppression. Closed decisions and costly errors stay in code. See DESIGN.md for the per-decision table and wrong-call cost.

## Context inventory

Policy/templates/lexicon are preloaded. Validated quote export owns amount/status; current calendar owns future free options; persisted safety owns holds. Jev gets only bounded current subject/body with address/phone/reference patterns redacted, one fixed question, no history or tools. Arbitrary names in prose are not guaranteed redacted. Exact typed response is validated. Runtime and holdout runner do not load labels.

## Scenarios and lanes

Silence: permitted due template. Explicit trusted price/VAT/booking question: guarded reply. Any inbound: halt before judging. Withdrawal/non-English uncertainty: suppress plus person. Unknown sender, multiple inbound, ambiguity, injection, price change, model failure: person. Existing halt/suppression: safe state. All customer sends remain human.

## Failure plan

Retries: controlled operator retry only, never automatic HTTP retries; fresh allowance/reservation for each retry. Model/provider/schema/budget failures hold instead of silently releasing rules-only output. Storage errors prepare nothing and return a generic human error result; durable error-record persistence cannot be guaranteed when storage fails. Configure an external execution-failure alert before hosting. Logging is action/reason-only audit plus separate restricted operational queue and usage records. Payload retention is disabled in the export.

Exact pause and final recheck are tested. External table runs must be serialised; the memory adapter's shared-object lock is not a distributed transaction. All channel notes must arrive before preparation. The inactive export imported into hosted n8n without error; no hosted execution was run.
