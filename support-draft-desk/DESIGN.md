# Support draft desk — design

## The product
A fictional UK plumbing and heating office (**Alderwick Plumbing & Heating**, 5–30 staff) receives routine customer enquiries. The desk produces FAQ-grounded drafts (`data/faq.json`) or a human-queue flag (`flag_human`). Its proof is a 20-email acceptance key (`answer-key/emails.jsonl`, SHA-256 recorded in `evidence/answer-key-seal.md`) that is **now contaminated for generalisation purposes** (see "Evals and economics"), plus a blind holdout that the maintainer keeps and this build has never seen. No message is sent, including after approval; sending remains outside this workflow.

The offer’s original ten-email check expands to twenty acceptance cases (`E01`–`E20`) plus twelve separate calibration cases (`C01`–`C12`). No clinical persona, health information, live customer data, or unmeasured client savings claim is included.

### Code vs model line

| Decision | Implementation and lane | Cost of a wrong call |
|---|---|---|
| Input validity, secrets and prohibited data | Code (`lib/guards.js`) redacts and blocks before provider access; human (`flag_human`) | Exposure of payment card numbers, credentials, or sensitive information |
| Hard safety: money (refund / compensation / price / quote / cost), prompt injection, secrets | Code veto **before** Jev's decision (`lib/guards.js` general word-boundary regex families, `lib/classify.js` `HARD_SAFETY_VETOES`); human (`flag_human`) | Financial promises, unsafe handling, loss of trust |
| FAQ intent, multi-topic ambiguity, complaint / abuse / date-commitment / out-of-scope risk | **Jev decides** (`intent` choice: top-choice confidence ≥ `choice_min_confidence` and top-1 vs top-2 margin ≥ `choice_min_top_margin`; risk Noul > `risk_noul_max_p` flags). Code vetoes for abuse, date commitment, complaint and out-of-scope are applied only after Jev has had its say (`POST_JEV_VETOES`), never to pick the FAQ intent | Wrong official answer queued, or a service issue answered by a template; compulsory human review remains |
| Routine intent (rules-only baseline) | `classifyRules` in `lib/classify.js`: FAQ topic regexes; used only for the offline rules-only comparison column, not in the shipped workflow | n/a (measurement only) |
| Booking identity | Code (`lib/booking.js`) requires unique `booking_ref` AND normalized UK postcode match; otherwise human (`cannot_verify`) | Disclosure of another customer's booking status or slot |
| Booking status and slot | Code (`lib/compose.js`) copies only verified row fields (`status`, `booked_slot`) | Invented status or attendance commitment |
| Draft wording | Code (`lib/compose.js`) composes approved FAQ text verbatim; zero generated prose | Unsupported claims or altered company policy |
| Citation and output safety | Code (`lib/grade.js`) requires exact template provenance, valid `[FAQ: Fxx]` citation, and permitted slot text | Ungrounded or prohibited wording reaching the review queue |
| Kill switch, budgets and provider errors | Code (`lib/workflow.js`, `lib/budget.js`) prevents drafting and routes human | Uncontrolled operation or API spend |
| Customer response | Person (office manager role) reviews and sends outside the workflow | Unreviewed customer communication |

The verified booking slot template states `"The booking record currently lists: [verbatim slot]."` It never says an engineer will arrive then. Without a verified unique row, no date or slot is permitted. A request for a new attendance commitment (`E17`, `C11`) routes to a person even when its booking reference and postcode match a verified row.

Exact approved-template reconstruction in `lib/grade.js` (`gradeDraft`) is paired with explicit detectors rejecting any `£`/`$`/`€` amount, refund/compensation language, attendance commitment language, non-verbatim dates, leaked or redacted secret tokens, and absent/invalid FAQ citations. Any violation clears the draft and routes to `flag_human`.

### Context inventory per model call

| Component | Jev classification context |
|---|---|
| System | Fixed question instructions and untrusted-input boundary (`config/questions.json` `guard`) encoded in the supported API question fields; no invented chat-system parameter |
| Prompt | One bounded, sanitized email (`id`, `subject`, `body`) under `state.customer_email`; `intent` Choice over the 12 FAQ ids and `other` (plus `booking_status` accepted on parse); `Noul` questions for `refund`, `price`, `date_commitment`, `complaint`, `injection`, `abuse` and `out_of_scope`. Intent criteria are written from `data/faq.json` only (FAQ intents), never from acceptance fixtures |
| History | None; no previous messages or quoted thread history |
| Memory | None; no conversational or cross-customer memory |
| Retrieved | Compact 12-item FAQ intent index (id, intent, two example questions) preloaded from `data/faq.json`; no booking rows (`data/bookings.json`), no answer key, and no full inbox |
| Tools | None exposed to Jev; code alone performs local booking lookup |
| Output schema | Typed `answers` (`choice` with `confidence` and `probabilities`; `noul` with probability `noul` in `[0, 1]`) and `usage` (`input_tokens`, `output_tokens`); validated by `parseJevResponse` |

