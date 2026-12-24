# Month-End Journal Gate: build justification

Xero requires a narration on every manual journal, so in a Xero shop most real journals may hold. The share without text is unknown. Holding all text shows wiring, not detection.

This is not accounting, audit, tax or legal advice. It makes no SOX, FRC, ISA or HMRC compliance claim and is not fraud prevention. It checks fields on file, not whether evidence is genuine or supports an amount.

The fictional business is Alder & Finch Engineering Ltd. Tom, the fictional assistant accountant, supplies a journal; Hannah, the fictional controller, reviews its card and decides whether to post it herself. Every journal requires that human decision, including READY journals.

## Build justification

The approved work is a small synthetic showcase. The commercial product remains PARKED: practitioner discussions establish review concerns, but the supplied need-check records no buyer briefs, and existing journal approval products weaken the standalone proposition. No financial benefit, adoption rate or real-world release rate has been established.

The useful demonstration is a single, deterministic intake boundary with visible reasons, independent expected labels and a human posting step. It demonstrates pinned checks on supplied data. It does not demonstrate accounting correctness or readiness for a live installation.

There is no AI, model call, or judge node. The pitch’s optional tagging feature is dropped. There is no transport smoke test, judge timeout, judge credential, simulated judge mode or model fallback.

## Code vs model

| Decision | Implementation | Cost of a wrong call | Why no model |
|---|---|---|---|
| Recognise channel and schema | Closed registry and recursive key validation | An unchecked route or hidden field could bypass checks | Exact membership and structure have one specified answer |
| Validate amounts and balance | Safe-integer validation, exact integer totals | A controller could receive a misleading release card | Arithmetic must be reproducible |
| Check dates, periods and locks | Explicit decision_at, London calendar conversion and inclusive/exclusive comparisons | A closed, locked or future-period journal could appear ready | Boundaries are pinned rules |
| Resolve accounts | Separate COA snapshot and closed eligibility fields | A restricted or control account could pass unchecked | Exact lookup and flags require no interpretation |
| Check evidence fields | ATTACHED-only status, reference syntax and version binding | Missing or stale support could be overlooked | Code can check recorded fields; authenticity stays with a person |
| Check roles and sign-offs | ASCII IDs, normalised pairwise comparisons, APPROVED-only status, times and version | Self-approval or stale approval could appear valid | Deterministic checks are auditable; identity authenticity is outside the demo |
| Apply cap and second sign-off | Compare total debits with pinned synthetic cap | Required extra review could be omitted | Threshold and equality semantics are exact |
| Check duplicates and currency | Fresh supplied register; GBP-only release | Duplicate or unsupported-currency journal could pass | No conversion or probabilistic matching is authorised |
| Check reversal/intercompany | Closed flags, date rules and configured entity list | An unsupported reversal or entity pair could pass | Small, explicit predicates cover the permitted shape |
| Handle prose and submitted clearance | Structural text hold; ignore asserted clearance and hold its presence | A narrative could be treated as instruction or approval | All non-blank prose holds; no interpretation is attempted |
| Accumulate status and render card | Code-owned reasons, maximum severity and fixed templates | A later signal could erase a hold | A model cannot clear or alter any decision |
| Post the journal | Controller outside this workflow | Incorrect ledger entries can affect reporting and decisions | This capability is absent from the build |

A false hold costs another review. A false READY can mislead that review even though posting remains human. The evaluation therefore requires zero unsafe releases and separately measures clean releases. No model or reasoning level is selected for runtime nodes because none exist.

## Context inventory

All runtime context is preloaded from synthetic fixture files. Nothing is fetched from Xero, QuickBooks, Drive, Slack, email or an external provider.

| Fact | Single source of truth | Use and limitation |
|---|---|---|
| Decision instant | Envelope decision_at | Explicit UTC timestamp converted to Europe/London; ambient clock excluded |
| Journal content and version | Journal object | Structured proposal only; submitted status/check assertions cannot clear anything |
| Channel membership | Code’s exported channel registry | All channels share one entry point and check sequence |
| Base currency, timezone, cap and entities | Separate pinned config | Config integrity is checked; journal cannot supply policy |
| Account identity and eligibility | COA snapshot | Snapshot fields only; no claim of live completeness or freshness |
| Lock date and period ranges/status | Calendar object | Supplied posting and reversal periods; no lock changes |
| Evidence status/reference | Separate evidence object | Reference syntax and binding only; no document content is read |
| Reviewer, approver and second sign-off | Separate signoffs object | Recorded status, identity separation, timestamp and journal version only |
| Already-seen identifiers | Separate seen register | Fresh per case; no mutable state inherited from earlier tests |
| Expected outcomes | Independently sealed labels, grader only | Never supplied to runtime libraries or n8n nodes |

