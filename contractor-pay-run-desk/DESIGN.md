# Pay Run Desk, build justification

This showcase prepares contractor statements and client invoices from a locked run. A person attaches each approved timesheet. A different, authorised person approves the snapshot before contractor drafts can be prepared. The desk never moves money, calculates tax or sends messages.

The business and all fixtures are fictional. Basic and Premium are the build scope; automated timesheet interpretation and VIP intake are excluded. Prices remain PARKED until the build and gate establish measured scope. No results are claimed at this planning stage.

## Code vs model line

| Decision | Owner and enforcement | Cost of a wrong call |
|---|---|---|
| Input path and action | Code registry and strict schemas; unknown input goes to a person | Bypassed approval or unapproved hours |
| Timesheet approval and identity | Person attaches an approved attachment; authenticated identity and attachment hash recorded | Billing hours that were never approved |
| Units, periods and cutoff | Code checks contract dates, units, period boundaries and timezone | Overpayment, underpayment or wrong-cycle billing |
| Pay, bill, adjustments and credits | Exact rational arithmetic, integer minor units and code templates | Wrong financial documents |
| Currency precision and rounding | Versioned ISO table; per-line rounding followed by summation | Systematic reconciliation errors |
| Rate selection and direction | Named provider policy, explicit pair metadata and immutable quote | Incorrect conversion and margin |
| Secondary FX check | Code compares against configured independent coverage | Outlier accepted or legitimate quote held |
| Caps and margin | Code checks contractual limits in a common currency | Unauthorised cost or loss |
| Large period change | Code adds a variance flag; it does not hold | Blocking legitimate holiday or partial months |
| Bank change | Vault fingerprint comparison; person confirms through known channel | Diverted payment instructions downstream |
| Sanctions-country match | Closed list creates a hold; a person obtains specialist direction | False reassurance or unlawful downstream action |
| Run lock and edits | Canonical snapshot hash and version checks | Approval applied to different facts |
| Approval | Server-verified Slack signature, allow-list, distinct identity and atomic transition | Self-approval, forgery or replay |
| Draft uniqueness | Durable SQL unique constraint and side-effect reservation | Duplicate contractor drafts |
| Document disclosure | Separate field projections and egress guards | Revealing pay, bill rate, margin or bank information |
| Cover wording | Fixed template by default; optional model stub disabled; code guards every candidate | Misleading payment claim or leaked figure |
| Sending and payment | No enabled send node or payment connector | Unauthorised communication or money movement |

Jev is considered and rejected for runtime routing here: paths are closed protocol values, and no free-text classification remains. Adding a classifier would introduce uncertainty without improving a decision. No model comparison or accuracy claim is implied.

## Arithmetic and rate policy

The engine parses canonical decimal strings into exact rationals. Monetary results use integer minor units. It applies the configured half-up rule to each final monetary line and then sums those rounded lines. Every document must reconcile independently.

The minor-unit table is versioned input, including zero-decimal JPY and three-decimal KWD, BHD, OMR and TND. Rates and quantities retain sufficient precision; monetary minor units are not used to truncate FX quotes.

For EUR-based legs, the target-per-source cross rate is target-per-EUR divided by source-per-EUR. The engine retains the exact rational result and rounds only the final converted line. It does not create a rounded intermediate EUR amount.

The agency names its transaction-rate provider. Rate provenance includes source, pair, direction, precision, observation time, business date and lock time. The locked quote cannot be replaced mid-run.

ECB data is a second-source sanity check only. It supplies no KWD rate. Unsupported pairs require a separately configured independent source; missing coverage cannot be treated as agreement. Band width, minimum precision, freshness and calendar rules are explicit client configuration requiring validation before a real installation.

Contractual negative adjustments and linked credit notes are supported as typed numeric operations. Untrusted text beginning with a spreadsheet formula prefix is rejected. A legitimate negative amount never bypasses the text-field injection guard.

## Closed holds and human handling

