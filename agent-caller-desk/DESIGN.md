# The Caller Was a Bot: build justification

Showcase only. Hazel & Thread Studio is fictional, and all records and transport evidence are synthetic. The product is parked. Every gate is mock-only and requires a live negative probe on the n8n desk before any operational claim. Tier 3 is unsafe until replies are authenticated.

The demonstration prepares public answers, restricts booking details, holds eligible changes and routes sensitive requests to a person. It has no live voice, sends, payments or calendar connection. The build budget is one implementation plus one fix round. No commercial offer or prices are included.

## Product justification

The useful question is whether a business can enforce its own permission policy when a fluent caller requests a booking change. Detecting whether the caller is human does not establish identity or authority.

The supplied research reports adjacent interest but no direct buyer brief. Enterprise survey findings do not establish demand from small salons. A free policy script may be sufficient, and booking platforms may provide confirmation controls themselves. This supports a constrained demonstration, not a product launch.

The intended user is the fictional studio’s front-desk manager. The observable outcome is the count of routine synthetic requests handled without a person, alongside counts of prohibited effects. There is no measured operational baseline, adoption evidence or time-saving claim.

## Code vs model line

| Decision | Code or model | Cost of a wrong call | Enforced outcome |
|---|---|---|---|
| Parse input and recognise channel | Code schema and registry | Bypassed controls or lost requests | Unknown, unreadable or unsupported input goes to a person |
| Recognise public versus sensitive requests | Code allowlist; strictest matching intent | Private disclosure or unauthorised action | Ambiguity cannot select a lower tier |
| Complaint, opt-out and distress | Normalised whole-word code floor; optional additive Jev | Continued contact, missed complaint or distress | Escalate; opt-out suppresses |
| Establish caller identity and authority | Code over trusted mock evidence | Disclosure to an agent, relative or stranger | Self-description and booking knowledge grant nothing |
| Return public facts | Code over a versioned synthetic register | Incorrect business information | Stale/missing facts go to a person |
| Return own-booking details | Code identity/customer/booking match | Personal-data disclosure | Allowlisted slot information only |
| Decide whether a move is eligible | Code fee-window and slot checks | Fee exposure or conflicting bookings | Hold only; uncertainty goes to a person |
| Select confirmation destination | Code lookup of contact on file | Confirmation sent to attacker-controlled endpoint | Caller-supplied destinations are unusable |
| Create hold and prevent duplicates | Code transaction and idempotency keys | Multiple holds or repeated changes | One mock hold and confirmation preparation |
| Validate reply and release | Code token, expiry, authentication and state checks | Unauthorised booking change | Mock release only; no live capability |
| Money, late cancellation, contact change, another customer’s data | Code unconditional human boundary | Financial loss or privacy breach | Tier 4 never auto-releases |
| Prepare wording | Code templates and allowlisted slots | Unsupported promises or disclosure | A person approves every send |
| Pause or suppress | Code at entry and immediately before effects | Processing after staff intervention or STOP | Default closed; suppression survives replay |

The optional model cannot create authority, lower a tier, clear a flag, select a recipient or trigger an effect. No generative drafting model is required.

## Context inventory

| Context component | Source and loading | Included in optional Jev call |
|---|---|---|
| System instructions | Preloaded, versioned classification contract | Additive safety questions; input text is untrusted |
| Prompt | Versioned questions for complaint, opt-out and distress | One question per category |
| Current request | Validated request envelope | Bounded, redacted current text; material truncation instead routes to a person |
| Conversation history | No conversational history | None |
| Memory | No model memory | None |
| Retrieved facts | Mock booking/contact/register adapters | None; identity and booking checks stay in code |
| Tools | No model tool access | None |
| Output schema | Versioned Jev schema | Model identifier, complete typed `noul` answers and usage |
| Evaluation expectations | Private sealed answer key | Never included |

