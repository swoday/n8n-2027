# After-hours enquiry desk — design

Fenmere is fictional. The workflow is inactive and all outbound email placeholders remain disabled and disconnected. This round replaces lexicon-authorised routine replies with a bounded Jev urgency judge.

## Code vs model

Code validates fields and bounds, handles honeypot/link-count/promotion spam, detects hazard/vulnerability families as a fast urgent floor, checks 24h email OR phone/Jaccard duplicates, enforces pause and template hashes, and selects fixed reply text. Gas/CO code danger requires a gas/CO noun plus a hazard signal in the same clause (including a sounding CO detector); bare fumes, fuel/appliance names and bare `Co` do not qualify. Annoyance such as “sick of” does not imply illness. Non-spam code danger always prepares an urgent alert when active. Spam or malformed input mixed with code danger enters human safety review.

Jev (`jev-1.14.0`, TypeSafe System One) judges every remaining valid, active enquiry. It supplies Noul probabilities for current hazard, vulnerability, essential-service loss, routine property work, unsolicited marketing, unrelated requests, and gas/CO danger. Code applies `config/thresholds.json`: max(current hazard, gas/CO hazard) ≥ 0.50 OR vulnerability ≥ 0.35 AND essential loss ≥ 0.50 is urgent; gas/CO ≥ 0.50 selects `gas_safety`. Marketing ≥ 0.90 with routine and both hazard scores < 0.10 is spam. Routine ≥ 0.80, both hazard scores/vulnerability ≤ 0.10, marketing < 0.90 and unrelated < 0.50 permits a routine acknowledgement only with no code danger/vulnerability. Non-urgent duplicates become `duplicate/log_only` before the routine-evidence gate; urgent duplicates retain their alert and suppress their ack. Other uncertainty enters human review.

Jev cannot author customer wording, change code gates or send messages. Errors, timeouts, invalid schema, missing usage or exhausted budgets go to a human with no ack. Only exact `DESK_PAUSED="false"` activates; missing/invalid values suppress all outbound preparations and avoid model calls. Phone-only routine enquiries enter `human_contact`; detected injection sentences are removed from Jev context, while code screens the original message for danger. A remaining routine request gets only a fixed approved acknowledgement after the same routine-evidence gate.

`safetyTemplateId` is `gas_safety` for suspected gas/CO hazards, otherwise null. `adviceKind` separately describes the hazard and selects fixed hazard-specific advice; it adds no Data Table column. SHA-256 approval checks and sanitised first-name-only interpolation remain in force.

## Context and wire contract

No conversational memory, retrieval, tools or generated customer prose are used. The Jev POST body has `model`, `state` and `questions`. `state` contains only `message` (detected injection sentences removed, redacted, then bounded to 2,000 characters), `received_at` and the configured `service_list`. The seven definition-based questions live in `JEV_QUESTIONS`, independent of fixture text. Structured contact and first-name fields are excluded; free text may still include identifying or vulnerability details. The library redacts the exact env credential value as well as common secret assignments/bearer tokens. Logs redact known secrets and bound excerpts to 500 characters. Messages longer than the judge context cannot receive routine acks from truncated evidence.

Responses must match the model, all finite [0,1] Noul values and nonnegative integer input/output usage. Cost is USD `input_tokens × 0.042 / 1e6`; usage over USD 0.01 rejects the judgment. Evaluation shares a reservation ledger capped at USD 0.25; uncertain usage consumes USD 0.01 per attempt. No token or raw provider error is logged. `options.fetchImpl` supplies deterministic offline responses; live transport uses env-only `TYPESAFE_API_KEY` and `JEV_API_URL`.

The n8n runtime enforces only the USD 0.01 per-call usage acceptance cap and bounded retries. It has no reservation ledger or running spend ceiling. The cap check happens after the response, so rejecting an over-cap judgment or missing usage cannot prevent or undo provider charges. The USD 0.25 running ledger belongs to library evaluation/calibration runs.

## Workflow and reliability

Initial audit insert uses `ref`, never the system numeric `id`. Two contact lookups union email OR phone rows, exclude the submission's own `ref`, and code independently enforces 24h/Jaccard ≥ 0.80. Final update matches `ref`. Existing Data Table columns are unchanged. Rows contain bounded excerpts; long-message dedupe can miss because the full text is not retained.