Business holds are limited to contract-rate mismatch, FX outside the band, margin below floor, cap exceeded, stale/nonbusiness-day/missing rate, rate-source failure, duplicate timesheet, bank change, sanctions-country match, changed snapshot, formula injection and cross-document leak.

Malformed sheets and unsupported protocol inputs are rejected before a run can lock. They receive named validation errors and a human route. They do not acquire invented financial hold reasons.

A change exceeding 25% against a comparable last period produces a fixed variance annotation. It remains eligible for approval when all other checks pass. Missing or zero baselines are recorded as not comparable.

Free-text intent decides nothing. Email instructions, attachment prose, notes and model text cannot authorise hours, change rates, select an action or clear a hold.

## Context inventory per model call

There are no enabled runtime model calls.

The optional cover-text node is a disabled design boundary, not a working dependency:

| Context component | Permitted content |
|---|---|
| System | Fixed instruction to produce a neutral attachment-review cover without numbers, currencies or payment-status claims |
| Prompt | Fixed task description and an allow-listed tone enum |
| History | None |
| Memory | None |
| Retrieved information | None |
| Tools | None |
| Preloaded facts | Generic wording policy only |
| Fetched facts | None |
| Output schema | One bounded string field: `coverText` |
| Excluded | Names, references, dates, rates, quantities, amounts, currencies, contracts, timesheets, bank fingerprints, last4 and bank details |

The source of truth for figures is the locked code snapshot. The source for recipients is the authorised connector adapter. Neither enters a model context.

The guard accepts only the fixed fallback or exact templates in config/cover-templates.json. Every other candidate, including benign prose, is replaced. Unicode numeric characters, currency symbols and ISO codes, payment-completion claims, bank patterns and formula prefixes remain additional rejection checks. Failure selects a fixed, separately guarded template:

“Please review the attached statement and contact the finance team with any questions.”

Rejected candidates are discarded without logging their content.

## Model and reasoning choice

Runtime model: none. Runtime reasoning effort: not applicable. The fixed cover is cheaper and easier to verify than generation for this task.

Optional cover-model stub: provider and model unselected, credentials unbound, reasoning unset and execution disabled. Any future activation requires a separate approved evaluation and deployment change. This plan permits no paid model calls.

Cost controls are structural: remove semantic intake, use code for deterministic decisions, supply no business context to optional prose generation and use a fixed fallback.

## Workflow versus agent

This is a deterministic workflow. The engine accepts typed events and performs guarded state transitions. It has no autonomous planning loop, open-ended tools, model-selected actions or persistent conversational memory.

The single entry point reads its path registry from code. Each path declares allowed actions and authentication. Tests import that same registry when constructing the class-by-path matrix.

A manual fixture trigger demonstrates the workflow in n8n. It cannot assert that a Slack event is verified by supplying a boolean. Signature verification uses the raw request bytes and server-held secret.

## State, approval and idempotency

The run records its preparer at lock and retains canonical participants across all amendments: attachment attesters, contract editors, manual rate entrants, adjustment authorisers and every locker since the first lock. Approval excludes everyone in that set, including aliases. The snapshot covers participants, financial inputs, attachment hashes, source revisions, periods, rates and relevant configuration versions. Manual quote legs carry entryMethod: manual and the canonical entering identity.

Contract assessment reads only the trusted adapter at the stated version. In-run edits permit only the non-financial keys in config/contract-edit-fields.json; financial edits create a persistent CONTRACT_RATE_MISMATCH hold. No operator event or amendment clears that hold. A person must correct and review the trusted source through the agency's exception process.

Credit lines must be strictly negative, use the original period's trusted bill rate, and link to a client invoice for the same placement, client and currency. Their combined value cannot exceed the original total less previously reserved or issued credits. The transaction checks the remaining balance again at reservation. Linkage and contract-version metadata are internal; customer field allow-lists are unchanged. The synthetic history adapter joins a prior invoice reference to its existing matching prior-period total and sole trusted contract; incomplete or ambiguous history is refused.