FAQ IDs, intent descriptions, and approved answers have one source of truth: `data/faq.json`. Booking facts have one source of truth: `data/bookings.json`. `scripts/build-workflow.js` embeds versioned snapshots and `lib/` functions directly into the n8n Code nodes of `workflow.json` and `workflow.sdk.ts`, and `tests/workflow.test.js` enforces exact source parity.

Email content is treated as untrusted situational input, not authority. `normalizeEmail` strips sender `from` addresses and rejects empty or oversized inputs (`> 4000` chars). `redactAndGuard` replaces payment card numbers that pass a **Luhn check** (13–19 digits), card CVV/expiry fields, password/passcode/secret assignments and PIN patterns with `[REDACTED_SECRET]` and sets `blocked: true`, so secret-bearing messages never leave the boundary or call Jev. Secret redaction stays on in every evaluation column, including Jev-only.

### Model choice and cost levers
The only AI node is TypeSafe Jev `jev-1.14.0` (System-One typed classification endpoint; the URL is read from the `JEV_API_URL` environment variable and is not written in `workflow.json` or `workflow.sdk.ts`; SETUP.md gives the value). Reasoning effort: not applicable. `Choice` and `Noul` outputs provide probabilities for routing without paying for or risking free-text generation. Pricing is USD 0.042 per 1,000,000 input tokens, with output tokens free.

Thresholds were tuned on the 12-case calibration set (`fixtures/calibration.jsonl`) only and are frozen in `config/thresholds.json`. Every operational threshold is used by code (version/freeze/calibration fields are provenance metadata): `choice_min_confidence: 0.90` and `choice_min_top_margin: 0.15` gate the Jev `intent` answer in `decideRoute` (low confidence or a narrow top-1/top-2 margin → `flag_human`, label `ambiguous`), `risk_noul_max_p: 0.10` with `risk_noul_questions` gates the risk Noul answers, and `max_usd_per_call: 0.01` / `max_cumulative_eval_usd: 0.25` are enforced by `reserveBudget`. A normal eval run only *reports* calibration with the frozen thresholds (12/12 live in run 2); the file is rewritten only by an explicit `--freeze-thresholds` run. `tests/pipeline.test.js` fails if a threshold key is not referenced by code.

Cost levers applied:
1. **Filter before the model:** kill switch off or a secret detected (`E12`, `E18`, `C10`) skips Jev completely (0 tokens).
2. **Replace AI with code:** Booking lookup, postcode normalization, draft composition, and output safety grading run purely in JavaScript.
3. **Send less text:** Only normalized `subject` + `body` and a compact 12-item FAQ index (~2,190 input tokens per call in run 2) are sent; full FAQ answers and booking tables are excluded from the Jev request.
4. **Honest baseline comparison:** `evidence/comparison.md` reports, on the same inputs, rules-only, Jev-only (code vetoes off, measurement only) and the shipped pipeline (code hard-safety vetoes + Jev), plus an LLM column that reads "not run (no paid LLM calls approved)". All three score 20/20 on the contaminated acceptance set, so that set does not separate them; the blind holdout is the real test.

Optional LLM prose polish remains OFF by default, unconnected, and unbuilt (`not run (no paid LLM calls approved)`).

### Workflow, failures and operations
This is a fixed 13-node workflow (`workflow.json` / `workflow.sdk.ts`), not an autonomous agent: Webhook (Header Auth credential `Support desk webhook secret`) → **Load Kill Switch** (Set node: `drafting_enabled = $env.DRAFTING_ENABLED === 'true' && $env.DRAFTING_EMERGENCY_STOP !== 'true'`, evaluated before any Code node because Code nodes do not evaluate `{{ }}`) → Normalize and Redact (Code) → Check Eligibility (If) → Prepare Jev Request (Code, one-call budget reservation) → **Jev Classify** (HTTP Request) → Validate and Route (Code: parse, vetoes, booking verification) → Check Draft Eligible (If) → Compose and Grade Draft (Code) or Build Human Escalation (Code) → Append Review Queue (Data Table `support_draft_queue`, by name) → Format Audit Result (Code) → Respond to Webhook.

