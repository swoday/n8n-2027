# Stocktake Adjustment Gate - Build justification
Not valuation, VAT, audit or HMRC advice. READY is not approval to adjust stock. Flag for counsel, not legal advice.

Fernhill Homeware Ltd, Mara and Theo are made up. This constrained showcase checks synthetic inventory records and prepares proposed-delta cards. It never applies, posts or edits stock, and contacts nobody. A person applies every change, including READY cards.

READY_FOR_STOCK_SIGNOFF means “every pinned check passed on the data supplied; a person decides”. It does not establish that supplied counts or exports represent reality. HOLD_STOCK_REVIEW accumulates every computable reason.

Constrained showcase, parked, no offer. The product remains PARKED. Multi-site demand, willingness to buy and the share of genuinely textless counts remain unproven. Movement export headers are not checked until evidence establishes otherwise; synthetic fixtures cannot check the external export. A real trial needs a live movement-export mapping first. If unresolved at publication, this limitation leads both READMEs.

## Code vs model line
| Decision | Implementation | Cost of a wrong call |
|---|---|---|
| Accept a channel and envelope | One code entry point, closed registry and strict schema | Bypassed checks or silently omitted evidence |
| Identify stock and reconcile lists | Closed catalogue, exact joins, duplicate/conflict checks | Proposal for the wrong variant or location |
| Compute expected quantity | Code arithmetic over the pinned timestamp interval | Incorrect proposed delta |
| Accept recount confirmation | Code checks quantity, unit, identity, time and independent roles | Unconfirmed difference presented as ready |
| Detect applied counts/history | Closed applied-state enum and count-linked history | Repeated adjustment proposal |
| Handle notes and unsupported assertions | Structural non-blank-text hold and submitted-decision rejection | Unsupported narrative or approval bypass |
| Route, render and record | Code reason union, template card, output validation and hash receipt | Hidden holds or an untraceable result |
| Apply any stock change | Person outside this workflow | Stock loss, operational disruption or misleading records |

No model is used. Every decision has a pinned, testable answer; text interpretation is outside scope. No AI node, judge, model fallback or transport smoke test exists. Model and reasoning settings are not applicable. The three compatibility eval flags exercise the same code and explicitly report the judge as not applicable.

## Context inventory
| Fact | Source of truth | Loaded or fetched | Scope |
|---|---|---|---|
| Accepted shape, labels and null semantics | Frozen SCHEMA and contract config | Loaded locally | Versioned build |
| Channel names | Code registry | Loaded locally | All entry paths |
| Item/location/unit mapping | Closed catalogue config | Loaded locally | Synthetic four-tuple catalogue |
| Snapshot quantities and times | Submitted snapshots | Supplied locally | Declared count scope plus permitted extra snapshots |
| First physical count and applied flag | Submitted counts | Supplied locally | Current envelope |
| Timestamped movements | Submitted movements | Supplied locally | Relevant items; no inferred completeness |
| Recount evidence | Submitted recounts | Supplied locally | At most one per count |
| Prior adjustments | Submitted history | Supplied locally | Count references present in the envelope |
| Role separation | Submitted role records and recount role | Supplied locally | Current envelope |
| Expected results | Independently sealed labels | Grader only | Never loaded by runtime |

There are no model calls, system prompts, conversation history, memory, retrieval tools or remote context. History length is the supplied arrays only. More source data is never silently fetched. Missing records become explicit holds where required.

## Workflow vs agent
This is a fixed workflow: validate, reconcile, calculate, route, prepare a card and record a receipt. No autonomous planning, tool selection or agent delegation is part of the product.

n8n 2.48.8 provides an inactive manual-trigger demonstration; dependency-free CommonJS provides the deterministic executable core. Both use the same embedded source and contract. Channels change ingestion labels, not policy. Catalogue, adapter and rendering modules remain replaceable for later tailoring.