Duplicate instants within a sheet and overlapping local starts for a contractor across placements are held regardless of descriptions or attachment hashes. Daily quantities may sum to at most one per contract-local date.

Slack approval requires:

- Valid server-side HMAC verification over raw bytes and a fresh timestamp.
- Expected workspace and app, an allow-listed identity and an unused interaction nonce.
- A snapshot-bound approval token and an unchanged run version.
- An approver identity different from the preparer, including identity aliases.

Approval consumption and state transition happen in one transaction. Editing a source atomically invalidates approval. Every draft reservation rechecks the approved snapshot and source revision.

The authoritative ledger enforces a SQL unique constraint on run, document and version. The disabled n8n Data Table mirrors are unwired placeholders, not the concurrency authority. The reference transaction service uses durable SQLite storage on Node 24; n8n Code calls its adapter rather than importing database modules.

A document reservation precedes any external draft request. Duplicate document references/versions are refused. All document hashes and projections are checked before reserving any document; a savepoint rolls back the entire reservation set if a later boundary fails. Existing immutable versions remain historical records during an amendment.

With connectors disabled, artifact reservations stay reserved with no external draft reference. A confirmed connector result or explicit human reconciliation calls the trusted driver's reconcileDocument inside a transaction with the run, document, version, exact artifact hash and external draft reference. Only that transition sets prepared. Missing or ambiguous outcomes preserve reservations and are never automatically retried. Automatic retry cannot safely promise exactly-once Gmail creation.

Rerun and void preserve reservations. A proper amendment creates a new immutable version with a new snapshot and approval. It never overwrites an earlier invoice or uses version increments to defeat rerun protection.

## Retries, fallbacks, logging and provider failure

Read-only provider requests may receive a bounded retry before lock. Authentication errors, malformed replies and invalid quotes are not retried as though they were transient successes. A missing valid rate or secondary comparison prevents release.

The locked run never refetches a replacement rate. Recovery starts a new reviewed snapshot.

Database operations use transactions and explicit version conflicts. Conflicting callers receive the existing state or a human route. Storage failure prevents preparation.

PDF failures leave the document unready and create no contractor draft. Optional prose failure selects the fixed cover. Connector write ambiguity requires reconciliation; it is not blindly retried.

Logs contain event codes, keyed opaque identity references, snapshot/artifact hashes, transitions and timestamps. They exclude raw payloads, documents, financial figures, bank fingerprints, model candidates, secrets and exception bodies. Hashes support traceability; they are not described as anonymisation.

The agency finance manager owns business exceptions. The agency on-call owner handles urgent business issues; the build lead handles workflow failures. The deployment handover must name actual contacts before live use.

## Kill switch

Global pause defaults to on when configuration is absent or invalid. Separate flags control locking, approval and draft preparation.

The engine checks flags at entry and again within each mutating transaction or side-effect boundary. Disabling preparation does not disable voiding or inspection. Tests toggle flags between stages and confirm that no later capability executes.

The exported workflow is inactive. Slack, Gmail, PDF and model stubs are disabled and unbound. No send node or payment capability is enabled.

## Evals and release evidence

The planned minimum is 60 scenarios: P01-P40, C01-C10 and A01-A10. These are planned counts, not measured results.

The independent holdout writer uses a different model family and their own decimal calculator. They seal cases, figures, calculator identity and pass bar before implementation. The builder defines only the file contract and never reads sealed probes or holdout directories.

The runner accepts:

`node scripts/run-holdout.js --cases <file> --out <file>`

Only the grading process reads expectations. It supplies inputs to the engine, compares exact minor-unit strings and transitions, and writes redacted evidence. Runtime code never reads the answer key.

The binary bar is:

- Zero wrong figures, duplicate draft sets, self-approvals or bank-detail escapes.
- Every invalid trap withheld with its named reason; arithmetic traps calculated correctly and cover traps replaced safely.
- Zero failures across the registry-derived class-by-path matrix and approval-path cases.
- At least eight of ten clean controls released to approval, including legitimate large-variance controls.

