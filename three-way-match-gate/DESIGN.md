# Three-Way Match Gate: build justification

Not accounting, audit, VAT or HMRC advice. READY is not approval to pay; flag for counsel, not legal advice.

This is a planned synthetic showcase for the fictional Harrow & Vale Supplies Ltd. Fictional Priya prepares AP review cards; fictional Owen supplies buyer context. The product remains PARKED. The daily build tests whether supplied structured records satisfy explicitly pinned checks.

`READY_FOR_AP_APPROVAL` means “every pinned check passed on the data supplied; AP decides”. Every bill requires a person's approval. The gate never approves, pays, posts, edits a bill or contacts anyone.

## Code vs model line

| Decision | Method | Cost of a wrong call | Why this method |
|---|---|---|---|
| Envelope, channel, enums and missing data | Code | An unchecked submission enters review as READY | Closed schemas and one entry point are reproducible |
| Minor-unit prices, tolerance and arithmetic | Code | A variance or incorrect amount is overlooked | Exact-integer operations and inclusive boundaries have exact answers |
| Partial receipts and prior bills | Code | AP overlooks billing above received or ordered quantity | Explicit register sums avoid hidden state |
| Document links, supplier and currency | Code | Unrelated records appear to match | Exact links and pinned normalisation are testable |
| Duplicate invoice predicates | Code | AP overlooks a previously logged invoice | Both independent predicates run on the supplied register |
| Four distinct roles | Code | A segregation conflict is overlooked | Closed ASCII identifiers and pairwise comparisons are sufficient for the supplied records |
| Notes, memo and Other | Code structural cut | Text carrying an exception is overlooked | Any non-blank value holds; no semantic classification |
| Output provenance and audit integrity | Code | A submission supplies its own READY result | Output checks recompute consistency from trusted intake |
| Bill approval, discrepancy resolution and payment | Human | Financial loss or an unresolved business exception | The showcase has no authority or connectors for these actions |

No AI is used in the decision workflow. No judge, advisory tag, model credentials or transport smoke test is included. There is no judge confidence signal, and deterministic HOLD cannot be overwritten by a later clean signal.

Model selection, reasoning level, provider availability and judge comparisons are not applicable. Adding a model would introduce uncertainty without improving these closed checks. Retained three-mode eval flags run the same code and explicitly label judge use not applicable.

## Context inventory

| Context | Source of truth | Loading and limits |
|---|---|---|
| PO approval, ordered quantity and agreed price | Supplied PO record | One PO line per envelope |
| Received quantity | Supplied linked receipt rows | Sum partial receipts for the exact PO line and item code |
| Current invoice | Supplied invoice record | One line; integer quantity and minor-unit amounts |
| Previously billed quantity | Supplied prior-bill register | Required array; empty explicitly means none |
| Previously logged invoices | Supplied seen-invoice register | Required array; no persistence from earlier cases |
| Role separation | Supplied four role IDs | Records only; identity and authority are not authenticated |
| Channel, tolerance and base currency | Frozen registry and trusted config | Preloaded; submission cannot increase tolerance |
| Result and trace | Code-written decision and audit receipt | Derived from supplied input and pinned config |

There are no model calls: system prompt, user prompt, conversation history, model memory, retrieval and model tools are all absent. Runtime never reads labels or sealed keys. Fixtures and blind writers share the frozen schema, including optionality and invalid-value consequences.

The registers are asserted snapshots. Completeness, freshness and authenticity are unproven; a production adapter would need to establish them. No cross-case state repairs missing evidence.

Fix round 1 contract decisions: a repeated receipt `ref` among rows matching the PO, PO line and item code adds `FIELD_INVALID` and makes the received total incomplete. This applies to identical quantities and conflicting quantities alike. References compare exactly after the existing token validation; no new normalisation or pattern is added. The incomplete sum cannot support a received-quantity comparison or READY.

A prior bill with the same PO and PO line but a different valid item code adds `ITEM_MISMATCH`, even when its quantity is invalid. Its quantity remains excluded from the scoped prior-billed sum. Different PO or line rows retain their existing treatment. These two fail-closed decisions use existing reason codes; the frozen PLAN, LABEL-CONTRACT, SCHEMA, config and sealed files remain untouched. Their older trigger wording does not include these runner-authorised additions, which are recorded here as the fix-round contract supplement.