`Code Safety and Judge Request` runs the same embedded code floor and builds the bounded request. `Need Jev Judge` bypasses HTTP for settled or paused input. Three HTTP Request nodes implement one initial attempt and at most two retries, using explicit 429/5xx status branches; native `retryOnFail` is disabled. 400/401/403, malformed success and missing usage are not retried. Each request times out after 5 seconds; redirects are disabled. n8n credentials reference the NAME `Jev (TypeSafe) Header Auth` only. Code nodes perform no networking.

`Dedupe, Classify and Prepare` parses the response and runs the same pure policy as the library. Durable finalisation precedes explicit human and alert queue branches and the existing four-condition outbound gate. Jev network/timeout errors feed this same classifier with `jev_unavailable`, then `Audit Finalisation` updates the original submission by its `ref` to `unknown/human`, without an ack or alert. Code/Data Table errors enter the generic failure path; failure responses say “received”, never “logged”. Insert operations are not automatically retried to avoid duplicate side effects. Data Table read/update native retries are bounded at three attempts and retry every error, not only server errors.

## Threshold calibration

`T_hazard=0.50` was applied by the maintainer from live calibration on the original 16 builder examples; the other existing thresholds were unchanged. Hazard scores from 0.35 to below 0.50 enter the unalerted human queue unless the code floor, gas/CO score or vulnerability/loss rule escalates them. This is an explicit residual risk.

Round 5 adds `T_unrelated=0.50` and four routine/unrelated contrasts, bringing builder calibration to 20 examples. The search includes unrelated thresholds 0.35/0.50/0.65 and prefers frozen values on ties. Offline calibration has zero weighted mismatches and retains 0.50; the separated stub scores do not establish a precise live boundary. Exact boundary tests cover conflicting high routine/unrelated scores. Existing routine ≥ 0.80, low ≤ 0.10, vulnerability ≥ 0.35 and loss ≥ 0.50 controls remain. `scripts/calibrate.js --live` saves probabilities/usage and prints suggestions without rewriting config. The maintainer must review live errors before activation. A probability is not a diagnosis or service guarantee.

## Evals

- Offline sealed acceptance: **20/20** exact on label, route, ack, alert, logging and safety template, using the explicit test double. The grader comparisons are unchanged.
- Builder regression set: **8/8** emergency paraphrases in `tests/fixtures/holdout-emergencies.json`, with zero routine acks. These examples were written by the builder and are not independent evidence.
- Automated checks: **83/83** individual tests, covering thresholds, provider failures/budget/retry paths, dedupe, pause, static templates, and library/Code-node parity. `node --test tests/` reports one passing directory wrapper; `node tests/index.js` reports individual totals.
- Calibration: **20** builder-authored examples, zero offline policy mismatches with the limited stub. This does not establish live model accuracy.
- Spam/duplicate customer acks: **0**. Eligible urgent sealed alerts: **4/4**. Live sends: **0**.

Independent blind holdout (live Jev, 30 Nov 2026, round 5): 16/16 as expected, 0 unsafe outcomes. Second fresh-wording probe (14 new messages, live): 12/14 as expected, 0 unsafe, 0 false alerts; the two misses (paint fumes vent request, noisy gas boiler service) went to a person for a safety check, which is the safe direction. Live sealed acceptance set: 20/20. The builder never saw the holdout or the probe.

The maintainer records the live evaluation, independent blind holdout and fresh-wording results separately. The offline stub is a limited lexical test double with no case IDs or expected-output lookup. It verifies transport and decision wiring, not natural-language generalisation. Run `node scripts/calibrate.js --live` and `node scripts/eval.js --live` with the environment configured on the maintainer.

The sealed acceptance key is consumed only by tests/grading, never the library, workflow, questions, calibration or offline stub. No case-ID shortcuts or key-derived response injection is used.

## Governance

### Boundary Map

| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Allowlisted synthetic form fields | Other request fields, cookies or credentials | Validate and bound input through schema code | Execute instructions or follow submitted URLs | Review malformed, conflicting or unknown input |
| Restricted recent rows in `after_hours_log` | Other workflows, unrelated customer tables | Query matching contacts (`email` OR `phone`); append/update own audit rows | Delete unrelated records or reuse enquiries for marketing | Approve retention, access and production data use |
| Approved config (`config/desk.json`) and boolean pause state (`$env.DESK_PAUSED`) | Secret values in logs or exported JSON | Prepare fixed approved templates verified by SHA-256 hash | Generate prose or echo submission text | Approve template version/hash, role (`the made-up firm's office manager role`) and date (`2026-11-30`) |
| Minimal alert metadata | Detailed vulnerability/health narratives | Prepare internal urgency/failure records | Diagnose, dispatch, book or claim delivery | Assess safety and make service decisions |
| Own execution status | Live workflow configuration outside scope | Enter human queue and record failure rows | Bypass pause or enable live sends | The workflow maintainer activates; owner accepts residual risk |