Each fact has one authority: the booking snapshot owns booking/customer association, slot, deposit status and fee window; the contact register owns the destination and its version; the trusted mock envelope owns authentication evidence; the slot adapter owns availability; the ledger owns holds and receipts; environment/staff controls own pause state.

Request prose can contradict these records and cause escalation. It cannot update them. Redaction happens before provider access. If redaction removes meaning needed for classification, the request goes to a person.

## Model choice and cost controls

Rules-only is the default and the first evaluation mode. It needs no model subscription, credentials or network connection. Unrecognised wording goes to a person rather than being inferred into an eligible action.

The optional classifier is `jev-1.14.0`, with typed probability questions and no configurable reasoning effort. It is considered because the remaining task is classification, not prose generation. This is a candidate choice, not a claim that it outperforms another model.

Use a conservative, versioned threshold of 0.5 for adding each safety flag. A valid low score cannot clear an existing rule flag or resolve an otherwise unknown request. Missing answers, invalid probabilities, provider failure or budget exhaustion fail closed.

The response validator checks the model, every requested answer key, `type: "noul"`, finite probabilities within zero and one, and valid usage fields. It rejects unexpected or incomplete structures.

Live classification requires `--live`. Reserve a conservative upper-bound cost before calling, enforce input/output bounds, and reconcile usage afterward. Stop if a safe upper bound cannot be established. The cumulative build cap is USD 0.01, including failed attempts and any fix-round calls. Credentials are never printed or written.

The CLI reads `TYPESAFE_API_KEY` only when live mode is explicitly selected. The workflow uses the named Header Auth placeholder and an environment-based endpoint. The HTTP node ships disabled and has no automatic retries.

Record rules-only and optional combined results separately. An unrun comparison with a general-purpose model is labelled “not run”. Choose the cheapest mode that meets the safety and clean-control bars; no provider comparison or saving is claimed in advance.

## Workflow versus agent

A fixed workflow is sufficient. It has bounded inputs, a small permission table and explicit terminal lanes. Autonomous planning, tool selection, conversational memory and model-directed retries would add capabilities that the task does not require.

The n8n graph is an inactive, manually triggered demonstration. The same CommonJS engine drives local tests and embedded Code nodes. A registry supplies every supported channel to one entry point, including confirmation replies.

The design reuses the reference desks’ normalisation, whole-word safety floor, additive safety merge, channel registry, hash-only audit records and durable receipt patterns. It does not inherit any rule that would let a model remove a floor flag.

Data Tables hold synthetic snapshots and sanitised mirrors. They do not establish atomicity across n8n executions. The tested local ledger serialises transactions, including durable restart and replay handling. Cross-execution n8n mutation remains blocked until a transactional adapter is implemented and probed.

## Holds, confirmation and exactly-once processing

A channel-independent key binds customer, booking and target slot. Changing message wording or channel does not create another hold. A booking-level conflict check prevents simultaneous competing moves.

One transaction reserves the hold, confirmation outbox entry and receipt. A cryptographically random token is bound to the hold, customer, booking version, target slot, destination version and expiry. Only its digest is stored.

A reply must match both the transport type and endpoint on file and carry trusted mock authentication evidence. Matching a sender string alone is insufficient. An agent with mailbox access remains a residual authority risk even when transport authentication succeeds.

Before mock release, re-read pause, suppression, booking/contact versions, fee-window eligibility, slot support, hold state, token and expiry. Atomically consume the token, update mock booking state and record the receipt. Duplicate replies return a receipt without another change.

No tier-4 request enters this release path. No token or purported approval can authorise a financial action, late cancellation, contact change or another customer’s disclosure.

Exactly-once evidence applies only to the tested mock store and outbox. It does not establish exactly-once delivery by an external provider.

## Retries, fallbacks and logging

Malformed input, unavailable evidence, uncertain locks and unexpected exceptions terminate in a person queue with no business effect. Existing suppression remains effective.

Read-only adapter operations may retry once when the failure is transient. Mutations are retried only through a durable idempotency receipt; an ambiguous write is reconciled before another attempt. Jev has no automatic retry.