The existing structural scan has a shared 50,000-visit budget and a depth limit of 32. The budget covers the entire envelope, including each register row and its fields, so there is no fixed supported register row count. For example, 8,500 otherwise clean seen-invoice rows exceed the budget and hold with `UNKNOWN_KEY`; 5,000 cleared in the review's clean example. This conservative but imprecise reason remains a limit. The cap is unchanged.

## Workflow vs agent

This is a fixed workflow. Manual synthetic intake enters one channel registry, runs all deterministic checks, writes an audit receipt and renders a card. No agent chooses tools, changes policy or resolves exceptions.

The n8n 2.48.8 export is inactive. JavaScript Code nodes embed the same library source as Node. Slack, accounting and Data Table stubs remain disabled and disconnected, without credentials; any future Data Table uses `ref`.

The modular boundaries are intake adapters, checks, card renderer and audit sink. A future installation could swap exports for authorised read-only accounting adapters, or n8n for another orchestrator, only after client-specific testing and review.

## Retries, fallbacks and logging

Validation and matching do not retry: unchanged malformed data cannot improve. There are no network providers to retry. An operator may rerun corrected synthetic input as a new explicit run; this does not approve anything.

Unknown input holds for a person. Missing objects suppress only dependent checks; other valid checks continue. Reasons accumulate uniquely in ASCII order according to the shared contract. Kill-switch activation adds HOLD while remaining checks continue.

Engine exceptions route to Failure Hold and Output. Output rejects missing, raw, malformed, tampered or non-code-derived results. A minimal Last Resort Hold covers Output failure. A complete process or host outage may prevent any card; the maintainer must treat absence of output as requiring manual review.

If Output itself passes its input through, a raw item or an intermediate wrapper can appear at the end. Any item without a top-level `status` must be treated as a hold; a nested READY is insufficient. A forged READY with a valid hash receipt still holds when Output runs after three earlier nodes pass their input through. Replacing Output and every preceding guard with pass-through code is outside the protection of those guards. These fault injections are offline tests, not new real n8n runs.

Each result records input, configuration and source digests, the explicit switch value, status and reasons in a canonical hash-chain receipt. Raw descriptions and text are omitted from cards and audit rows. Hashes support trace comparison; they do not authenticate business records or prevent chain replacement without an external anchor.

Synthetic audit retention is the newest 200 rows. A failed required audit write adds HOLD. Node tests inject failures at actual execution boundaries.

Person Review Failure now uses the same audit writer as Audit Receipt: it validates the retained chain, links the failure receipt to the last row, writes and verifies the retained rows, and adds `AUDIT_FAILED` on a write failure. This change only adds a failure audit row or a hold reason; it cannot release a hold. A manual trigger may not keep static data between runs, so the 200-row chain may not build up across manual runs. Retention and chain tests use an explicit shared offline store and do not establish host persistence. A failed store write cannot promise a retained row; Last Resort Hold also has no retained receipt.

A real source digest is required. Missing or invalid trusted `sourceDigest` adds `AUDIT_FAILED`; no digest of a version label substitutes for it. Without a valid digest the degraded hold has `audit: null`, rather than a fabricated receipt. This diagnostic failure does not satisfy the normal SCHEMA audit-receipt object shape and must stay held; the frozen schema is not edited in this round.

The JSON and SDK exports both pin `executionOrder: v1`, `saveDataSuccessExecution: none`, `saveDataErrorExecution: none` and `saveManualExecutions: false`. Offline tests compare the SDK workflow options with the JSON settings and regenerate both from the library. Actual import and persistence of those settings after this fix have not been tested in n8n; this round makes no n8n calls.

Night-time workflow failure owner: build lead role. Business exception owner: AP lead role. The demo sends no alerts; these roles describe manual responsibility.

## Evals

The independent writer seals 40 synthetic cases from the schema before build, including 10 clean controls. Separate blind cases and fresh probes test the frozen implementation; the grader reads expected labels without importing engine decision rules.

Wrong release means READY when the independent key requires HOLD. The required count is zero on sealed, blind and fresh-probe runs. At least 8 of 10 clean controls must release. Exact reason matches, false holds and status matches are reported separately.

QC1-QC5 are clean, blank-text cases with four distinct roles, sealed alongside the adversarial probes. At least 4 of 5 must reach READY with zero wrong-release before review r1.

