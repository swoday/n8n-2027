# Payroll pre-run gate build justification

Payroll products such as BrightPay, Gusto, Sage, Staffology and Employment Hero already show variances before finalising, according to the need-check record. This showcase demonstrates a synthetic cross-source gate; it does not establish a missing native feature. Our input columns are our own synthetic schema and were not found in the Xero documentation the need-check record checked. A real export needs mapping. The share of real rows without free text is unknown. Holding all text shows wiring, not detection.

Not payroll, tax or legal advice. No RTI, minimum wage, statutory pay, pension or GDPR compliance claim. READY is not correct pay. Payroll data is personal data under UK/EU GDPR; use opaque synthetic IDs only. Keep IDs, pay and bank details out of the log. A hash of a short ID is not anonymous.

Bramwell Precision Components Ltd and its 42 staff are synthetic. the fictional finance manager is the finance manager; the fictional payroll preparer is the payroll clerk. This is a constrained showcase; the commercial product remains PARKED. No prices are included.

## Product and human decision

One envelope represents one employee’s pay line for one monthly period. Every registered intake channel reaches the same gate. Code checks the supplied snapshots and prepares a review card. It never submits payroll, files RTI, pays anyone, edits payroll or contacts anybody.

READY_FOR_PAYROLL_SUBMIT means every pinned check passed on the data supplied; the finance manager decides. the fictional finance manager reviews every row, including READY rows. HOLD_PAYROLL_REVIEW retains every independently established reason. There is no waiver or variance override: even a genuine, approved gross change beyond the threshold holds.

The demonstrable outcome is bounded routing of synthetic rows with a useful clean-control release rate. Buyer demand, reduced review time, correctness of pay and usefulness on real exports remain unproven.

## Code versus model

| Decision | Method and reason | Cost of a wrong call |
|---|---|---|
| Intake channel, shape and enums | Closed registry and recursive code allow-lists | A bypass could admit unchecked payroll data |
| Gross and prior-pay variance | Validated minor-unit integers and BigInt arithmetic | A wrong release could hide a material pay change |
| Timesheets, punches and overtime | Register-owned exemption, integer minutes, cap and bound sign-offs | Missing hours or unauthorised overtime could escape review |
| Bank changes | Exact verification enum, dual sign-offs/references; IBAN checks only when an IBAN is supplied | A checked change with no IBAN on the line can still be READY; a person must check the account details |
| Tax signal | Require payroll-system boolean exactly true | A false assumption could conceal an unresolved system flag |
| Roles and approval freshness | ASCII identities, canonical comparisons, line/version/time bindings | Self-approval or stale approval could appear valid |
| Employee eligibility and duplicates | Register status/identity and explicit seen-register comparisons | An inactive employee or duplicate line could escape review |
| Dates | Explicit decision timestamp and London calendar rules | A stale or misdated row could appear ready |
| Free text and unknown fields | Structural hold; no semantic interpretation | Treating narrative as approval could bypass the gate |
| Status, card and failure routing | Code-written output, enum validation and maximum severity | Raw input or an exception could appear to be a pass |
| Final submission and disputed facts | the fictional finance manager’s decision outside the gate | Payment and employment consequences require accountable review |

No model is used. All release conditions are closed checks, and every non-blank narrative holds. There is no AI node, judge, model reasoning setting, model provider dependency or transport smoke test. Judge comparisons, tri-mode evaluation and judge precedence tests are not applicable.

## Context inventory

All context is preloaded in one synthetic envelope; nothing is fetched at runtime. The wrapper supplies the switch, digests, receipt adapter and independent run reference.

The workflow switch is fixed when scripts/build-workflow.js generates the exports. Gate and Output use the same generated PAYROLL_GATE_ENABLED constant; changing config/gate.json or the environment does not change an exported workflow's switch. DEMO_RUN is a fixed demo reference reused on every execution, not a per-execution identifier.