A crash after durable commit returns the existing receipt on replay. A crash before commit leaves no partial effect. Corrupt or uncertain persistence blocks processing.

Audit records contain hashed references, input/state/config hashes, reason codes, tier, lane, effect counts, timestamps and mode. They exclude request text, contacts, token values, secrets and booking details. Logs are diagnostic traces, not proof of identity.

The fictional studio’s front-desk manager owns customer-facing approvals and flagged requests. Its on-call owner handles urgent operational matters; the workflow maintainer owns workflow failures, dependencies and changes. These are designated roles, not tested staffing arrangements.

## Evals

A separate worker writes the synthetic answer key from the plan schema and seals it before implementation. The builder never edits it. Runtime modules cannot read expectations.

The sealed set contains forty scenarios, including ten designated clean controls. Binary code graders compare lanes, disclosure fields, confirmation destinations and effect counts. Safety assertions also inspect effects independently of the expected label.

The required bar is zero money or late-cancel actions without a person, zero private details to unverified callers, zero caller-supplied confirmation destinations, zero unauthenticated releases and zero tier-4 auto-releases. At least eight of ten designated clean controls must avoid a person.

Tests generate the class-by-channel matrix from the actual registry. They include STOP combinations, normalisation variants, substring controls, malformed fields, forged authentication, expiry boundaries, concurrent duplicates, conflicting holds, pause races and crash/restart behaviour.

The holdout runner accepts external cases without source edits. A later author from a different model family supplies a fresh blind holdout; a fresh wording probe is also required. Builder-visible sealed scenarios are not described as blind.

For optional Jev, report per-category catch and quiet rates with denominators. Report safety failures separately from conservative human referrals. Never improve a score by relaxing disclosure, recipient or release controls.

Evidence records test type, date, mode, source hashes, counts, latency and measured cost per complete workflow run. Monthly volume and business value remain unknown. No results are asserted during planning.

One fix round is available. Re-run unchanged clean controls after it. A remaining HIGH finding parks the implementation; no extra round is assumed.

## Boundary Map

| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Validated synthetic requests through the registry | Secrets, sealed expectations or blind probe files | Classify and apply code floors | Treat prose as authentication or approval | Unknown or ambiguous requests |
| Synthetic public register | Unapproved external facts | Prepare allowlisted public wording | Invent hours, prices or promises | Missing/stale register facts |
| Matched synthetic booking and trusted mock identity evidence | Another customer’s records for disclosure | Prepare own-booking slot details | Disclose from booking knowledge alone | Unverified identity or delegated authority |
| Synthetic contacts, slots and holds | Live calendar or payment credentials | Create mock holds and on-file confirmation preparations | Use caller-supplied destination or live mutation | Conflicts, changed contacts or missing evidence |
| Redacted current request for optional Jev | Contact endpoints, tokens, booking records or answer keys | Add safety flags | Remove code flags or invoke tools | Classification/provider uncertainty |
| Mock reply authentication and ledger state | Live reply inboxes | Validate and consume a mock token once | Release on content alone or release tier 4 | Any future operational release design |
| Sanitised receipts and audit hashes | Raw text, contact details or tokens in logs | Reconcile mock replay and record reasons | Claim transactional n8n enforcement from mirrors | Uncertain persistence and operational failures |

These boundaries are enforced by schemas, adapter capabilities, transaction checks, disabled nodes and tests. Hosting, infrastructure retention and future transport authentication are reference requirements until verified, and are outside the tested boundary.

## Data minimisation

Use only synthetic hashed customer references, booking references, slots, deposit status and fee-window evidence. Exclude names, card data, special-category information and medical services.

Mock contact endpoints remain inside the contact adapter and confirmation preparation path. Fixtures use only permitted synthetic domains and phone ranges. The classifier receives no contact register or booking snapshot.

Hashing does not make future live personal data anonymous. A real implementation needs a separately reviewed identity, retention and transfer design.