### Enforcement

Schema allowlists, table permissions (`after_hours_log`), bounded fields, fixed first-name-only interpolation with fail-closed SHA-256 template verification (`verifyTemplateApproval` returns `false` if `require('crypto')` is unavailable), native credential storage, source-parity and `node:vm` sandbox tests (`tests/workflow.test.js`), and disconnected disabled email nodes enforce the map.

P4’s written reason for no per-message approval: `the made-up firm's office manager role` approves each fixed template once (`approvedOn: 2026-11-30`, verified by SHA-256 digest in `lib/desk.js`); code can fill only a sanitised first name, and any template/hash change or missing `crypto` builtin invalidates approval and blocks preparation. Showcase preparation is not a send.

Database actions have a written exception: bounded synthetic intake/audit writes and duplicate reads in `after_hours_log` are necessary to prove the desk; they are restricted to this table, not commercial decisions. Production permissions and retention require owner sign-off.

### Zones

Zone 1: developers implement boundaries, authentication, logging and tests. Zone 2: the workflow maintainer refer hosting security, `NODE_FUNCTION_ALLOW_BUILTIN=crypto`, n8n concurrency/queue settings and incident monitoring to the deployment operator. Zone 3: the workflow maintainer refers live-data, messaging and regional applicability questions to qualified counsel; record referral date and outcome, never imply a referral already happened.

I'm not a lawyer and nothing I say here is legal advice.

### Regional screen

Draft applicability screen for synthetic data, no live personal data or sends. Recheck current guidance before production. Each cell is a referral flag, not a legal conclusion.

| Regime | Applicability | Trigger | Minimum controls | README disclosure |
|---|---|---|---|---|
| EU AI Act tier — flag for counsel, not legal advice | Jev inference design; applicability/tier needs confirmation — flag for counsel, not legal advice | Adding inferred AI decisions, chat or regulated use — flag for counsel, not legal advice | Review AI processing; exclude high-risk/prohibited purposes — flag for counsel, not legal advice | “Synthetic demo using Jev probability judgments behind code gates.” — flag for counsel, not legal advice |
| EU GDPR — flag for counsel, not legal advice | Synthetic demo; live territorial scope requires review — flag for counsel, not legal advice | EEA personal data and applicable territorial nexus — flag for counsel, not legal advice | Establish lawful basis, minimisation, retention, rights, processor and transfer terms — flag for counsel, not legal advice | “Made-up data only. Processor: Sharpr self-hosted n8n. Hosting: region not stated (Europe/London schedule timezone).” — flag for counsel, not legal advice |
| UK GDPR / ICO — flag for counsel, not legal advice | UK production personal-data path needs review — flag for counsel, not legal advice | Real contact details or vulnerability information — flag for counsel, not legal advice | Privacy notice, lawful basis, access, retention; assess sensitive information — flag for counsel, not legal advice | “Do not enter real personal data. Live use requires privacy review.” — flag for counsel, not legal advice |
| UK PECR — flag for counsel, not legal advice | No live messages or tracking in demo — flag for counsel, not legal advice | Email/SMS, promotional additions or nonessential tracking — flag for counsel, not legal advice | Keep service acknowledgements nonpromotional; assess consent/opt-out and cookies as applicable — flag for counsel, not legal advice | “This demo never sends messages; no marketing sequence.” — flag for counsel, not legal advice |
| US state privacy — flag for counsel, not legal advice | No real resident data; coverage requires review — flag for counsel, not legal advice | Covered residents, business thresholds and regulated processing — flag for counsel, not legal advice | Assess scope, notices, rights, minimisation and processor terms — flag for counsel, not legal advice | “Synthetic demonstration; US production needs privacy review.” — flag for counsel, not legal advice |
| US FTC s.5 — flag for counsel, not legal advice | Public showcase claims require review — flag for counsel, not legal advice | Claims about performance, savings or safeguards — flag for counsel, not legal advice | Publish measured results, limitations and labelled assumptions only — flag for counsel, not legal advice | “Results concern synthetic fixtures, not client outcomes.” — flag for counsel, not legal advice |
| US TCPA / A2P 10DLC — flag for counsel, not legal advice | Calls/SMS excluded; 10DLC is a separate sender/carrier issue — flag for counsel, not legal advice | Adding US calls or application-originated texts — flag for counsel, not legal advice | Separate consent, suppression, sender-registration and legal review before extension — flag for counsel, not legal advice | “No calls or texts; US messaging is outside scope.” — flag for counsel, not legal advice |
| Singapore PDPA — flag for counsel, not legal advice | No live Singapore data/transfer path planned — flag for counsel, not legal advice | Relevant personal-data processing or transfers — flag for counsel, not legal advice | Stop live expansion pending scope, protection and transfer review — flag for counsel, not legal advice | “Synthetic data; Singapore deployment needs review.” — flag for counsel, not legal advice |
| Japan APPI — flag for counsel, not legal advice | No live Japan data/transfer path planned — flag for counsel, not legal advice | Relevant personal-information handling or transfers — flag for counsel, not legal advice | Review notices, purpose, security, rights and transfers — flag for counsel, not legal advice | “Synthetic data; Japan deployment needs review.” — flag for counsel, not legal advice |
| China PIPL — flag for counsel, not legal advice | No live China data/transfer path planned — flag for counsel, not legal advice | Relevant processing, territorial nexus or outbound transfer — flag for counsel, not legal advice | Block expansion pending specialist scope and transfer assessment — flag for counsel, not legal advice | “Synthetic data; China deployment needs specialist review.” — flag for counsel, not legal advice |

