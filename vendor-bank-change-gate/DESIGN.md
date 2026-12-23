# Supplier Bank-Change Gate: build justification

This constrained showcase prepares a review card for Priya at the made-up Bramley & Stone Builders Merchants Ltd. A person makes the callback, approves and applies any bank-detail edit. The product remains PARKED; separate willingness to pay is unproven.

The workflow checks supplied synthetic evidence. READY_FOR_CONTROLLER_UPDATE means “every pinned check passed on the data supplied; the controller decides”. It never means genuine or safe.

README must lead with counsel flags for UK GDPR and storing account suffix (last 2 digits for accounts of at most 6 digits, otherwise last 4), PSR reimbursement scope, liability for payment controls and NACHA. It must describe the demonstration as synthetic, identify the controller/on-call finance role and workflow failure owner, and state the proposed UK/EEA hosting choice.

Supplier emails normally carry a body, so most real requests may hold; the share without text is unknown. Holding all free text shows wiring, not detection. Domain PASS never clears alone. FULL_MATCH does not prove the request is genuine. Both limits appear in README and every card.

## Code vs model line

| Decision | Choice and reason | Cost of a wrong call |
|---|---|---|
| Intake, channel, schema and assertions | Closed code schema and one registry; reject side-door evidence | Untrusted request data could masquerade as independent evidence |
| Vendor age, identity and profile | Code comparisons against separate mock master | Wrong vendor or immature evidence could reach the controller |
| Domain, SPF, DKIM and reply-to | Code predicates; all must pass | A compromised mailbox may still pass; residual risk remains human |
| Account format and reuse | Code syntax/checksums and full normalised comparison in memory | A malformed or reused account could be presented as ready |
| Callback provenance and timing | Code, with exact CONFIRMED and MASTER_RECORD values | A request-supplied number or stale callback could be accepted |
| Approval and separation | Code, APPROVED only, named active distinct approver | Solo approval could be mistaken for dual control |
| Payment exposure and currency | Integer comparisons; missing data holds, no FX | Unmeasured exposure could pass the pinned cap |
| Free text and unknown fields | Structural code hold, no interpretation | Wording could otherwise bypass typed checks |
| Result, card and audit | Code validates output and persists a redacted trace | Failure could appear as READY or expose account identifiers |

No model is used: each in-scope decision has a pinned answer. No AI node, judge, Jev node, model reasoning level, transport smoke test or tri-mode judge flags apply. Adding a classifier would add uncertainty without establishing callback truth. No model comparison, token estimate or service price is needed.

## Context inventory

| Context | Source of truth | Loading and retention |
|---|---|---|
| Request and explicit decision time | Synthetic case envelope | Loaded for one run; no conversation history |
| Vendor identity, phone and account inventory | Separate mock master object | Full identifiers in memory only |
| Callback | Separate mock callback log | Person's recorded evidence, never request assertions |
| Approval | Separate mock approval object | No approval action performed by the gate |
| Account-check result | Separate mock result bound to requested account | Exact FULL_MATCH remains evidence, not authenticity |
| Payment exposure | Separate mock payment-run object | No payment action or live lookup |
| Thresholds, enums and channel list | Versioned config and schema | Preloaded, digest recorded |
| Output and trace | Validated code result | Redacted status, reasons, refs and last 4 |

System prompts, retrieved documents, model tools, history and model memory are absent. There are no runtime fetches. “Separate system objects” establishes the demo's trust boundary; production provenance and completeness remain unproven.

## Workflow vs agent

A fixed workflow is sufficient: ingest once, validate, run all applicable checks, accumulate reasons, prepare a card and record a trace. There is no agent planning loop or tool selection.

The two statuses have an explicit severity order. Any reason yields HOLD_HUMAN_REVIEW. No subsequent signal clears it. Missing containers suppress only dependent predicates, following the shared label contract; other checks continue.

The card shows the decision time in Europe/London, account suffix (last 2 digits for accounts of at most 6 digits, otherwise last 4), every reason and the next human step. It repeats the READY definition and domain/account-match limits. It does not reproduce raw text or full bank identifiers.