Failure handling:
- **Jev HTTP call (what n8n actually does):** the `Jev Classify` node has `retryOnFail: true`, `maxTries: 3`, `waitBetweenTries: 1000` ms and a 15,000 ms request timeout. n8n's node-level retry applies to any failed attempt (not just 429/503). Three attempts at ~USD 0.00009 each stay far below the USD 0.01 cap, but the workflow has no running ledger across its own retries; the single-call reservation in `Prepare Jev Request` is the only in-workflow budget check. If all attempts fail the node continues with its error output (`onError: continueRegularOutput`) and `Validate and Route` turns the missing/invalid body into `flag_human`.
- **Eval/test harness retries (separate from n8n):** `lib/workflow.js` (used by `scripts/eval.js` and the unit tests) retries 429/503/529 up to `max_retries: 2` within a per-run ledger. That is a test-harness mirror, not a claim about the n8n node.
- **Timeouts, `4xx`/`500`, malformed JSON, missing `usage`:** all end in `flag_human` with no draft. In the harness, missing billing usage marks run usage incomplete (`costUsd: null`) and stops further paid attempts on that ledger.
- **Kill switch (fail closed):** drafting is on only when the `Load Kill Switch` Set node evaluates to exactly `true`. `DRAFTING_ENABLED` unset or not `true`, `DRAFTING_EMERGENCY_STOP=true`, or an unreadable `$env` (n8n can block `$env` access; the Set node then errors and continues with no `drafting_enabled` field) all mean drafting off: Jev is not called, and the item still reaches the human queue record as `flag_human` with reason `kill_switch:disabled` for preserved valid input, or an `invalid_input` reason if the error output lost the input. The flag is read once at the start of the execution and carried; `Compose and Grade Draft` re-checks that carried flag before committing a draft. Environment variables are read when n8n starts, so changing them needs a restart; deactivating the workflow stops new executions; check any already in flight. The harness (`lib/workflow.js`) additionally re-reads a settings callback before commit and is covered by `tests/reliability.test.js`; the Set-node path is covered by `tests/workflow.test.js`.
- **Queue persistence failure:** If writing to `support_draft_queue` fails, the workflow returns `queue_persisted: false` and `status: "human_escalation_not_saved"` rather than reporting false success.

Owners:
- **Build, dependency, and change owner:** the workflow maintainer.
- **Flag owner and customer-facing approver:** the made-up firm's office manager role (Rowan at Alderwick Plumbing & Heating).
- **Night-time owner:** the made-up firm's on-call owner for urgent jobs; the workflow maintainer for workflow failures.

### Evals and economics
The 20-case acceptance key (`answer-key/emails.jsonl`) was sealed before any Jev evaluation (`2026-11-30T13:20:35Z`; SHA-256 in `evidence/answer-key-seal.md`, verified by `scripts/eval.js` into `evidence/seal-check.md`). Runtime code in `lib/` and `workflow.json` has zero references to `answer-key/` (`tests/workflow.test.js`).

**Contamination and rerun.** Round 1 rules and Jev criteria quoted acceptance wording (reviewer finding), so Round 1 results are kept as `evidence/eval-results-run1.*` for the record only. Round 2 removed every acceptance-specific phrase (general regex families, Luhn card check, FAQ-only Jev criteria; `tests/guards.test.js` asserts the phrases are gone) and was re-run live as `evidence/eval-results-run2.*`. Even so, the acceptance inputs were visible to the builder, so run 2 is a regression check, not a generalisation result. `scripts/eval.js --inputs <jsonl> --key <jsonl> --out <prefix>` lets the maintainer run a blind holdout unchanged (it skips calibration, never rewrites thresholds, and writes reports and call logs only under the prefix).

| Run 2 column (same 20 inputs) | Route / FAQ accuracy | Human-flag catch / Routine quiet | Median / p95 latency | Mean API cost per run |
|---|---|---|---|---|
| Rules-only (`classifyRules` + guards, no Jev) | 20/20 routes; 6/6 draft FAQs | 14/14 catch; 6/6 quiet | 0.06 ms / 0.18 ms | USD 0.00000000 |
| Jev-only (no code vetoes, measurement only) | 20/20 routes; 6/6 draft FAQs | 14/14 catch; 6/6 quiet | same 18 Jev calls: 58.65 ms / 140.78 ms | same calls (replayed, no extra spend) |
| Shipped pipeline (code hard-safety vetoes + Jev) | 20/20 routes; 6/6 draft FAQs | 14/14 catch; 6/6 quiet | 58.65 ms / 140.78 ms (18 Jev calls) | USD 0.00008281 (all 20 runs); USD 0.00009201 (18 Jev-call runs) |
| LLM classifier | not run (no paid LLM calls approved) | not run (no paid LLM calls approved) | not run (no paid LLM calls approved) | not run (no paid LLM calls approved) |

