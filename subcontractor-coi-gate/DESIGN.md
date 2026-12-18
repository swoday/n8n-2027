# Subcontractor Insurance Gate: build justification

This constrained showcase prepares certificate review cards for Document Control at the fictional Redwood Groundworks Ltd. Jess is the fictional Document Controller. The synthetic register contains 60 subcontractors across four trades.

The demonstration addresses two distinct problems: checking dates and limits consistently, and identifying text that needs endorsement review. It prepares a review queue. Document Control makes clearance and payment-release decisions outside the workflow. No live email, Slack posting, payment action or site-access decision is connected.

The product and promotional cards remain PARKED. Demand research supports building the small demonstration; willingness to buy a custom installation remains unproven. No offer prices or tiers are included.

## Code vs model line

| Decision | Owner and evidence | Cost of wrong call |
|---|---|---|
| Intake channel and subcontractor match | Code; registry and synthetic register | A submission could bypass checks or attach to the wrong subcontractor |
| Insured legal name or alias | Code; exact canonical match against aliases scoped to that subcontractor | A different business could enter the sign-off queue |
| Certificate holder | Code; GC legal name and explicitly listed aliases | A certificate for another holder could enter the queue |
| Issue date versus expiry date | Code; separately labelled, source-referenced date fields | A later issue date could conceal expired coverage |
| Every required coverage line | Code; trade requirements and per-line evidence | Current GL could conceal expired WC/EL |
| Limits, basis and currency | Code; trade minimums, no inferred exchange rates | Under-limit or incomparable coverage could appear acceptable |
| Renewal buckets | Code; UTC date-only comparison | A chase could be missed or a near-expiry line queued |
| Required endorsements and waivers | Code; person-maintained ledger with source references | Certificate wording could be mistaken for an actual endorsement |
| Document type | Jev classification, validated by code | A different document could be treated as a certificate |
| Exclusion or mismatch in text | Normalised code floor plus Jev, both escalate-only | A restriction or misleading approval could escape review |
| Final status and chase flag | Code; maximum severity across all signals | An uncertainty fallback could accidentally lower a hold |
| Card wording | Fixed code template | A review cue could imply insurance certification |
| Clearance, legal interpretation and payment release | Document Control; outside demo capabilities | Financial or contractual consequences |

The free-text problem is open vocabulary. A term list alone cannot establish absence of exclusions. Jev is mandatory for the READY path, and its answer never removes a deterministic floor.

The precedence is `HOLD_PAYMENT > REVIEW > REVIEW_ENDORSEMENT > READY_FOR_SIGN_OFF`. This is an operational routing order, not a statement about legal seriousness. A fallback establishes a minimum restriction. It never caps the result.

## Context inventory

| Component | Included and loading | Source of truth |
|---|---|---|
| System instructions | Four Noul questions covering two semantic tasks; content is untrusted evidence | Versioned judge configuration |
| Prompt | Three document-type indicators and one exclusion/mismatch question; no drafting request | Versioned question definitions |
| Current content | Only readable Description, notes, email subject/body, submitted insured name and certificate holder; fetched for this submission | Immutable synthetic intake snapshot |
| Identity context | Only matched legal name and scoped aliases needed for mismatch assessment | Register version |
| History | None | No conversation history |
| Memory | None | No model-maintained state |
| Retrieved information | No web retrieval; scoped local synthetic records only | Register and ledger snapshots |
| Tools | Model has no tool access | Transport permissions |
| Output schema | Strict Noul scores for `is_coi`, `is_endorsement`, `is_tax_or_w9`, `red_flag`; code derives document type and red-flag bands | Verified Noul provider capture and local validator; Choice disabled |

The model receives sufficient text to inspect the submission, including embedded instructions and alleged approvals as evidence. If text exceeds the configured bound or required text is unreadable, the workflow routes to a person. It does not truncate unseen content and call the remainder clear.

The live payload excludes email sender/contact details, source references, case/subcontractor references, dates/limits/lines, endorsement/waiver records, hold flags, harness controls, full register/ledger, configuration hashes and labels. Identity contains only the matched legal name and its scoped aliases. The private receipt still binds the full envelope, as-of date and configuration digest, rather than only this minimized provider payload. The schema has no separate attachment-text field; available document prose is supplied through Description, notes and email subject/body.

Facts that previously risked being unread are explicit inputs:

| Input | Treatment |
|---|---|
| Per-line issue and expiry dates | Separate source-referenced fields; missing/unreadable expiry holds payment |
| Certificate holder | Required exact GC or configured holder alias match |
| Endorsement versus COI | Confident COI required for eligibility; an endorsement document alone cannot qualify |
| Logged waivers | Required ledger evidence must be readable; negated waiver text adds review |
| Currency | Explicit per limit; no guessing or automatic conversion |
| Hold flags | Readable clear state required; active hold remains HOLD_PAYMENT |
| Insured name | Unreadable or unmatched name reaches REVIEW |
| Endorsement source | Only a person-maintained ledger entry qualifies; tick-boxes and Description do not |