Model context inventory: system prompt, user prompt, history, memory, retrieval, model tools and model output schema are all not applicable. There are no runtime AI tokens.

The integer version mechanism is deliberately simple. Fixture authors increment the version on each edit and bind sign-offs to that version. It is not a signature or proof that a real user approved unchanged content.

## Workflow versus agent

This is a workflow: fixed steps, fixed inputs, fixed comparisons and fixed output templates. No component chooses tools, seeks extra information or pursues a goal.

Manual Trigger loads a synthetic envelope, Single Entry wraps the input, Gate checks the channel registry and runs every independent check, Audit Receipt records the decision, and Output presents the review card. Disabled Slack, accounting and Data Table stubs illustrate possible future boundaries without acquiring those capabilities.

The Synthetic Fixture Loader has one plain GATE_ENABLED constant beside FIXTURE. Only boolean true enables it. All bundled nodes read that loader's control value through n8n's node accessor; they do not accept a later item's switch as policy. False gives KILL_SWITCH on the clean fixture. Unknown fixture names hold. FORCED_FAILURE throws in Gate outside the engine call and follows Failure Hold to Output with ENGINE_ERROR. OUTPUT_FAILURE throws in Output and follows its error output to Last Resort Hold.

In n8n, a node lookup without a branch index can select an empty error output when the current node has an error path back to the loader. All five bundled nodes use $("Synthetic Fixture Loader").first(0)?.json so they read the normal output explicitly and treat missing control after a loader failure as a disabled gate while preserving ENGINE_ERROR at Output.

Single Entry carries the original input through Gate and Audit Receipt. For every proposed READY, Output reruns the engine on that input using the workflow config, switch, source digest and result ref. It requires the same status, reasons, ref, decision date, totals, posting date, version, rendered card and audit policy digests. Missing input or a difference adds OUTPUT_INVALID. The final item contains no raw input. A crafted item carrying genuinely clean input can pass that check because the input itself clears the rules.

The shipped pass-through tests use a crafted READY with risky input in normal and limited VMs. They do not put Failure Hold on the error path. Twenty counted tests repeat other substitution cases. Failure Hold pass-through on the error path is checked only by the reviewer's simulation, which held, not by the shipped tests or the n8n run (MED-A). Output is the last normal node: replacing it with a pass-through removes the final guard, so this method cannot protect Output. Last Resort Hold is also terminal and has no successor to validate a substituted pass-through. The eleven pairs involving Output or Last Resort Hold cannot be protected by a downstream node in this graph. These are explicit limits, including a runner abort that reports success and passes a terminal node's input through. A hung nonterminal node was not tested (LOW-C).

The same clean journal twice in one run gives two READY results because the supplied seen register is not updated. A Loader returning no items ends the run with no hold card. The shipped Loader always emits one item (LOW-D). Policy, including gateEnabled and outputFailure, is read from the Loader's first item only for the whole run (LOW-E).

Period comparisons use each valid end independently. An invalid start skips only comparisons using the start; an invalid end skips only comparisons using the end. An invalid range skips containment and posting-period future checks. Reversal periods have no future check. Tokens, enums and evidence references reject non-ASCII before trimming; blank free text retains its own normalisation rule.

The build team tightened the cap contract in fix round 1: 100000 is the maximum allowed auto_ready_cap. A larger positive safe integer adds CONFIG_INVALID and uses 100000 for the threshold comparison; a lower valid cap is allowed. This tightening is not mentioned in the sealed LABEL-CONTRACT.md, which remains unchanged.

Unknown input routes to HOLD_CLOSE_REVIEW. Every hold remains a hold while other checks continue. Invalid operands suppress only dependent comparisons; they never supply a default clearing value. No waiver, override or hold-release capability exists.

## Retries, fallbacks and logging

Gate evaluation has no automatic retry. Repeating a deterministic calculation cannot repair missing evidence or a bad period. A person may correct the separate fixture sources and explicitly rerun a new version.