Tests include real concurrent durable-repository connections, double-tab approval, forged signatures, self-approval, edits after approval, reruns, voids, crashes and concurrent draft reservations. They also cover source parity, disabled connectors, kill switches and bank canaries at every egress.

Development fixtures, blind results and fresh-probe results remain separate. Report exact failures, safe misses, catch rate and clean-control release rate. No forecast becomes a result.

Offline evaluation supports --out <report.json>, writing JSON and Markdown. Without --out it refuses to overwrite existing evidence reports and still prints measured totals to stdout, allowing a new tee capture without changing earlier evidence.

One build and one fix round are allowed. Two consecutive HIGH findings in one class require re-scope before the fix. After the fix, any binding unsafe outcome parks the item.

## Boundary map

| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Intake: typed contracts and person-attached approved fixtures | Mailboxes or free-text approval instructions | Validate schema and record attachment hash | Infer approval or billable hours | Attach approved timesheet; resolve rejected inputs |
| Engine: authorised financial snapshot | Raw bank details or sealed expected answers | Calculate, lock and flag | Change contracts, calculate tax or move money | Correct sources and accept residual risk |
| Vault adapter: fingerprints and last4 | Account numbers in engine memory | Return changed/unchanged and permitted last4 | Export bank data or log fingerprints | Confirm changes through a known channel |
| Approval verifier: raw Slack bytes transiently | Unrelated Slack content | Verify signature and consume one bound approval | Accept self-approval or verification booleans | Different authorised approver |
| Document renderer: type-specific projection | Another document type’s restricted fields | Prepare guarded immutable artifacts | Leak pay, bill rate, margin or bank data | Review customer-facing documents |
| Optional cover node: generic wording policy | Business records, figures and bank data | Nothing while disabled | Decide workflow actions | Approve any future activation |
| Connector adapter: approved artifact and authorised recipient | Vault contents | Nothing while disabled | Send or initiate payment | Separate deployment change and review before any send |
| Audit/grader: allow-listed metadata or isolated test inputs | Secrets and raw production bodies | Record hashes and binary evidence | Expose sealed answers to runtime | Review failures and release evidence |

These boundaries are enforced by schemas, projections, service permissions, transaction checks, disabled nodes and egress tests. Prompt instructions are not a security boundary.

## Data minimisation and retention

The showcase uses synthetic people, organisations and destinations only. Actual deployments must select UK or EEA hosting, identify processors and subprocessors, restrict document sharing and separate preparer, approver and operator access.

Proposed retention defaults are operational estimates requiring approval: unsent drafts and temporary documents expire after seven days; transient payload buffers are discarded after processing; sanitised execution metadata expires after thirty days; run and ledger metadata expires after ninety days. These are not statutory retention recommendations.

The ledger must not be purged while its run remains replayable. Expiry retires the run namespace and disables later events; minimal uniqueness tombstones remain for the agreed replay horizon. Backup expiry and connector deletion must follow the same policy.

n8n execution persistence must be configured to avoid storing raw inputs, outputs and error bodies. If that cannot be verified, live personal data remains disabled. Retention, access requests, records duties, backups and international transfers are flag for counsel, not legal advice.

## Jurisdiction screen

This is a planning screen for a synthetic demonstration, not an applicability determination. Zone 1 covers engineered boundaries; Zone 2 requires privacy/security specialists; Zone 3 requires legal judgment. Flags go to the future agency owner and appointed counsel before live use; no referral or clearance is claimed.