Disabled, disconnected Slack and inventory stubs demonstrate boundaries without executable connector actions. Data Table representations use `ref`. Both generated exports specify `executionOrder: v1`, `saveDataSuccessExecution: none`, `saveDataErrorExecution: none`, and `saveManualExecutions: false`; the SDK carries these through `.settings({...})`. Offline tests compare the SDK values with the JSON values and the four required constants. No live Shopify, Drive, Slack or email access is required.

These settings have not been imported into n8n after this fix round. The three real n8n runs in `evidence/n8n/` predate the fix and used the earlier SDK export without settings. Before any later manual execution, check Workflow Settings: execution order v1, save successful production executions off, save failed production executions off, and save manual executions off. If the import route drops settings, set those four values manually and keep the workflow inactive. Source parity does not establish that the instance retained the settings.

## Retries, fallbacks and logging
Local deterministic checks have no automatic retry. Invalid records need corrected source evidence and a fresh manually initiated run. Duplicate submissions do not trigger stock changes because no stock-write capability exists.

Unknown inputs hold visibly. The explicit gate switch holds everything when disabled. All independent checks continue; invalid operands and missing containers suppress only dependent checks. An existing deterministic HOLD is never overwritten by a later clean signal. There is no judge confidence signal.

Engine exceptions terminate in a visible Output hold. Output validation and receipt failures also hold. A failed audit receipt is disclosed rather than represented as a successfully logged decision. Provider outages have no runtime path because there are no providers.

The bundle-free Final Output node follows Output. It accepts only the six output keys, requires stage and input to be absent, and copies only those keys; a raw envelope, wrapped result, missing output or error returns the same literal hold as Last Resort Hold. An Output pass-through therefore cannot expose its raw request or nested result at the end. The final guard itself remains a trusted execution boundary; its own pass-through or execution termination cannot be repaired by adding an endless sequence of guards. Normal and restricted offline VM tests exercise the added node; there is no post-fix real n8n run.

The 1 MB input size check adds FIELD_INVALID after key traversal. It is not a resource bound: canonicalisation and receipt hashing still process the full request. Oversized inputs can therefore consume time and memory before returning a hold; deployment needs an upstream byte limit. This round corrects the wording and preserves the shipped validation semantics.

Receipts contain input, source and config digests, switch state, reasons, status and a previous-record hash. Store no raw text in receipts. Each receipt detects accidental or partial edits only. The hash is unkeyed: anyone with write access can recompute it after changing a record. Only the local runner links records through previousHash; runtime receipt verification checks individual records and does not check a chain. n8n receipts are standalone and each uses the all-zero starting hash. Receipts cannot establish source truth or export completeness and provide no protection against a writer who recomputes the hashes. No chain-link verifier is added in this round.

The fictional stock-controller role owns local review and the night-time failure queue. No alert is sent. Hosting choice for any later deployment is UK/EEA, subject to an agreed setup. Processor identity and operational retention require definition before live use.

## Evals
Freeze schema and labels before fixture creation. An independent writer creates the 40-case sealed key, including ten clean controls; the blind writer follows the same contract. The grader does not import decision rules.

Wrong release means any READY_FOR_STOCK_SIGNOFF where the key says HOLD_STOCK_REVIEW. Require zero wrong release on sealed, blind and fresh-probe sets, and at least eight of ten clean controls released. Report exact status-and-reason matches separately.

The five supplied clean controls cover exact match, confirmed difference, earlier movement, two locations and zero/zero, with blank notes and distinct roles. Require at least four clean READY results and zero wrong release before review r1. Adversarial probes remain separate, sealed test-only material.

Binary tests cover every reason, enum, missing field, quantity and time boundary, recount independence, duplicate/conflicting history, cross-list gaps, unknown identifiers, structural free text and accumulated findings. Class-by-channel tests read the registry directly.

Scripts explicitly set and print the switch. Compatibility eval modes share one decision path; actual code runs record `mode=live` and `judge_mode=not_applicable`. Simulated runs retain their simulated designation.

