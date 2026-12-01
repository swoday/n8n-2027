# P3: Context, Workflow and Reliability
Retries: yes
Fallbacks: yes
Logging: yes
Default unrecognised: human
Night-time owner: Merebrook on-call practice owner for urgent bills; the workflow maintainer for workflow failures

## Code vs model line
Code: identity, pause, extraction, bank regex, HMAC, duplicate, arithmetic, VAT/amount thresholds, token floors, schema, redaction and status. These have a right answer or an expensive miss. Model: document class and payment-change wording, evidence only. The classifier cannot change fields or clear flags. Local stubs are not live model proof.

## Context inventory
Model request preloads fixed questions/criteria; per-bill state is bounded redacted subject, body and full PDF text. No history, memory, retrieval, tools or images. Supplier store is authority for aliases/bank hashes/usual amount; received queue/history for duplicates; PDF text for extraction; server config for pause/client. Choice distributions and confidence validate both benign answers at 0.95. Jev model pinned to jev-1.14.0; no reasoning transcript.

## Scenarios and lanes
Known bill: code checks then required judge, presently human hold. Closed-check hit: code held record. Photo/non-English/unknown input: always human. Provider unavailable, budget missing, low confidence: safe state held. Supplier lookup failure: held. Write failure: safe HTTP 503 persisted:false and human reconciliation. Pause before or during classification: held. In-memory concurrent intakes: serial transaction; n8n concurrency remains a live-readiness blocker.

## Failure plan
Retries are explicitly controlled: no automatic paid retries or HTTP retries. Reconcile failed writes before any manual replay; repeats remain scoped duplicates. Logs are allowlisted trace fields only. No source-bearing execution persistence; host logs/backups require verification. Code errors route to fixed error records. If recovery code itself cannot execute, host monitoring must catch the failed execution. At 2am the named owner triages; no message is sent by this build. No n8n execution was run.