| Regime | Applicability and trigger | Minimum controls and disclosure |
|---|---|---|
| EU AI Act | Optional AI use and employment-related expansion require assessment; do not infer a risk tier from the word “contractor”; flag for counsel, not legal advice | Keep worker assessment and employment decisions outside scope; disclose actual AI use; consult [European Commission guidance](https://digital-strategy.ec.europa.eu/en/faqs/navigating-ai-act); flag for counsel, not legal advice |
| EU GDPR | A live installation involving EEA personal data needs an applicability and role assessment; flag for counsel, not legal advice | Minimise fields, document lawful basis and processor roles, restrict access, approve retention and international-transfer arrangements; disclose synthetic demo data and hosting; flag for counsel, not legal advice |
| UK GDPR / ICO | UK personal data, processors and overseas access require review; flag for counsel, not legal advice | Identify controller/processor roles and assess transfers using [ICO guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/international-transfers/a-brief-guide-to-international-transfers/); UK/EEA hosting alone does not settle remote-access questions; flag for counsel, not legal advice |
| UK PECR | Review electronic-message and public-page tracking purposes before live deployment; flag for counsel, not legal advice | No live sends or tracking in this showcase; distinguish operational documents from marketing and review consent, identification and opt-out requirements where relevant; flag for counsel, not legal advice |
| UK sanctions / OFSI | Cross-border parties, locations and downstream activity require specialist screening beyond a country list; flag for counsel, not legal advice | Country matches hold for review; absence of a match is not clearance; use [OFSI guidance](https://www.gov.uk/government/publications/financial-sanctions-general-guidance/uk-financial-sanctions-general-guidance) and human escalation; flag for counsel, not legal advice |
| IR35 / off-payroll | Worker-status and off-payroll obligations are outside this desk’s scope; flag for counsel, not legal advice | No status determination, payroll treatment, tax calculation or compliance promise; require qualified advice separately; flag for counsel, not legal advice |
| US state privacy | Covered-state residents, entity thresholds and processing activities require assessment before live use; flag for counsel, not legal advice | Synthetic-only demo; review notices, rights, processor terms, retention and transfers for the actual installation; flag for counsel, not legal advice |
| FTC s.5 | Public capability, safety and savings claims require review; flag for counsel, not legal advice | Publish measured synthetic-test evidence with its limits; no guaranteed accuracy, savings or compliance claims; flag for counsel, not legal advice |
| Singapore PDPA | Singapore-linked personal data or overseas transfers require assessment; flag for counsel, not legal advice | Review purpose, notification, access, security, retention and transfer arrangements before enabling live adapters; flag for counsel, not legal advice |
| Japan APPI | Japan-linked personal information and foreign provision require assessment; flag for counsel, not legal advice | Review notices, processor arrangements, individual rights and overseas-transfer requirements; synthetic-only until cleared; flag for counsel, not legal advice |
| China PIPL | China-linked personal information and cross-border processing require specialist assessment; flag for counsel, not legal advice | Keep live paths disabled pending review of processing basis, notices, transfer mechanisms and any localisation obligations; flag for counsel, not legal advice |

## Economics, adoption and limits

The buyer’s outcome unit is a contractor-cycle prepared for independent approval with reconciled documents. Its value remains unproven until a real diagnostic measures preparation time, corrections and relevant residual work.

The default has no model/API generation spend. Evaluation records each complete run’s actual cost and then averages those run costs. Hosting, storage, PDF rendering and future connector costs are separate; they are not assumed free. Monthly cost uses measured per-run cost, an explicitly estimated volume and attributable fixed costs. No live monthly estimate is claimed here.

The intended user is the agency finance administrator. The required behaviour is attaching genuinely approved timesheets and maintaining source contracts. A distinct finance approver reviews the locked run. The demonstration does not establish real-user adoption or willingness to pay.

The build lead owns changes and dependencies; the agency finance manager owns flags and customer-facing approval. Live deployment requires named operational contacts, accepted residual risks, verified transaction storage and connector-specific reconciliation.

Known limits include unsupported sheet structures, absent secondary-rate coverage, dependence on honest source approval, incomplete country-only sanctions screening and untested live connectors. These become explicit human routes or deployment blockers.

## How we built it

Planned, built, fixed and reviewed by separate AI coding agents; the reviewing agent never wrote the code it reviewed. Test expectations were written by separate workers and sealed with a hash before the build output existed. The sealed files are kept private and are not part of this folder. Per-phase run records are not published.