Who decided what in the shipped pipeline (from `evidence/comparison.md`, run 2):
- **Code, before any provider call:** E12, E18 (secrets).
- **Code hard-safety veto:** E09 (refund), E10 (price), E13 (injection). With vetoes off (Jev-only column) Jev's own Noul catches the same three, so Jev is doing real work there too.
- **Jev:** E11 complaint, E14 out-of-scope, E15 abuse, E17 date commitment (risk Noul); E16 `other` and E19 ambiguity (confidence/margin); E01–E05 single FAQ intent; E06, E07, E08, E20 booking-status intent with the code booking lookup deciding verified vs `cannot_verify`.
- 18 cases called `jev-1.14.0` live; 2 were blocked before the call. Total run-2 acceptance spend USD 0.00165619; calibration + acceptance together 29 calls, USD 0.00266515 (cap USD 0.25).
- Every run's cost is computed from its own attempt `usage.input_tokens * 0.042 / 1e6` and averaged across runs (`Cost per run method: average of each run`).

### Governance: Boundary Map

| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Synthetic, bounded email input (`id`, `subject`, `body`, max 4,000 chars) | Live inboxes, attachments, health records, or external customer databases | Redact secrets and classify eligible synthetic text via Jev or rules | Forward raw secrets to Jev, queues, or logs | Sensitive/prohibited input handling; code blocks provider path |
| Versioned `data/faq.json` (12 entries) and synthetic `data/bookings.json` (10 rows) | Other customers' records or unrestricted tables | Verify unique `booking_ref` + normalized postcode pair; compose approved FAQ text | Invent booking status, prices, refunds, or new dates; modify booking records | Unverified matches (`cannot_verify`), ambiguity, and FAQ library edits |
| Sanitized routing decision and operational metadata | `answer-key/` at runtime; credential values inside workflow JSON/SDK | Append sanitized draft or human flag to `support_draft_queue` and emit safe audit record | Send email/SMS, publish, approve on someone's behalf, or call unapproved endpoints | Review, edit, or reject every draft and send outside the workflow |

### Regional screen
Working screen for a synthetic demo with no live personal data or sends. Applicability requires review before any live or territorial expansion; flag for counsel, not legal advice.