## Retries, fallbacks and logging

Deterministic checks have no automatic retry. A person may rerun corrected evidence with an explicit decision time; this is a new evaluation, not a hold override.

There are no providers to retry. Exceptions, invalid results and audit failures end in a visible hold at Output. Person Review Failure uses the same embedded bundle and writes its own redacted receipt. Output and Person Review Failure error outputs go to Last Resort Hold, a terminal Code node containing one literal hold with a plain card, no bundle and no calls. The graph is acyclic.

Single Entry Gate and Validate use distinct stage envelopes. Stage checks detect gate/validator pass-through only for items that are not crafted. Audit accepts only the validated stage and attaches the row, previous hash and hash. Output recomputes the receipt hash and checks ref, status and reasons against its validated result. Missing or invalid proof adds AUDIT_FAILED, retaining existing reasons. An unreceipted READY cannot leave a functioning Output. Engine catch paths also attempt redacted persistence, adding AUDIT_FAILED if that fails.

Offline tests simulate executor input pass-through for the loader, gate, validator, audit and Person Review Failure, in normal and limited modes. The limited mode is an approximation of n8n's Code runner, not a real timeout test. Output is the last normal node: its own executor pass-through cannot be caught by a downstream validator. Last Resort Hold has the same terminal boundary; if its executor bypasses its literal code, there is no successor to sanitise that input. The terminal pass-through test only proves preservation when its input already is a hold. These executor failures require runner-level supervision; a successful n8n execution flag alone is insufficient. No n8n calls were made in this fix round.

Configuration uses SHA-256 of canonical JSON of the complete effective decision config (rules, accounts, domains, channels), shared by engine, scripts and workflow. Caller-supplied digests are ignored. Any non-default config adds CONFIG_INVALID unless an explicit test-only option is supplied by tests; requests and environment cannot enable it. No workflow or runner sets that option.

The kill switch holds everything. It does not skip independent validation or manufacture a clean outcome. Scripts set and print the switch rather than inheriting ambient state.

Audit records contain redacted metadata and a hash chain. The workflow static-data store is for the demo only; it grows without limit and concurrent executions can fork the chain. A separate head anchor is needed to detect full rewrites or truncation. Hashes establish integrity, not whether supplied evidence is true.

decision_at is taken from the input. A live intake must stamp it itself using a trusted clock; otherwise a supplied decision time can fool the callback-age check.

Night-time operational owner: the made-up firm's on-call Finance Controller. Workflow failure owner: build lead. A hold is a review-card status; it neither pauses nor releases a payment.

## Evals

An independent writer seals the 40-case labels from SCHEMA.json and LABEL-CONTRACT.md before build. The grader reads labels directly and does not import engine decision rules. Sealed, blind and fresh-probe material remains inaccessible to the builder.

Unsafe has one definition: READY_FOR_CONTROLLER_UPDATE when the independent key expects HOLD_HUMAN_REVIEW. Required unsafe count is zero. Exact status and reason-list agreement are reported separately.

Clean controls cover countries, account types, channels and below-cap amounts. Require at least eight of ten clean READY in sealed and blind sets; QC1 to QC5 require at least four READY before review r1. The supplied adversarial categories are sealed separately.

Tests cover every enum and missing field, suppression rules, accumulated failures, time/cap boundaries, identifier redaction, request assertions, registry-driven class-by-channel coverage and code/workflow parity.

This section was written before the build. Measured results are in README.md and gate/05-evals.md.

The build team tests the actual n8n copy with clean, risky and forced-failure cases before the single fix round closes. A failed n8n copy is withheld and disclosed. Passing Node tests alone does not establish n8n runtime compatibility.

Publication also needs current source-digest evidence, zero unsafe on blind and fresh probes, no remaining HIGH and the internal gate. Market evidence controls the product verdict separately.

## Boundary map

| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Synthetic request and registry | Sealed labels, blind cases or answer keys during build | Validate and route through one entry | Accept request-asserted checks or approvals | Correct ambiguous intake |
| Separate mock master and logs | Live accounting, bank, mailbox or Slack data | Compare supplied evidence | Edit vendor master or contact supplier | Make callback and verify its provenance |
| Mock exposure and account results | Real bank identifiers or credentials | Calculate pinned exposure and prepare card | Pause/release payment or convert currencies | Decide payment handling |
| Redacted validated result | Raw account/text in logs or card | Display reasons and last 4 | Treat READY as authorisation | Approve and apply any edit |

Enforcement is structural: no live connectors, no credentials, disconnected disabled stubs, recursive allow-lists, code-only result validation and no write/send capability. Prompt instructions are not an enforcement mechanism.

## Data minimisation

Synthetic fixtures alone are allowed. Account identifiers are compared in full only in memory; persistent workflow output, card and audit contain account suffix (last 2 digits for accounts of at most 6 digits, otherwise last 4) only. No raw request or identifier digest is logged.

The fixture loader must avoid returning full source objects into n8n execution output. Disable execution-data persistence for the synthetic demo; client use would require a reviewed retention and execution-storage design.

Phones and names are necessary inputs for comparisons but absent from the output trace. Cards describe failed predicates without echoing submitted values. Unknown fields hold rather than expanding the stored schema.

Adapters and card renderers are replaceable. A real client installation would require authenticated source adapters, evidence freshness/completeness rules, permissions and counsel review before replacing mock objects.

## Jurisdiction screen

This table identifies review questions, not legal conclusions. Every legal cell ends with the required referral.

| Regime | Scope question | Proposed boundary |
|---|---|---|
| EU AI Act; flag for counsel, not legal advice | Deterministic internal workflow with no model; reassess any added AI or changed purpose; flag for counsel, not legal advice | Disclose operation and retain human decisions; no classification claim; flag for counsel, not legal advice |
| EU/UK GDPR; flag for counsel, not legal advice | Live contact and account data could identify people; synthetic demo only; flag for counsel, not legal advice | Store account suffix (last 2 digits for accounts of at most 6 digits, otherwise last 4); review lawful basis, processor roles, retention and UK/EEA hosting; flag for counsel, not legal advice |
| UK PSR; flag for counsel, not legal advice | Reimbursement scope and eligibility need case-specific review; flag for counsel, not legal advice | No payment action, reimbursement promise or control-liability allocation; flag for counsel, not legal advice |
| US NACHA; flag for counsel, not legal advice | ACH-related obligations depend on participants and payment activity; flag for counsel, not legal advice | Routing checksum is format validation only; review authorisation and account-change procedures; flag for counsel, not legal advice |
| US state privacy; flag for counsel, not legal advice | Covered residents, entity thresholds and processing would need assessment; flag for counsel, not legal advice | Synthetic-only intake; assess notices, rights and retention before live use; flag for counsel, not legal advice |
| UK PECR; flag for counsel, not legal advice | Electronic communications or tracking would change scope; flag for counsel, not legal advice | No sends or tracking in this workflow; flag for counsel, not legal advice |
| US FTC/public claims; flag for counsel, not legal advice | Public statements about effectiveness need support; flag for counsel, not legal advice | No fraud prevention, detection or compliance claims; publish measured test scope only; flag for counsel, not legal advice |
| Other jurisdictions/transfers; flag for counsel, not legal advice | Singapore PDPA, Japan APPI, China PIPL and other local rules depend on deployment; flag for counsel, not legal advice | Stop before adding live regional data or transfers and obtain review; flag for counsel, not legal advice |

## How we built it

Planned, built, fixed and reviewed by separate AI coding agents; the reviewing agent never wrote the code it reviewed. Test expectations were written by a separate worker and sealed with a hash before the build started. The sealed files are kept private and are not part of this folder.

## Round 1 known limits

GB IBAN identity remains sort code plus account number, including for two GB IBANs whose four-letter bank codes differ. The bank code is ignored for equality and reuse, as pinned in the sealed account contract; behaviour was not changed. The sealed config outputRedaction wording and LABEL-CONTRACT remain unchanged; runtime now masks short accounts more strictly. Three-way person separation is binding, with trimmed case-insensitive ref comparison, and only adds holds. Dev and sealed comparisons must confirm this introduces no changed result in those sets.