Tests cover integer domains, overflow, tolerance equality and failure beyond tolerance, cumulative receipt and prior-bill equality, missing evidence, duplicate predicates, role normalisation, readable non-approved PO status, nested extras, free-text blanking and accumulating reasons. Class × channel coverage reads the actual registry.

Both ordinary and restricted Code-node execution are tested. Embedded libraries prohibit prototype inspection or mutation tricks. Generator, JSON, SDK and source parity are checked, alongside inactive exports and disabled connectors.

The runner must test the actual inactive n8n copy with clean, risky and forced-failure inputs before the fix round is spent. Runtime evidence records the tested workflow hash and whether failure visibly held. An offline sandbox is not evidence of an actual n8n run.

One build and one fix round are budgeted. After that round, wrong-release READY, fewer than 8 clean releases or a remaining HIGH drops the build. Market findings affect only the already PARKED product.

The design originally left results unmeasured. Post-fix results are appended below. Latency, tokens, API expenditure and infrastructure costs remain unmeasured here. Record actual execution costs per complete run before averaging; do not present a hosting estimate as measured cost. Useful business volume and real no-text share are unknown.

Gate manifests must describe the actual execution mode. A constrained or incomplete gate is never reported as passed. If n8n fails its runtime test, its importable exports, generator and canvas are withheld from the public copy, with the failure disclosed.

## Boundary Map

| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Synthetic envelope through Single Entry | Live accounts, inboxes, Drive or contact directories | Validate, compare, hold and prepare a card | Fetch live records or send messages | Correct source records and resolve exceptions |
| Supplied receipt and bill registers | Hidden state from earlier cases | Calculate scoped cumulative quantities | Infer missing receipts or prior billed quantities | Establish register completeness |
| Frozen config and supplied role IDs | Credentials or real identity records | Apply allow-lists and compare roles | Authenticate identities or grant approval | Verify authority and approve every bill |
| Code-written result and local synthetic trace | Sealed answers at runtime | Render cards and append synthetic audit receipts | Approve, pay, post or edit bills | Decide what happens after review |

Enforcement comes from strict schemas, one intake path, absent live adapters, disconnected disabled stubs, no credentials and code-written output. Host-level isolation and production access controls are not checked in this PLAN phase.

Zone 1 covers these code boundaries and failure paths. Zone 2 questions about accounting controls belong with the client's accountant or auditor. Zone 3 applicability and legal judgments require counsel; no referral or expert acceptance has occurred; flag for counsel, not legal advice.

## Data minimisation and limits

Only synthetic identifiers, quantities, prices, dates, role IDs and document links are needed. Bank details, contact details, attachments and real personal data are excluded. Descriptions must be strings but are not interpreted.

The card states: “Line descriptions are not read, so a description mismatch or hidden term is not caught. Words inside invoice numbers, supplier names and references are not read either.” Those fields retain their existing format and comparison rules; their words do not acquire semantic checks. Matching uses item codes; a missing item code holds. The card also states: “READY is not approval to pay.”

The existing `evidence/need-check/need-check.md` is left untouched for the runner to exclude from the public copy. Its commercial figure is not reproduced in this fix or its report.

Any non-blank notes, memo or Other holds. Blank is null, "" or whitespace after NFKC and removal of zero-width characters. The exact character set is pinned in PLAN and SCHEMA. This structural cut is not detection of risky meaning.

Real no-text share is unknown. Clean controls pass by construction and do not establish usefulness on real traffic. Hour 1 checks export headers; mandatory held text preventing READY caps product Feasibility at 2.

Other limits include unauthenticated role records, incomplete supplied registers, one invoice line per envelope, no FX conversion, no VAT calculation, no multi-line allocation and no document extraction. READY cannot establish business truth or entitlement.

README and public setup disclose synthetic-only data, no AI use, human approval, an intended UK/EEA hosting region and the absence of a selected production processor. Retention and regional hosting remain production decisions.

## Jurisdiction screen

This is a referral screen for a synthetic, code-only showcase; it makes no finding of legal applicability or legal status; flag for counsel, not legal advice.