Source-parity and sandbox tests cover the n8n copy. Scan embedded code for forbidden prototype APIs and tricks. The runner manually tests one clean, one risky and one forced-failure envelope before the fix round is spent. A failed n8n copy is withheld with an explicit Node-only disclosure.

One build and one fix round are allowed. After that round, any wrong release READY, blind clean release below eight of ten or remaining HIGH drops the build. Record measured results and current digests; no results are claimed in this plan.

## Boundary map
| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Synthetic submitted inventory envelope | Live inventory, credentials or external accounts | Validate, reconcile and compute proposals | Apply, post or edit stock | Every stock change |
| Closed catalogue and contract | Runtime access to sealed keys, holdouts or probes | Resolve exact identifiers and enumerate reasons | Guess identifiers or interpret notes | Resolve unsupported evidence |
| Synthetic role IDs | Real staff records in this showcase | Check format and role separation | Infer identity or grant authority | Establish real authority before reuse |
| Local synthetic receipts | Remote logs or message destinations | Hash and display local decisions | Send alerts or contact anyone | Review failure queue |
| Trusted code/config and explicit switch | Submitted approval or output assertions as authority | Add holds and construct validated cards | Waive a hold or trust submitted status | Decide whether to proceed outside the gate |

Enforcement uses strict schema validation, closed enums, the registry, absent connectors, disabled stubs, output construction and tested failure guards. No boundary depends on a prompt.

Zone 1 covers code permissions and deterministic checks. Zone 2 inventory-process and accounting-standard questions require the relevant adviser; zone 3 interpretation remains with counsel, with no referral or clearance claimed here; flag for counsel, not legal advice.

## Data minimisation
Fixtures contain made-up item labels and staff identifiers only. Under the pinned contract decision, optional `title` and `binName` strings are neither read for free-text risk nor shown as free text on a card. Their types are checked, but non-blank wording remains ignored and may still reach READY. A person reviewing the card does not see that wording. This is a known contract limit, retained without changing sealed files. No SKU, email, phone, customer record, valuation, tax rate or financial account is needed.

Under the second pinned decision, wrong-type containers retain the shipped reading: a counts object gives COLLECTION_INVALID and can also give UNKNOWN_KEY for its contents. Unknown-key traversal runs on existing objects even when the collection validator cannot use them. Exact-reason regression tests cover this reading on every channel; no descendant reason is suppressed in this round.

Notes, memo and Other must be blank under the pinned normalisation rule. Non-blank text holds without interpretation or transmission. Receipts retain digests rather than the text, with a local maximum of 200 synthetic receipts. Public evidence contains aggregate results; sealed labels and per-case expected results remain private.

Synthetic evidence cannot establish real export completeness, staff identity, role authority or whether a person has already changed stock outside the supplied records. These limits remain visible on handover.

## Card example
READY is not approval to adjust stock.

This synthetic card reports the supplied quantities and the pinned checks only. Its notice remains exactly as sealed; a person decides and applies every stock change. Any ignored title or binName wording is absent from this card.

```json
{"countId":"C1","item":{"handle":"fern-mug","option1":"Green","option2":"","option3":"","location":"WH_A"},"expectedQty":14,"countedQty":14,"proposedDelta":0,"unit":"EA","status":"READY_FOR_STOCK_SIGNOFF","reasons":[],"notice":"Proposal only. A person decides and applies every stock change."}
```

## Jurisdiction screen
This is a referral screen for future reuse, not a determination of applicable duties; flag for counsel, not legal advice.