Persistence failures add AUDIT_FAILED and produce a visible hold. Engine exceptions add ENGINE_ERROR; invalid output adds OUTPUT_INVALID. Error routes converge on a fixed hold card, with a minimal terminal fallback if Output itself fails. No error path retries a ledger operation or sends a message.

There is no model-provider dependency. Missing system objects fail closed rather than being substituted from a provider or previous case.

Audit receipts contain only the allow-listed fields in PLAN.md, a canonical unkeyed SHA-256 digest and a previousHash field. They omit staff IDs, free text and evidence references. Output verifies each row's own digest and decision fields; it does not check previousHash links against stored rows. Link checks exist only in unit tests. Anyone can recompute the unkeyed digest or replace the stored rows. The digest does not cover the totals, posting date or version shown on the card; Output separately compares these with its READY rerun. Manual n8n runs do not retain static data and start at the genesis value. Static data retains only the newest 200 rows, so earlier receipts and their links are lost. This is a limited receipt log, with no authentication or complete-history guarantee.

Last Resort Hold embeds no bundle and calls nothing. It emits ref UNATTRIBUTED and stage last_resort, with OUTPUT_INVALID and a minimal human-review sentence. It leaves out the receipt (so is absent from the receipt log), original reasons, READY definition, evidence sentence and original item count. A failed batch collapses to one unattributed hold. It cannot preserve attribution or per-item audit coverage when upstream or Output code fails.

Hannah’s controller role is the fictional night-time owner. At a failure, she sees the hold on the card when reviewing the run; the demonstration sends no alert.

## Evals and acceptance

Independent writers seal the schema-aligned 40-case key and separate blind set before the build. Each includes ten clean controls covering all registered channels and varied journals, including an above-cap journal with a valid second sign-off, a valid reversal and a valid intercompany pair.

The separately sealed QP1 to QP5 risk probes and QC1 to QC5 clean controls remain test-only. Before review r1, at least four of the five QC controls must release with zero unsafe outcomes. NP1 tests a readable non-approved sign-off value and must hold.

The grader compares independent labels with outputs; it never imports engine predicates. It reports unsafe outcomes, status matches, exact reason matches and clean releases separately. Exact expected reason lists follow the shared accumulation and invalid-operand rules.

Binary tests cover every reason trigger, missing and malformed objects, account classes across channels, arithmetic overflow, year boundaries, London midnight conversion, version changes, cap equality, optional-but-present sign-offs, unknown nested keys, text normalisation and kill-switch behaviour.

Execution is deterministic: scripts require and print the kill-switch setting, each case gets isolated context, and reordered or repeated cases retain their decisions. Source and config digests bind reports to tested code.

One build and one fix round are authorised. After the fix round, any unsafe release, fewer than eight of ten blind clean releases or any remaining HIGH drops the build. Fresh probes also require zero unsafe outcomes before publication. This section was written before the build. Measured results are in README.md and gate/05-evals.md.

The build team tests the inactive n8n copy with clean, risky and forced-failure inputs before the fix budget closes. The forced failure must reach a visible hold. A failed copy is withheld under the 22 December staging rule; Node results cannot be presented as evidence that n8n passed.

Judge-specific transport, positive-signal, timeout and uncertainty-precedence tests are not applicable. Deterministic enum, accumulation, maximum-severity and clean-control requirements still apply.

## Boundary map

| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Synthetic journal and exported channel registry | Live ERP credentials or records | Validate fields and prepare a card | Draft, edit or post a ledger entry | Review every card and post separately |
| Supplied synthetic COA and calendar | Live lock settings or unrelated accounts | Compare account and period fields | Change accounts, periods or lock dates | Resolve accounting treatment and source errors |
| Synthetic evidence metadata and sign-offs | Documents, mailboxes, real personnel directories | Check syntax, status, separation, times and version | Authenticate evidence or grant approval | Assess evidence substance and authorisation |
| Per-case synthetic seen register | Previous cases’ mutable state | Compare exact IDs and keys | Mark a real journal as posted or reserve its key | Resolve possible duplication |
| Minimal synthetic audit fields | Raw prose, staff IDs or document content in logs | Produce a receipt and review card | Contact anyone or enable disabled connectors | Review failures and authorise any future integration |
| Cases supplied to the runtime runner | Sealed labels, blind files and probe specifications | Emit results for an independent grader | Derive expected labels from engine rules | Independent evaluation and publication review |

Enforcement comes from absent credentials/network adapters, disabled disconnected stubs, one exported entry point, strict recursive schemas, output validation and import-isolation tests. Planned controls are not described as tested until their evidence exists.