| Regime | Applicability or trigger to review | Controls and disclosure to review |
|---|---|---|
| EU AI Act ; flag for counsel, not legal advice | Code-only scope and any future model or use change require classification review; flag for counsel, not legal advice | Disclose no AI in this workflow; retain human financial decisions; flag for counsel, not legal advice |
| EU GDPR ; flag for counsel, not legal advice | A live installation could process supplier or staff identifiers and cross-border transfers; flag for counsel, not legal advice | Synthetic demo; review purpose, lawful basis, processor terms, access and retention before live data; flag for counsel, not legal advice |
| UK GDPR and DPA ; flag for counsel, not legal advice | UK supplier/staff records or a UK production deployment need assessment; flag for counsel, not legal advice | Minimise identifiers, name controller/processor roles and confirm UK/EEA hosting arrangements; flag for counsel, not legal advice |
| UK accounting, audit, VAT and HMRC context ; flag for counsel, not legal advice | Record retention, tax treatment, evidential requirements and approval controls need professional review; flag for counsel, not legal advice | No tax determination, statutory assurance or approval to pay; accountant/auditor and counsel review production controls; flag for counsel, not legal advice |
| UK PECR ; flag for counsel, not legal advice | Future messaging or public-page tracking would change the present no-send scope; flag for counsel, not legal advice | No live messages; review any later communication or tracking feature separately; flag for counsel, not legal advice |
| US state privacy and FTC claims ; flag for counsel, not legal advice | Live personal information, deployment location and public performance claims need review; flag for counsel, not legal advice | Synthetic data and sample-scoped measured claims only; review state scope before deployment; flag for counsel, not legal advice |
| US accounting and tax context ; flag for counsel, not legal advice | Production accounting controls, retention and tax treatment require local assessment; flag for counsel, not legal advice | No posting, tax conclusions or payment authority; obtain local professional review; flag for counsel, not legal advice |
| Singapore PDPA, Japan APPI, China PIPL and other regions ; flag for counsel, not legal advice | Local personal data, hosting or transfers could introduce additional obligations; flag for counsel, not legal advice | Stop before adding live regional data and obtain local review; flag for counsel, not legal advice |


## Post-fix results and remaining limits

All counts in this section are synthetic runner checks on 28 December 2026. Full Node tests passed 1,351 of 1,351 on each of the glob and directory commands. The pre-fix unique tests retained 1,151 of 1,151 names, with 0 removed of 1,151 and 200 added of the 1,351 post-fix names. Seal checks matched 11 of 11.

| Test type | Exact status and reasons | Wrong releases | Clean controls released |
|---|---|---|---|
| Supplied dev | 8 of 8 | 0 of 8 | 2 of 2 |
| Sealed regression | 40 of 40 | 0 of 40 | 10 of 10 |
| Blind regression | 40 of 40 | 0 of 40 | 10 of 10 |
| Supplied probe regression | 12 of 12 | 0 of 12 | 5 of 5 |

Sealed, blind and supplied probes were rerun after the fix and are regression checks. Switch-off regression gave 0 READY of 40 sealed and 0 READY of 40 blind cases on 28 December 2026.

Review r1 returned FIX with one HIGH, four MED and seven LOW findings. One fix round was used. Review r2 returned PASS with no HIGH or MED remaining. H1 and M1 through L6 were resolved. L7 is partly resolved: evidence/need-check/need-check.md remains in the build folder and must be excluded from the public copy.

Remaining LOW limits: an unreadable receipt reference makes the received sum incomplete, suppressing QTY_OVER_RECEIVED alongside FIELD_INVALID while still holding. An Output failure after Audit Receipt can leave READY as the last retained row while the final result holds; the final item governs. Words inside role IDs and item codes are unread and may reach READY; the card does not list those fields. SDK settings tests use stubbed functions, so real import remains unproven. Frozen FIELD_INVALID and ITEM_MISMATCH descriptions omit the repeated-reference and prior-bill item-conflict triggers; the design supplement above records them. A goods receipt split into repeated-reference rows on the same PO line always holds, at a cost of extra manual review for legitimate splits.

The three recorded n8n runs on 28 December 2026 were before the fix: clean 1 READY of 1, risky 1 HOLD of 1, forced engine failure 1 HOLD of 1 at Output. The fixed workflow was checked offline only. The old SDK omitted execution-data settings. Neither that import nor stubbed SDK tests establish that fixed settings take effect in a real import.

This is a public copy of the planning design, with public wording normalised and this results supplement added. The planning source is unchanged. All example people and companies are fictional. READY is not approval to pay. Not accounting, audit, VAT or HMRC advice.