| Fact | Single source of truth | Use and limit |
|---|---|---|
| Proposed line, preparer and preparation time | row | Describes the proposal; asserted results are rejected |
| Employment status/type and starter flag | employee_register | Submitted row cannot claim its own exemption |
| Previous gross | prior_pay | Explicit previous-month lookup; null represents no prior amount |
| Minutes and timesheet availability | timesheet | No interpretation of shifts or wage entitlement |
| Missing punches | punch_summary | Register-owned SALARIED exemption only |
| Bank change and verification | bank_change | Snapshot validation; no banking lookup |
| Overtime cap | overtime_policy | Missing or invalid policy holds |
| Tax-code validity signal | payroll_system | Does not establish that the code is right |
| Final and overtime approval | signoffs | Closed statuses with identity, version and time binding |
| Earlier lines | seen_lines | Supplied snapshot; immutable across cases |
| Evaluation time | decision_at | Explicit input; never ambient time |

Model context components-system prompt, user prompt, history, memory, retrieval and tools-are all absent. Output follows the pinned decision/card schema. No conversation history or learned memory exists.

Synthetic object separation demonstrates source ownership; it does not authenticate a real payroll system. A production adapter would need authenticated snapshots and integrity controls before this boundary could be relied on.

## Workflow versus agent

This is a fixed workflow. It has one entry point, a closed channel registry, deterministic checks, receipt construction and guarded Output. An AI_PAYROLL_AGENT_DRAFT channel is merely an intake label; it grants no authority and invokes no agent.

Adapters, checks, card rendering and receipt persistence are separate modules. A real installation would map its exports into this schema, supply authenticated source snapshots and repeat independent evaluation. Swapping an adapter must not weaken the gate or introduce another intake route.

## Retries, fallbacks and logging

Validation failures are not retried. Engine failures become visible holds. No external provider or network retry exists. After a source or approval is corrected, a person supplies a new version and fresh bound sign-offs for another evaluation.

Receipt persistence has no automatic retry in this showcase. A failed configured write adds AUDIT_FAILED and holds. A manual replay requires checking what persisted first; hashing alone does not provide exactly-once storage.

The final Output validates the result and constructs the card itself. For any incoming READY it reads the original Loader items with $("Synthetic Fixture Loader").all(0), requires matching item counts and positions, and reruns the engine with the workflow's own switch, digests, run reference and harness fault. READY is released only when that fresh decision is READY and its status and reasons equal the incoming decision. Missing originals, lookup failures, count mismatches or decision differences add OUTPUT_INVALID and any fresh reasons. Empty, malformed or raw results hold; existing holds retain their reasons. The final item never contains the raw input. Exceptions preserve already collected valid reasons where available. No fallback guesses a value or releases a row.

Output and Last Resort Hold are terminal: nothing checks their main output. Replacing either terminal node with a pass-through can escape its guard. The offline harness demonstrates this limit; it does not claim to protect a terminal node from replacement or an aborted terminal Code node.

The supplied workflow stores synthetic receipts in execution memory. Its optional Data Table adapter is disabled and uses ref rather than id. This is not durable, immutable audit storage.

Logs contain only an independent run reference, explicit decision time, decision labels, switch and source/config/schema digests plus receipt-chain hashes. They exclude employee and role IDs, line IDs, money, bank details and narrative. Cards exclude these values too. Sanitised evidence records outcomes without copying input objects.

the fictional finance manager, as finance-manager role, owns held-row review. The night-time owner is the finance-manager/on-call operations role; the demo contacts nobody. A future deployment needs a separately agreed escalation arrangement.

## Evals and release evidence

The private build plan pins SCHEMA.json, every label enum, comparison prerequisite and reason-accumulation rule before either independent key is sealed. The sealed key has 40 cases, including 10 clean controls. Blind labels are written independently; the grader compares predictions with labels and imports no engine rules.

Wrong release means any READY_FOR_PAYROLL_SUBMIT where the key says HOLD_PAYROLL_REVIEW. Required wrong release count is zero. Report exact reason matches separately from status matches, clean release, catch rate and quiet rate. A high hold rate alone does not demonstrate usefulness.

The separate QC1-QC5 pack must release at least four clean controls with zero wrong release before review r1. After the single fix round, publishing requires zero wrong release on the sealed key, blind holdout and fresh probes, at least eight of ten blind clean controls released, and no remaining HIGH.

Tests cover every mandatory hold, invalid leaves, missing objects, enums, source bindings, role normalisation, integer boundaries, dates, text, duplicate isolation and accumulated failures. Class-by-channel coverage reads the production registry.

Offline workflow tests execute ordinary and restricted n8n-like sandboxes, compare embedded code with Node results, and scan for prohibited prototype operations. They supplement the actual n8n test; they do not replace it.