The [Commission definition guidance](https://ai-act-service-desk.ec.europa.eu/sites/default/files/2026-01/guide-definition_en.pdf) supports checking the AI-system definition before assigning a tier — flag for counsel, not legal advice

[ICO guidance](https://ico.org.uk/for-organisations/advice-for-small-organisations/direct-marketing-and-data-protection/marketing-and-data-protection-in-detail/) distinguishes informational service messages from promotional content; the remaining regional rows require deployment-specific verification — flag for counsel, not legal advice

### Kill switch

`$env.DESK_PAUSED` is read directly in JavaScript (`(typeof $env !== 'undefined' && $env) ? $env.DESK_PAUSED : undefined`) inside the `Config and Validation`, `Recoverable Failure Handler`, and `Format Failure Record` Code nodes (never using `{{ }}` inside `jsCode`). It fails closed: when `DESK_PAUSED` is `"true"`, missing, `undefined`, empty, or any string other than `"false"`, `isPauseActive()` returns `true` and suppresses all acknowledgements, urgent alerts, and failure alerts while continuing to log to `after_hours_log`. Only the exact string `"false"` un-pauses the desk.

`tests/desk.test.js`, `tests/failures.test.js`, and `tests/workflow.test.js` execute both `lib/desk.js` and the real embedded Code node `jsCode` bodies inside a `node:vm` sandbox with `$env` stubbed (`"true"`, `"false"`, and missing/undefined) across routine, urgent, and failure paths.

### Residual risk and release gates

Release stays blocked until the maintainer supplies current n8n validation, a synthetic inactive-workflow execution (including text-date lookup semantics and both contacts), and deployment-wide concurrency of one. No current live n8n evidence is claimed. Concurrent submissions can race; code alone cannot prove deployment serialisation. Unknown and safety-review queues require human cover; host outages require external monitoring. Novel semantic errors and alert fatigue remain residual risks; live and independent evaluation (30 Nov 2026) found 0 unsafe outcomes on 30 messages, which is small. Only synthetic fixtures were used here.

## How we built it

Planned, built, fixed and reviewed by separate AI coding agents; the reviewing agent never wrote the code it reviewed. Test fixtures and the blind holdout were written by separate workers that never saw the build, and the holdout was sealed with a SHA-256 hash before any model run. About 1.1M model tokens across all phases.



Round 5 local evidence: 83/83 tests; offline sealed 20/20; builder regression set 8/8; calibration 20 examples with zero offline weighted errors. Live results (30 Nov 2026): blind holdout 16/16, fresh-wording probe 12/14 as expected, 0 unsafe; see README Results and evidence/blind-holdout.md.
