# P3: Context, Workflow and Reliability

Retries: yes
Fallbacks: yes
Logging: yes
Default unrecognised: human
Night-time owner: the made-up firm's on-call owner for urgent jobs; the workflow maintainer for workflow failures

## Code vs model line

Code normalizes bounded input, rejects attachments, redacts Luhn-valid card numbers and credential/PIN patterns, and blocks secrets before provider access. In routing, money/refund/price and injection code vetoes take precedence over the model decision. Those non-secret messages still call Jev, allowing the same response to be replayed for measurement. Jev decides FAQ intent and ambiguity using confidence >=0.90 and top-choice margin >=0.15, and seven risk Nouls with maximum accepted probability 0.10. Complaint, abuse, attendance commitment and out-of-scope code families provide a fallback veto after Jev risk scores; topic regexes do not choose shipped FAQ intent.

Rules-only uses all general veto families and topic regexes. Jev-only disables code vetoes for measurement but still redacts/blocks secrets. Code alone verifies unique booking ref AND postcode, composes exact FAQ text, grades it and writes the human review queue. A person sends outside the workflow; no send-capable nodes exist.

## Context inventory

| Context | Source and bounds |
|---|---|
| Instructions | `config/questions.json`, untrusted-email boundary, intent criteria from FAQ only |
| Situational state | `id`, `subject`, `body`; subject + body <=4000 chars; sender stripped; secrets blocked |
| Retrieved | Versioned `data/faq.json` index: 12 IDs, intents, two examples each; no booking rows or answer key |
| History and memory | None |
| Tools | None exposed to Jev; booking lookup is local code |
| Output | Typed intent choice, confidence/probabilities, seven risk Nouls and usage parsed in code |

## Scenarios and lanes

| Scenario | Lane |
|---|---|
| Single supported FAQ with sufficient confidence/margin and low risk | Exact cited draft queued for human review |
| Booking-status intent | F12 draft only on unique ref + matching postcode; otherwise `cannot_verify` / human |
| Money, injection, abuse, complaint, new attendance commitment, out-of-scope | Human, no draft |
| Secret-bearing input | Redacted and blocked before Jev; human record |
| Ambiguous, incoherent or unknown intent | Human, no guessed FAQ |
| Kill flag missing/false/unreadable, invalid response or missing usage | Human; no draft |

## Failure plan

- **n8n retries/timeouts:** `Jev Classify` retries any node error with `retryOnFail: true`, `maxTries: 3`, `waitBetweenTries: 1000`, timeout 15000 ms per attempt. After exhaustion `continueRegularOutput` feeds the error to validation and human routing. This is not limited to 429/503, and not a 15-second total execution deadline.
- **Budget scope:** n8n reserves once in `Prepare Jev Request`; no running retry ledger exists there and final-response usage excludes failed attempts. The CLI harness separately reserves per attempt, retries 429/503/529 up to twice with bounded waits, and uses USD 0.01 per-call / USD 0.25 cumulative eval caps. Missing usage stops further calls on that harness ledger. Measured run-2 costs are not a guarantee about future billing.
- **Kill switch:** `Load Kill Switch` evaluates the environment in a Set node before Code; only a boolean true enables drafting. Missing/unreadable values continue to a human queue record (or invalid-input record if input was lost). n8n carries the initial flag to composition; it does not re-read settings there. Environment edits require restart; deactivate the workflow to stop new executions and check existing runs. The harness separately re-reads `getSettings` before commit. Offline generated-node and harness tests cover these paths; live n8n execution is untested.
- **Fallbacks:** provider errors, invalid schema, low confidence/margin or missing usage produce no draft. No paid LLM fallback exists. A queue-write failure returns `queue_persisted: false` / `human_escalation_not_saved`.
- **Logging:** the harness emits sanitized `auditRecord` metadata with usage, attempt count and source hashes. n8n returns queue/result fields, not the harness's full audit schema. Execution payload saving is disabled. `evidence/eval-runs.jsonl` contains call metadata, not customer text or keys.
- **2am:** the named on-call owner handles urgent jobs; the workflow maintainer handles workflow failures. Deactivate on repeated failures, use manual inbox replies, inspect pending executions/queue, and pass offline tests plus an authenticated synthetic health check before recovery.