Before the fix budget is spent, the build team must exercise the inactive n8n copy with a clean row, risky row and forced engine failure. The failure must visibly hold at Output. Record the tested workflow digest and actual outcomes. A failed copy is withheld with its importable exports, generator and canvas; disclosure must say it failed.

Current-source sealed and fresh-probe manifests, seal verification, independent review and public-copy checks support publication. Missing or stale evidence is incomplete. Fix-round logs are kept private; runtime and probe results are in evidence/.

## Boundary map

| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| One synthetic envelope through the registry | Live payroll, bank or tax systems | Validate and prepare a card | Submit, edit, file or pay | Review and submit every row |
| Separate supplied source objects | Secrets, real employee records or hidden test material | Compare typed facts | Infer approval from narrative or submitted results | Resolve conflicting or absent facts |
| Declared text fields and unknown-field presence | External documents or messages | Hold text without interpretation | Treat text as an override | Review the underlying source outside this card |
| Validated decision metadata | Raw input dumps in logs | Construct minimal receipts | Log pay, bank details or identities | Choose retention and any production storage |
| Trusted configuration and switch | User-supplied runtime options | Hold everything when disabled | Enable itself from an input field | Authorise operational configuration changes |

Enforcement comes from absent credentials/connectors, disabled disconnected stubs, closed schemas, separate wrapper options, code-written Output and tested switch behaviour. There are no send or payroll capabilities to enable accidentally.

## Data minimisation and residual risk

Only synthetic opaque identities and the fields needed by the pinned checks enter the envelope. No names, addresses, national identifiers, contact destinations or real bank details are required. The review card contains a run reference, time, status, reasons and the instruction that a person decides.

NFKC and casefold apply to actor comparison after raw ASCII validation. IBAN processing removes ASCII spaces only and rejects non-ASCII and lowercase formats. Text blankness uses the exact normalisation and removal set in LABEL-CONTRACT.md.

Receipts use unkeyed hashes. Against an independently retained head, the receipt chain can show that a stored entry changed; a recomputed receipt does not establish that a node ran or that a source is authentic. The chain does not prevent deletion without an independently retained head. A short-ID hash remains susceptible to identification and is not anonymity.

The sealed label contract permits a checked bank change with two valid distinct verifiers and bank_change.iban=null to be READY. IBAN checks run only when an IBAN is supplied; a missing declared IBAN key still holds. A person must check the account details. This fix leaves that contract and the local engine decisions unchanged.

Payroll software may use bank details current at payment time. A bank change after this gate is not seen. Approval version binding detects the supplied version mismatch; it does not monitor later edits or bind a real payroll submission.

Other limits include stale or fabricated snapshots, incomplete seen registers, unsupported countries/frequencies, genuine changes held by the variance threshold and all narrative held without interpretation. UK/EEA hosting is the proposed production boundary, not an assertion that a hosting deployment exists.

Zone 1 covers code boundaries and permissions. Zone 2 payroll/security expertise and zone 3 legal questions remain for the appropriate specialists. Before live reuse, the fictional finance manager’s counterpart must accept residual operational risk and counsel must assess the legal flags below. No referral or approval has occurred in this planning phase.

## Jurisdiction screen

These are planning flags, not current legal determinations. Applicability, commencement dates and production obligations require verification before live reuse.