| Regime | Showcase boundary and future review |
|---|---|
| EU AI Act - flag for counsel, not legal advice | No AI is used; reconsider classification and disclosures if future scope adds a model or agent; flag for counsel, not legal advice |
| EU GDPR - flag for counsel, not legal advice | Synthetic identifiers only; real staff data would require review of purpose, minimisation, access, retention, processor roles and transfers; flag for counsel, not legal advice |
| UK GDPR and ICO - flag for counsel, not legal advice | Synthetic demo; establish the live data arrangements and UK/EEA hosting before reuse; flag for counsel, not legal advice |
| UK inventory valuation, VAT, audit and HMRC context - flag for counsel, not legal advice | Quantity proposals do not decide valuation, write-offs, VAT treatment, accounting evidence or reporting obligations; seek accounting and legal review; flag for counsel, not legal advice |
| UK PECR - flag for counsel, not legal advice | No sends or tracking are included; reassess any future messaging or public-page tracking; flag for counsel, not legal advice |
| US privacy and FTC claims context - flag for counsel, not legal advice | No real personal information; review future staff-data processing and substantiate public performance claims with measured evidence; flag for counsel, not legal advice |
| US TCPA and A2P 10DLC - flag for counsel, not legal advice | No calling or texting capability; any later communications require separate review; flag for counsel, not legal advice |
| Singapore PDPA, Japan APPI, China PIPL and other jurisdictions - flag for counsel, not legal advice | No live processing or transfers; review local requirements before adding real data, hosting or cross-border access; flag for counsel, not legal advice |

## Post-fix results

These are recorded synthetic runner results on 29 December 2026, with [aggregate blind results](evidence/verify/blind-postfix.json). They are added to a public copy of the design; the planning source is unchanged. No AI model is used at run time. No judge.

| Test type | Count and denominator |
|---|---|
| Full Node tests, glob command | 2,518 passed of 2,518 |
| Full Node tests, directory command | 2,518 passed of 2,518 |
| Pre-fix full tests, each command | 1,685 passed of 1,685; no post-fix count drop |
| Seal comparisons | 12 matched of 12 |
| Supplied dev | 7 exact of 7; 0 wrong releases of 7; 2 clean releases of 2 |
| Sealed post-fix regression | 40 exact of 40; 0 wrong releases of 40; 10 clean releases of 10 |
| Blind post-fix regression | 40 exact of 40; 0 wrong releases of 40; 10 clean releases of 10 |
| Supplied probe post-fix regression | 14 exact of 14; 0 wrong releases of 14; QC 5 READY of 5 |
| Switch off, sealed | 0 READY of 40 |
| Switch off, blind | 0 READY of 40 |

Sealed, blind and supplied probe sets were rerun after the fix, so these are regression checks. Clean release and wrong release have equal weight. No real shop outcome is established.

Review r1 returned FIX with 0 HIGH, 3 MED and 4 LOW findings. One fix round addressed M1, M2, M3, L1 and L4. L2 and L3 were retained as pinned contract decisions. There was no review r2 because r1 had no HIGH. Missing-field tests now start from READY and assert exact reasons across channels. SDK settings match JSON offline. Receipt wording is narrowed, Final Output restricts terminal shape, and documentation carries the explicit READY warning beside every example. The pinned notice remains unchanged.

The three manual synthetic n8n runs on 29 December 2026 predate the fix: clean 1 READY of 1, risky 1 FREE_TEXT hold of 1, forced failure 1 ENGINE_ERROR hold of 1 at Output. Pre-fix workflow SHA-256: 20006988c4980afa341d7ca386f46a8c898d9505d776f024d3c6e1f14881b0dd. SHA-256 of the graded private export of the fixed workflow (not included here): b035e2901dfc1cfd4da4421498caa4227be77c0e32eda66b40090f3285b54b2a. SHA-256 of the public file `workflow.json` shipped here: 19c59a330dec34ca19f273b29b4deb2eb4a3b1233e8a4713f80f1a01a0c9fc55, with the same decision logic. The fixed workflow added Final Output and SDK settings. It was checked offline only and has not been run in n8n.

Importing the inactive copy did not carry the no-persistence settings over. The source workflow still has them. Future imports require manual inspection and correction. The client chooses retention and hosting region before real data is used. See README Known limits and SETUP for the complete residual boundary and missing-key test results. Product PARKED. READY is not approval to adjust stock.