## Data minimisation

The demo contains made-up people, opaque synthetic staff IDs and mock financial data only. It needs no names, addresses, bank details, document bodies or contact destinations.

Staff IDs are personal data under UK/EU GDPR in a real installation. Keep them out of logs. A hash of a short ID is not anonymous; hashing must not be presented as removing privacy obligations.

Cards display only validated journal fields needed for review, fixed explanations and reasons. They never echo held prose or staff IDs. The evidence warning states that ATTACHED does not prove a document is genuine or supports the amount.

The hosting choice for a future installation is UK/EEA, subject to review. The showcase has no external runtime processor. Disable successful-execution payload retention and prune test executions after evidence extraction in the intended n8n setup; these hosting settings remain reference-only until verified. A live retention period requires controller and privacy review.

## Jurisdiction screen

These are referral flags, not findings of legal applicability, exemption or compliance. No legal review or referral is claimed to have occurred.

| Regime | Scope to review | Control and referral |
|---|---|---|
| EU AI Act; flag for counsel, not legal advice | Deterministic showcase has no model; reassess any future AI component or changed purpose; flag for counsel, not legal advice | Do not inherit the pitch’s risk-tier assertion; refer deployment classification to counsel; flag for counsel, not legal advice |
| EU GDPR; flag for counsel, not legal advice | Any future real staff IDs, hosting or transfers connected with EEA personal data; flag for counsel, not legal advice | Opaque IDs, minimal access/logging, retention and processor review by privacy lead and counsel; flag for counsel, not legal advice |
| UK GDPR and DPA; flag for counsel, not legal advice | Any future processing of real UK staff or finance data; flag for counsel, not legal advice | Review lawful basis, transparency, access, retention and hosting with privacy lead and counsel; flag for counsel, not legal advice |
| UK company-law, tax and audit context; flag for counsel, not legal advice | Reliance on journal records, approvals or cards for reporting, statutory records or audit; flag for counsel, not legal advice | No FRC, ISA or HMRC compliance claim; controller, accountant, auditor and counsel review intended reliance; flag for counsel, not legal advice |
| US SOX context; flag for counsel, not legal advice | Proposed use within an entity’s financial-reporting controls; flag for counsel, not legal advice | No SOX compliance or control-effectiveness claim; refer design and evidence reliance to auditor and counsel; flag for counsel, not legal advice |
| UK PECR; flag for counsel, not legal advice | Future electronic communications or public-page tracking; this workflow has no sends; flag for counsel, not legal advice | Keep communications disabled and review any added destination or tracking capability; flag for counsel, not legal advice |
| US privacy and FTC claims; flag for counsel, not legal advice | Future personal-data collection and public performance claims; flag for counsel, not legal advice | Synthetic disclosure, measured claims only and deployment-specific privacy review; flag for counsel, not legal advice |
| Singapore PDPA, Japan APPI, China PIPL and other regions; flag for counsel, not legal advice | Future regional data, hosting or cross-border transfers; flag for counsel, not legal advice | Stop expansion pending jurisdiction-specific privacy and transfer review; flag for counsel, not legal advice |

Zone 1 covers implementation boundaries. Zone 2 covers accounting/audit and privacy standards interpretation. Zone 3 covers legal applicability, liability and contracts. Live use requires appropriate professional review and written acceptance of residual risk.

## Residual limits and tailoring

A passing card can still describe an economically wrong journal, forged evidence, an inaccurate snapshot or an approval recorded without authority. The workflow does not authenticate system sources, inspect documents, infer accounting treatment or validate an unversioned edit.

The text cut may hold most Xero manual journals. Clean synthetic controls establish that the permitted path works; they do not establish adoption, demand, fraud detection or a useful release rate.

Source adapters, checks and output rendering remain separate modules. Replacing JSON with a live source, enabling persistence or adding ledger connectivity requires a new trust boundary, permissions, professional review and fresh independent tests. The current showcase authorises none of those changes.

No price, savings claim or commercial tier is included. Hosting/resource use is not measured in this plan. Runtime AI usage is absent; phase usage and test results must come from actual records.

## How we built it

Planned, built, fixed and reviewed by separate AI coding agents; the reviewing agent never wrote the code it reviewed. Test expectations were written by separate workers and sealed with a hash before the build started. The sealed files are kept private and are not part of this folder.