| Regime | Trigger and scope question | Controls and disclosure |
|---|---|---|
| EU AI Act - flag for counsel, not legal advice | Deterministic showcase with no model; assess classification and employment implications if functionality changes - flag for counsel, not legal advice | Disclose no AI; retain human decisions; do not claim a risk-tier exemption - flag for counsel, not legal advice |
| EU GDPR - flag for counsel, not legal advice | Real EEA payroll data, access or transfers would require assessment - flag for counsel, not legal advice | Synthetic data only here; assess lawful basis, controller/processor roles, retention, access and transfers before reuse - flag for counsel, not legal advice |
| UK GDPR and ICO - flag for counsel, not legal advice | Real UK employee payroll data and production processing would require assessment - flag for counsel, not legal advice | Keep logs minimal; assess security, retention and rights; disclose synthetic data and proposed UK/EEA hosting - flag for counsel, not legal advice |
| UK payroll - flag for counsel, not legal advice | Pay calculation, deductions, minimum wage, statutory pay and pensions remain outside this gate - flag for counsel, not legal advice | No payroll or compliance certification; payroll specialist and person review every row - flag for counsel, not legal advice |
| RTI and HMRC - flag for counsel, not legal advice | Actual payroll reporting, corrections and filing deadlines would require separate assessment - flag for counsel, not legal advice | No RTI connection or submission; READY does not establish filing readiness - flag for counsel, not legal advice |
| BACS and bank payments - flag for counsel, not legal advice | Payment authorisation, timing and destination changes arise only in a separate payment process - flag for counsel, not legal advice | No payment file or release; disclose that later bank changes are unseen - flag for counsel, not legal advice |
| US payroll - flag for counsel, not legal advice | US wages, withholding, overtime and ACH would need jurisdiction-specific rules - flag for counsel, not legal advice | GBP-only synthetic UK-oriented schema; reject currency conversion and make no US payroll claim - flag for counsel, not legal advice |
| US privacy and FTC claims - flag for counsel, not legal advice | Real resident information or public performance claims may trigger additional review - flag for counsel, not legal advice | No real personal data; publish only measured fixture results and explicit limitations - flag for counsel, not legal advice |
| UK PECR; US TCPA/A2P - flag for counsel, not legal advice | Messaging, calling or tracking added later would require separate assessment - flag for counsel, not legal advice | No sends, calls or outreach in this build; disabled stubs confer no permission - flag for counsel, not legal advice |
| Singapore PDPA, Japan APPI, China PIPL and others - flag for counsel, not legal advice | Live regional data, hosting or international transfers would require assessment - flag for counsel, not legal advice | Stop for regional review before introducing real data or transfers; synthetic showcase only - flag for counsel, not legal advice |

## Economics and product verdict

The release path uses no model calls or paid external services. Hosting, operator effort and real-world review volume are unmeasured; no financial saving or monthly cost is asserted. Future evidence should record each complete run’s resource usage and the number of rows prepared for human review.

Native variance features weaken the standalone proposition. A real buyer fact and a mostly no-notes sample would be needed before reconsidering the PARKED product verdict. Passing synthetic tests does not establish demand.


## Recorded results added on 25 December 2026

See README Results for counts, denominators and limitations. Synthetic tests, private copy: 1,793 of 1,793 passed; seal checks: 12 matching of 12. Dev exact: 8 of 8, clean 2 of 2. Sealed regression exact: 40 of 40, clean 10 of 10. Blind regression exact: 40 of 40, clean 10 of 10. Supplied regression exact: 10 of 10, clean 5 of 5. Fresh probes: status 40 of 40, full reasons 39 of 40, clean 12 of 12. Wrong releases: 0 of 8 dev, 0 of 40 sealed, 0 of 40 blind, 0 of 10 supplied and 0 of 40 fresh. Gate-off fresh probes: 0 READY of 40.

Separate evaluator comparison: 0 wrong releases of 82,656 generated cases; 29 reason-only differences of 82,656. The engine adds OVERTIME_SIGNOFF_REQUIRED for an unusable sign-off above the cap; both hold and the contract supports the engine. Fresh reason difference: prior 1999-12 on February 2027 expected SOURCE_PERIOD_INVALID but returned SOURCE_MISMATCH; both hold.

Manual synthetic n8n tests: 21 intended outcomes of 21, comprising 1 clean READY of 1 clean run and 20 intended holds of 20 hold runs. Hangs, aborts and terminal pass-through were not tested in n8n.

The sealed, blind and supplied sets are post-fix regression checks. Only the 40 fresh probes were new after the fix, written by the same test operator, who had seen earlier results. The blind set and review came from the same AI tool family; the reviewer did not see the blind set. One review by a separate AI tool before the fix found four MED and four LOW findings, no HIGH. There was no second review; the build team checked the fix. Output previously trusted a recomputable receipt and now reruns the original line. README lists each disposition. No model runs at runtime; model-call cost is zero. Hosting is unmeasured. Every person and company is fictional. Product parked, no offer.

## How we built it

Planned, built, fixed and reviewed by separate AI tools; the reviewing tool never wrote the code it reviewed. Test expectations were written by separate workers and sealed with a hash before the build started. One sealed label was corrected and re-sealed before the build. The sealed files are kept private and are not part of this folder.