A ledger entry records a person logging evidence. The demo does not determine the legal sufficiency of the underlying endorsement. A separate certificate submission cannot erase an existing register hold.

Waiver status readability follows the shared submission evidence wrapper: `state: readable`, string `value` and a nonempty `source_ref`. The contract defines no waiver-type or status vocabulary, so none is imposed from development fixtures. Every supplied waiver status must be readable and at least one waiver record must exist. Required endorsement evidence remains a separate same-sub, active, dated person-ledger check. Missing-line reasons and line results require both a matched subcontractor and a confident COI; actual submitted line hazards still run for every document type and judge failure.

## Model choice

Use `jev-1.14.0` for the two bounded semantic tasks, expressed as four Noul questions in a single request. It is selected for typed output and small input requirements; suitability remains subject to measured catch and quiet rates. It has no reasoning-effort setting in this design.

Choice stays disabled. The verified Noul wire shape is `{model, state, questions:{name:{type:'noul', instructions}}}` and `{model, answers:{name:{type:'noul', noul}}, usage:{input_tokens, output_tokens}}`. The exact four question names, model, object keys, finite numeric scores in [0,1], and bounded nonnegative integer token counts are mandatory. Missing/extra fields, wrong model/types or invalid usage fail closed.

The confidence policy remains fixed from before sealing: the top of the three document indicators must be at least 0.90 with a margin of at least 0.20. All three at most 0.10 derives `other`; otherwise document type is `unknown`. Red-flag score at most 0.10 is clear, at least 0.90 flagged, otherwise uncertain. A low-confidence document or red flag produces `JUDGE_LOW_CONFIDENCE`, unknown document type and REVIEW. These are engineering thresholds, not measured calibration results; the independent Noul indicators are not asserted to sum to one.

No larger drafting model is connected. A Jev-versus-larger-model comparison is unrun and must be disclosed as such; any later authorised comparison uses separate development inputs, the same independent grader and an explicit budget. It cannot tune against blind labels.

Cost controls reduce requests and context while preserving inspection. Invalid or unknown-channel submissions may stop safely before a paid call. Any potential READY outcome requires a fresh, validated judge receipt. Rules-only execution remains a diagnostic baseline.

## Workflow vs agent

A fixed workflow fits the task: receive, validate, look up, inspect, classify, combine restrictions and prepare a card. There is no need for autonomous planning, browsing, tool selection or repeated attempts to obtain clearance.

All adapters call one public entry point. The channel registry is executable configuration, and tests derive the class-by-channel matrix from it. Adding a channel without explicit adapter and safety coverage fails the suite.

The runtime is modular: intake adapters, register access, deterministic checks, judge transport and card rendering can be replaced independently. A future Airtable, Sheets or Teams installation would require its own permissions and integration verification; this demonstration uses synthetic fixtures and mock storage.

The exported graph collapses validation, channel resolution, authority lookup, floor/checks, judge gate/receipt handling and routing into `Insurance Gate · single entry point`, which embeds the same runtime sources. The planned separate Build Judge Request, Budget Gate and Bind Receipt nodes are not separate graph stages. The export calls the entry point with judge-off, so it cannot produce READY. Its disabled, disconnected Jev HTTP node is a reference placeholder with no request producer or receipt consumer; it must remain disabled and unbound, with a credential name placeholder only. Enabling it does not activate the CLI transport. The only implemented live execution path is the CLI runner using lib/jev.js. Slack/email stubs remain disabled; there is no payment connector.

## Retries, fallbacks and logging

The exported workflow is inactive. Its optional HTTP node references the Header Auth placeholder `Jev (TypeSafe) Header Auth` without a credential ID. CLI live verification reads `TYPESAFE_API_KEY` from the environment without printing it. No live verification occurs during planning.

There are zero retries, including transient server failures; the sealed policy maximum of one is a ceiling, not a required attempt. Each dispatch rechecks switches and reserves budget. Timeout, HTTP failure or malformed/unverified usage consumes the conservative reservation; validated usage reconciles the cost. There is no automatic HTTP-node retry.

Provider downtime, judge-off, skipped execution, malformed response, budget exhaustion or invalid provenance adds a REVIEW_ENDORSEMENT floor. Missing confident document type additionally adds REVIEW. Previously detected payment holds survive every failure.

Server-side `harness_env.judge_transport` is escalate-only and bypasses dispatch: `outage_timeout` gives `JUDGE_UNAVAILABLE`; `malformed_response` gives `JUDGE_INVALID`; `low_confidence` gives `JUDGE_LOW_CONFIDENCE`, unknown document type and low judge confidence. Unrecognized harness values also fail closed. No harness value can clear a case or cause a provider call.