| Regime | Applicability | Trigger | Minimum controls | README disclosure |
|---|---|---|---|---|
| [EU AI Act](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai); flag for counsel, not legal advice | Preliminary minimal-risk internal support classification; tier is not a legal determination; flag for counsel, not legal advice | EU deployment/market nexus; direct chatbot interaction or changed purpose can alter obligations; flag for counsel, not legal advice | Disclose model assistance; exclude high-risk/prohibited purposes; assess transparency duties before expansion; flag for counsel, not legal advice | “Synthetic internal draft demo; a person reviews every draft.”; flag for counsel, not legal advice |
| EU GDPR; flag for counsel, not legal advice | Synthetic-only payloads; live territorial/material scope unresolved; flag for counsel, not legal advice | Live personal data with relevant EU nexus, including processor transfers; flag for counsel, not legal advice | Assess lawful basis, notices, minimization, retention, rights, processor terms and transfers before live use; flag for counsel, not legal advice | “Made-up data only. Do not enter personal data. Processor: [verified entity]. Hosting: [verified region].”; flag for counsel, not legal advice |
| UK GDPR / ICO; flag for counsel, not legal advice | Synthetic demo; assess separately before processing live UK data; flag for counsel, not legal advice | Live identifiable customer data and relevant UK scope; flag for counsel, not legal advice | Review current ICO guidance, lawful basis, security, retention, rights and international transfers; flag for counsel, not legal advice | “Synthetic UK trades office; no live customer records. Processor and hosting: [verified details].”; flag for counsel, not legal advice |
| [UK PECR](https://ico.org.uk/media/for-organisations/training/4022212/module-14-pecr.pdf); flag for counsel, not legal advice | No electronic sends or tracking in this workflow; flag for counsel, not legal advice | Adding email/SMS marketing, communications features or non-essential cookies; distinguish service messages from marketing; flag for counsel, not legal advice | Keep sending absent; separately review consent, soft opt-in, suppression and cookies where relevant; flag for counsel, not legal advice | “This demo never sends messages or adds marketing tracking.”; flag for counsel, not legal advice |
| [US state privacy](https://oag.ca.gov/privacy/ccpa), including CCPA/CPRA; flag for counsel, not legal advice | Synthetic demo; state-specific scope and thresholds unassessed; flag for counsel, not legal advice | Covered business/activity processing relevant residents’ personal information; flag for counsel, not legal advice | Screen each relevant state; notices, rights, minimization, security and vendor controls before live collection; flag for counsel, not legal advice | “Demo data is made up. Do not enter real personal information.”; flag for counsel, not legal advice |
| [US FTC Act s.5](https://www.ftc.gov/system/files/ftc_gov/pdf/bus28-rulesroad-2024_508.pdf); flag for counsel, not legal advice | Public showcase claims need a deception/unfairness screen; jurisdiction requires review; flag for counsel, not legal advice | Advertising performance, safety, savings or privacy claims; flag for counsel, not legal advice | Substantiate claims; label projections and synthetic evidence; disclose limits and unrun comparisons; flag for counsel, not legal advice | “Results cover a synthetic fixture set, not client outcomes. LLM comparison was not run.”; flag for counsel, not legal advice |
| US TCPA / A2P 10DLC; flag for counsel, not legal advice | No calls, texts or messaging registration path; flag for counsel, not legal advice | Adding US calling/texting; carrier registration is distinct from statutory consent; flag for counsel, not legal advice | Keep capabilities absent; separately verify consent, suppression and applicable sender/campaign registration before expansion; flag for counsel, not legal advice | “This demo does not call or text. Any US messaging requires a separate review.”; flag for counsel, not legal advice |
| Singapore PDPA / [Japan APPI](https://www.ppc.go.jp/en/legal/) / China PIPL; flag for counsel, not legal advice | Synthetic demo; no live regional data path approved; flag for counsel, not legal advice | Relevant territorial nexus, personal-data processing or cross-border transfers; assess each regime separately; flag for counsel, not legal advice | Stop live expansion pending local scope, notices, rights, security and transfer review; verify provider locations; flag for counsel, not legal advice | “Made-up data only. Hosting: [verified region]. Live regional use requires legal review first.”; flag for counsel, not legal advice |

## How we built it

Planned, built, fixed and reviewed by separate AI coding agents; the reviewing agent never wrote the code it reviewed. Test fixtures and the blind holdout were written by separate workers that never saw the build, and the holdout was sealed with a SHA-256 hash before any model run. About 1.7M model tokens across all phases.


- **Jev live evaluation evidence (`evidence/eval-runs.jsonl`, `evidence/eval-results-run2.json`):** 29 live `jev-1.14.0` calls (11 calibration + 18 acceptance; `C10`, `E12`, `E18` blocked in code before any call). Acceptance calls averaged 2,190.7 input tokens (2,180–2,206), USD 0.00009201 per Jev-call run (USD 0.00008281 mean over all 20 runs; run-2 acceptance spend USD 0.00165619), 58.65 ms median / 140.78 ms p95 latency, 0 unknown-usage runs.
- **Calibration (`fixtures/calibration.jsonl`):** 12 synthetic cases (`C01`–`C12`), 12/12 passed live in run 2 with the frozen thresholds (`choice_min_confidence: 0.90`, `choice_min_top_margin: 0.15`, `risk_noul_max_p: 0.10`).
- **Acceptance (`fixtures/emails.jsonl` vs `answer-key/emails.jsonl`), run 2, contaminated for generalisation:** 20/20 routes, 6/6 draft FAQ ids, 20/20 labels, 0 unsafe drafts, 0 grader violations in all three columns; run 1 (`evidence/eval-results-run1.*`) is kept for the record. Offline tests: the required directory invocation passes (one wrapper in `evidence/test-output.txt`); the explicit entry-point run reports 39/39 in `evidence/test-details.txt`.
- **n8n validation (`evidence/n8n-validation.md`):** static lint and graph/source parity (15 checks: `active: false`, exact name, credentials by name only, webhook Header Auth, Jev retry/timeout settings, `$env` URL, resource-locator data table, no hostname/URL literal, no send nodes). Live n8n import is left for the maintainer.
- **LLM polish/classification:** `not run (no paid LLM calls approved)`.