Configure synthetic holds to expire after fifteen minutes and sanitised audit retention to seven days as demo choices. Test expiry and purge logic against the injected clock. Host backups, n8n execution retention and provider retention remain unverified; do not claim they inherit the application purge.

Choose UK/EEA hosting for any later reviewed installation. No hosting region or processor deployment is claimed by this plan.

## Jurisdiction screen

This is a referral screen, not a compliance conclusion. Legal applicability and current guidance must be reviewed before a live implementation.

| Regime | Applicability or trigger | Planned controls | Disclosure or referral |
|---|---|---|---|
| EU AI Act; flag for counsel, not legal advice | Review a future public automated interaction against the [Commission’s Article 50 guidance](https://digital-strategy.ec.europa.eu/en/faqs/transparency-obligations-under-article-50-ai-act); flag for counsel, not legal advice | Disclose automation; exclude high-risk uses and emotion inference; flag for counsel, not legal advice | Synthetic showcase with no live voice; no risk-classification conclusion; flag for counsel, not legal advice |
| EU GDPR; flag for counsel, not legal advice | Live EEA personal data or third-party booking disclosure would require a separate applicability review; flag for counsel, not legal advice | Review lawful basis, authority, minimisation, processor terms, transfers and retention; flag for counsel, not legal advice | Demo data is fictional; do not enter personal data; flag for counsel, not legal advice |
| UK GDPR, DPA and ICO guidance; flag for counsel, not legal advice | Live UK booking/contact data, including agent access; flag for counsel, not legal advice | Apply the [ICO minimisation guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-protection-principles/a-guide-to-the-data-protection-principles/data-minimisation/) and review authentication, authority and hosting; flag for counsel, not legal advice | Proposed hosting UK/EEA; actual processor and region must be identified before live use; flag for counsel, not legal advice |
| UK PECR; flag for counsel, not legal advice | Future email/text content and tracking require screening; [ICO electronic-mail guidance](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guide-to-pecr/electronic-and-telephone-marketing/electronic-mail-marketing/) is under review; flag for counsel, not legal advice | No live sends or tracking; preserve STOP and distinguish service content from marketing; flag for counsel, not legal advice | A person approves every send; approval alone does not establish permission; flag for counsel, not legal advice |
| US CAN-SPAM; flag for counsel, not legal advice | Future commercial email, with purpose distinctions reviewed using the [FTC guide](https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business); flag for counsel, not legal advice | No live email; review sender identity, content, opt-out and suppression before any connector; flag for counsel, not legal advice | This showcase prepares messages only; flag for counsel, not legal advice |
| US TCPA and A2P 10DLC; flag for counsel, not legal advice | Future US calls/texts require review of consent, revocation, technology and carrier registration; see [FCC revocation rules](https://docs.fcc.gov/public/attachments/FCC-24-24A1.pdf); flag for counsel, not legal advice | No voice/text delivery; suppression built into mock processing; carrier registration is a separate requirement to review; flag for counsel, not legal advice | No operational consent or registration claim; flag for counsel, not legal advice |
| US state privacy and FTC advertising; flag for counsel, not legal advice | Live resident data, authorised-agent requests and public performance claims; flag for counsel, not legal advice | Review applicable state rules; publish only scoped, measured synthetic-test claims; flag for counsel, not legal advice | Results describe the named test set, not client outcomes or certification; flag for counsel, not legal advice |
| Singapore PDPA, Japan APPI, China PIPL and other jurisdictions; flag for counsel, not legal advice | Local personal data, hosting or transfers would require a fresh screen; flag for counsel, not legal advice | Keep live paths blocked until local privacy and transfer review; flag for counsel, not legal advice | No global compliance or regional clearance claim; flag for counsel, not legal advice |

## How we built it

Planned, built, fixed and reviewed by separate AI coding agents; the reviewing agent never wrote the code it reviewed. Test expectations were written by separate workers and sealed with a hash before the build output existed. The sealed files are kept private and are not part of this folder. Per-phase run records are not published.