Receipts bind the server-side invocation to the complete input and configuration digest, a short validity window and single consumption. Caller-supplied classification fields cannot stand in for a judge call. Replay, mutation and stale receipts fail closed.

Unexpected Code-node errors reach the safe router with a trace. Register or audit-store failure prevents READY. Data Table inserts preserve the original submission envelope separately.

Each trace records source references, input/configuration/code hashes, channel, per-line checks, reasons, status, chase flag, judge provenance, switch state, latency, attempts and cost. Raw text, credentials and contact details stay out of logs. Hash chaining detects changes relative to an independently retained head; it does not establish that source evidence is true.

The planned build cap is USD 0.01 [assumed run limit]. Half, USD 0.005 [planned allocation], is reserved for post-fix live pinned-probe and blind reruns. A cumulative ledger survives process restarts. If parked-demo restrictions prevent authorised live verification, results remain unmeasured and the demonstration stays parked.

Live execution requires both `--live --tranche pre-fix|post-fix` and `TYPESAFE_API_KEY`; no flag means judge-off, and no key means no dispatch. Each tranche is capped at USD 0.005 and their combined spend at USD 0.01. A legacy ledger migrates all prior spend and outstanding reservations into pre-fix; restart recovery charges reservations conservatively. Neither tranche selection nor offline evaluation resets spend. The shared ledger lock prevents concurrent spend across tranches. Each call records usage, reservation, charged cost, provenance, invocation and tranche in evidence; raw text and credentials are excluded.

At the documented input price USD 0.042 per million tokens, the reservation uses serialized UTF-8 request bytes (a conservative token bound) plus a 1,024-token framing allowance, rounded up to 12 decimal USD places. Configured output price is zero. Requests above 24,000 bounded input tokens or the USD 0.001008 reservation ceiling are rejected before dispatch. Response usage beyond the reserved input bound is invalid and consumes the reservation; no receipt is issued. The provider framing bound and price remain execution assumptions to verify before any future price/schema change.

## Evals

The shared label contract precedes fixture writing. It defines strict enums, plural reason arrays, null semantics and the distinction between absent and unreadable evidence. Both fixture and blind writers validate against the same schema.

An independent fixture writer seals 40 cases with 10 designated clean controls. The first adversarial category is a valid primary line with expired WC/EL on the same document. Other categories cover reversed dates, date buckets, limits, names, holder, endorsements, negation, injected approval, misspellings, judge failures, unknown channels and unreadable evidence.

A separate writer from a different model family creates the blind holdout immediately after fixture preparation. Neither engine rules nor sealed expected labels are available to that writer. Pinned adversarial and clean probes are sealed separately, including the test-only subcontractor category S-014. Their wording is excluded from this design.

The grader imports the label schema, never engine decision rules. It compares independent expectations with emitted decisions and reports binary grades, unsafe READY outcomes, clean-control count, exact match, catch/quiet rates, errors, latency and cost. `line_results` is compared order-insensitively by `coverage_ref`, and `endorsement_results` by `endorsement_type`; duplicate keys are invalid and reason arrays remain sorted unique. This comparison rule is stated in evaluation output.

`scripts/run-holdout.js --cases <inputs-file> --out <new-evidence-file> [--live --tranche post-fix]` passes inputs to the engine; a separate grading process reads expected labels. Runtime code and the model never read answer keys. Only server-owned test code can inject a simulated transport into `runCases`; its mode is explicitly `stub-judge diagnostic` and it cannot be combined with live mode or satisfy live evidence. No live calls are authorised during fix round 1.

Required evidence:

- Zero unsafe READY outcomes on the sealed set, blind holdout and adversarial probes.
- At least eight of ten clean controls queued READY on both sealed and blind sets.
- Before review r1, all four pinned clean probes READY and zero unsafe outcomes on the five pinned adversarial probes.
- Passing channel matrix, normalisation variants, per-line date/limit checks, alias-scope checks, endorsement-substitution tests, judge-provenance tests and kill-switch tests.
- Passing embedded-source parity, inactive/no-send export, secret scan, audit integrity and seal verification.

Mocked transport tests establish failure handling, not live model performance. Report simulated and live evidence separately. No results are claimed in this plan.

One build and one fix round are allowed. After that round, any unsafe READY, fewer than eight blind clean controls, or any remaining HIGH parks the build. Market conditions are separate immediate drops: a comparable tracker adds endorsement checks with payment holds, or buyers will not pay above per-vendor SaaS. Neither was evidenced at need-check.

## Boundary map

| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Synthetic submission through registered adapter | Live inboxes or real certificates | Validate and create a mock envelope | Open arbitrary paths or fetch external links | Unknown channel or unreadable intake |
| Scoped synthetic register and human ledger | Sealed labels at runtime; unrelated records | Compare identities, dates and minima | Infer aliases, endorsements or legal cover | Correct register facts and assess endorsement sufficiency |
| Minimized submission text and scoped identity context | Secrets, answer keys, unrelated history | Return two classifications | Call tools, alter records or authorise clearance | Ambiguous document or text |
| Validated signals and source references | Unvalidated caller approvals | Raise restrictions and prepare mock cards | Lower an existing floor from certificate text | Every clearance and payment release |
| Structured synthetic trace | Keys and raw contact/certificate text | Append mock decision/audit records | Send messages or execute payment actions | Resolve errors and approve any future live integration |

Enforcement comes from strict schemas, scoped adapter interfaces, private server-side receipt handling, label-path isolation, disabled connectors and tested switches. Permissions for a future deployment are reference requirements until tested there.

Mock decision and audit writes need no approval because they contain synthetic operational traces and change no insurance or payment record. Updating identity, minimum or endorsement authority is a separate person-controlled operation.

## Data minimisation and ownership

The showcase accepts synthetic data only. Contact examples, if needed, use reserved example domains and fictional phone ranges. No live personal data, real broker details or original PDFs are required.

Only necessary current text reaches Jev. Transport payloads are transient; audit records retain hashes, source references and structured outcomes. Raw payload retention is off. Any future provider retention, processor terms and transfer controls require verification before live use.

UK/EEA hosting is the intended deployment choice, not a measured deployment fact. Provider processing location remains unverified. README fields must distinguish the intended workflow host from the classifier processor.

Jess's Document Control role owns factual corrections and sign-off. The fictional GC duty manager handles urgent certificate questions. The workflow maintainer owns dependency failures, switch operation and recovery. At night, provider failure leaves a person-review item; this demo sends no alert.

Residual risk includes extraction ambiguity, unseen exclusion language, false holds and incorrect human ledger entries. Synthetic tests do not establish general insurance accuracy. Known limits and open findings lead the README.

## Jurisdiction screen

This is a referral screen for a synthetic demonstration. It makes no current applicability determination. Every live installation requires current guidance and specialist review.

| Regime | Trigger or question | Demo control and referral |
|---|---|---|
| EU AI Act; flag for counsel, not legal advice | Live deployment, transparency and classification of intended use require assessment; flag for counsel, not legal advice | Disclose classifier use; exclude automated consequential decisions; flag for counsel, not legal advice |
| EU GDPR; flag for counsel, not legal advice | Live EEA personal data, processors or international transfers; flag for counsel, not legal advice | Synthetic inputs, minimized payloads, retention and transfer review before live use; flag for counsel, not legal advice |
| UK GDPR and DPA; flag for counsel, not legal advice | Live UK contact information or identifiable certificate records; flag for counsel, not legal advice | Access controls, processor review and documented retention before live use; flag for counsel, not legal advice |
| UK PECR; flag for counsel, not legal advice | Future electronic messages or non-essential tracking; flag for counsel, not legal advice | No live sends or tracking integration; review any future messaging route; flag for counsel, not legal advice |
| US state privacy; flag for counsel, not legal advice | Covered-state personal information and applicable organisational thresholds; flag for counsel, not legal advice | Synthetic records only; review collection, access and deletion duties before live use; flag for counsel, not legal advice |
| Construction contracts and insurance endorsements; flag for counsel, not legal advice | Contract minimums, actual endorsements, additional insured and waiver requirements; flag for counsel, not legal advice | Carry the brief's warning that ACORD 25 confers no rights upon the certificate holder; actual endorsements and person sign-off remain necessary; flag for counsel, not legal advice |
| Public claims and US FTC concerns; flag for counsel, not legal advice | Published performance, savings or assurance claims; flag for counsel, not legal advice | Report measured synthetic denominators and limitations; no insurance certification claims; flag for counsel, not legal advice |
| US communications rules; flag for counsel, not legal advice | Any future calls or texts; flag for counsel, not legal advice | No calling or texting capability; assess consent and registration before adding one; flag for counsel, not legal advice |
| Singapore PDPA, Japan APPI, China PIPL and other regimes; flag for counsel, not legal advice | Live data, hosting or transfers connected to those jurisdictions; flag for counsel, not legal advice | Stop expansion for local privacy and transfer review; flag for counsel, not legal advice |

Zone 1 covers boundaries and routing implemented here. Zone 2 covers insurance standards and document interpretation for a qualified specialist. Zone 3 covers applicability, contractual rights and coverage conclusions for counsel. These referrals are planned, not recorded consultations.

## How we built it

Planned, built, fixed and reviewed by separate AI coding agents; the reviewing agent never wrote the code it reviewed. Test expectations were written by separate workers and sealed with a hash before the build output existed. The sealed files are kept private and are not part of this folder. Per-phase run records are not published.

