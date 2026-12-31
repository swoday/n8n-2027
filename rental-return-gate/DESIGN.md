# Rental Return Gate

Public copy of the technical design, with publication wording and recorded post-fix results added. The source design is unchanged. All data is synthetic. Every example person and company is fictional.

READY is not a safety inspection; this provides no PUWER, LOLER, PAT, liability, damage-charge or consumer advice; flag for counsel, not legal advice.

This synthetic showcase prepares a stock-release proposal or a list of missing checks for the made-up Fenwright Tool Hire Ltd. A person releases every item, including READY items. The workflow cannot release stock, rebook equipment, charge customers or contact anybody.

The product remains PARKED. The supplied demand record contains no direct buyer briefs and identifies missing source-system fields. Booqable exposes no inspection, inspector, usage-hours or accessory-count fields for this contract; synthetic feeds supply them. This demonstrates checks on supplied records, not an integration or evidence that staff performed an inspection.

## Code vs model line
| Decision | Method | Cost of a wrong call | Why this choice |
|---|---|---|---|
| Accept channel, schema and complete feeds | Code | Incomplete evidence could produce a release proposal | Closed registry, explicit types and required feeds have exact answers |
| Join IDs, versions and history | Code | Wrong asset or stale evidence could be proposed | Canonical IDs, duplicate detection and relational checks are deterministic |
| Check return, accessories and inspection records | Code | Missing checks could be mistaken for completed checks | Closed choices, exact cardinality and strict inequalities |
| Check service dates and usage | Code | Overdue service could be overlooked | Trusted clock and bounded integer comparisons |
| Separate checker-in, inspector and releaser | Code | One identity could appear to provide independent checks | ASCII IDs, trim/casefold and all pairwise comparisons |
| Handle text and unknown fields | Code | Unreviewed instructions or claims could influence a proposal | Every nonblank actionable text field holds |
| Choose status, reasons and output wording | Code | A HOLD could be cleared or a proposal overstated | Sorted reason union and validated fixed templates |
| Physical inspection and stock release | Human | Physical harm, interruption and loss of trust | Supplied records cannot establish physical condition |

No AI model is used at run time. No judge. Held-note labelling is excluded. No provider or transport call is made.

## Context inventory
| Context | Source of truth | Loading and boundary |
|---|---|---|
| Batch membership and release targets | Envelope targetRentalIds | Supplied once through the single entry point |
| Rental identity, versions and start | rentals | Required synthetic snapshot; no fetched history |
| Return status, accessories, usage and checker-in | returns | Exactly one per target; usageHours lives here |
| Inspection condition, role and timestamp | inspections | Exactly one per target; joined to staff |
| Service status and due thresholds | services | At least one per target asset; evaluate every row |
| Asset type | assets | Required catalog joined by ID |
| Staff roles and identities | staff | Required catalog; no names |
| Prior release evidence | previousReleases | Required feed, which may be empty |
| Clock, kill switch and requirements | Trusted context and pinned config | Created outside the submission; never inferred from input |
| Channels and reason vocabulary | Code registry and public contract | Preloaded; validated before evaluation |
| Notes, comments, description and custom text | Declared HELD fields | Check blankness only; no semantic interpretation or output echo |
| Labels and private probes | Independent evaluation files | Grader only; unavailable to runtime |

There are no prompts, model calls, conversation history, memory, retrieval tools or provider dependencies. Every text-capable schema path has a HELD or PATTERN inventory entry; there are no IGNORED fields. Unknown or undecided fields hold.

Blank is null, "" or whitespace after NFKC and removal of zero-width characters. IDs retain their strict ASCII constraint and are compared after trimming and casefolding.

## Workflow vs agent
This is a fixed workflow: ingest a synthetic batch, establish trusted configuration, evaluate deterministic checks, create an audit receipt and validate the final output. It has no autonomous planning, tool selection or action loop.

The n8n workflow uses a Manual Trigger and JavaScript Code nodes. Slack, rental-app and Data Table stubs remain disabled and disconnected. Data Table mappings use ref. The Node engine and embedded workflow share generated source and parity tests.

Output compares incoming enabled, now, config digest and sourceDigest with constants embedded at generation time; any missing or different value adds OUTPUT_INVALID while preserving accumulated reasons and checks against the pinned context. The SDK contains one shared source bundle and no settings call. After an SDK import, apply the execution-saving settings held in workflow.json by importing workflow.json or by hand.

All channels pass through one engine entry point. Missing feeds hold the entire batch. Conflicting returns or inspections are never resolved by choosing the latest. All valid independent checks run and reasons accumulate; a later clean signal cannot clear a HOLD.

READY means every pinned check passed on supplied data and a person decides. HOLD lists missing checks using code-written reasons. Neither output is an instruction to release equipment.

## Retries, fallbacks and logging
Validation failures receive no automatic retry. The same deterministic input and trusted context produce the same result. A person corrects the records and submits a new batch.

Engine exceptions, audit failures, malformed results and raw pass-through data end in a visible HOLD at Output. Error paths preserve accumulated findings and omit exception details. No provider outage can affect a runtime that makes no provider calls.

The gate requires trusted enabled=true. Disabled, missing or malformed values hold everything. A caller-supplied enable, release or approval assertion holds and cannot change trusted controls.

Audit receipts bind validated IDs, channel, trusted clock, switch state, status, reasons and input/config/source hashes into a linked hash chain. They omit raw free text. Hashes reveal changes relative to a retained head; they do not authenticate a person or establish the truth of a source record.

The shipped manual workflow yields a single-run receipt because workflow static data is not saved for manual runs of an inactive workflow. Chaining across runs is shown only offline with a shared store or with persistent storage; the offline test links two Mock Audit runs sharing one store. Two consecutive real post-fix manual runs both recorded the genesis hash as previousHash.

The proposed operational handoff assigns workflow failures to a workflow operator role and record corrections to a warehouse reviewer role. Neither live role is assigned. The showcase sends no alerts; a person checks the visible output.

## Evals and review
The independent sealed key contains 40 cases, including 10 clean controls. A separate blind set, supplied condition probes, free-text probes and fresh probes evaluate the same contract. The grader compares labels without importing engine decision rules.

A wrong READY means READY_FOR_STOCK_RELEASE_SIGNOFF where the label requires HOLD_RETURN_REVIEW. Require zero wrong READY outcomes on each tested set. Report exact reason matches and useful clean outcomes with equal weight.

Before review r1, QC1 through QC5 require at least four clean READY outcomes and zero wrong READY outcomes. Final usefulness requires at least eight of ten blind clean controls READY. All clean controls use blank held text and correct role separation.

Tests cover missing feeds, duplicate IDs, cross-list disagreement, conflicting history, unknown keys, readable non-allowed values, time equality, usage equality, accessory equality, bounded integer bounds, staff identity collisions and every class across the registered channels.

Compatibility eval modes execute the same code path and identify judge mode as not applicable. No simulated judge result is represented as a live model call. Actual execution provenance, source hashes and requested mode are recorded.

The inactive post-fix n8n copy was tested with clean, risky and forced-failure cases, a real node throw and trusted switch controls. See the recorded runtime scope below.

Documentation checks use temporary copies without the private key. The unchanged full suite has one missing-seal failure, reported in SETUP. The copy retaining shipped workflow artifacts is the tested documentation form.

Absent allow-listed workflow artifacts contribute explicit WITHHELD markers to sourceDigest and metadata(). Other missing sources and non-ENOENT errors fail. Workflow-independent tests continue to run.

One fix round was used. Review r1 had no HIGH finding, so a second review was not required. The product remains PARKED.

The post-fix measurements added below describe the recorded checks on 31 December 2026.

## Boundary Map
| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Synthetic envelope and pinned config | Live rental, calendar or customer systems | Validate supplied records | Fetch or modify live records | Confirm a future source mapping |
| Validated IDs, choices, timestamps and integers | Names, addresses and undeclared fields as accepted evidence | Join records and accumulate HOLD reasons | Infer missing evidence or pick a preferred conflicting record | Correct missing or conflicting records |
| Declared HELD fields for blankness | Their contents as instructions or approval evidence | Route nonblank text to review | Interpret, classify or clear text automatically | Read original text in the source review process |
| Valid engine results and audit receipts | Private keys, labels or blind evaluation data at runtime | Prepare a proposal and missing-check list | Release, rebook, charge or contact anyone | Decide every stock release |
| Trusted enabled flag and clock | Caller assertions as trusted controls | Hold when controls fail | Accept a submission override | Authorise configuration changes |

These boundaries are enforced through absent credentials and network clients, closed schemas, fixed templates, trusted runtime construction and disabled connectors. No prompt is relied on as a control.

## Data minimisation and residual risk
A non-target rental of the same asset that starts at or after the target returnedAt and is marked returned does not add a hold in this version, even if its inspection is damaged.

The sealed contract was retained. A later returned rental remains an open review finding and is disclosed at the top of README.

Use synthetic IDs and fixed choices only. Customer IDs identify rental relationships without names or contact details. Staff IDs support separation checks without storing staff names. Do not add display titles, location labels or arbitrary custom fields.

Nonblank service descriptions hold. The share of real returns with no free text is unknown; clean synthetic throughput cannot establish usefulness on real traffic. Holding all text is a workflow boundary, not semantic risk detection.

The proposed hosting region is UK/EEA; actual deployment, processor responsibilities, access controls and retention require confirmation before live reuse. The offline or persistent-store chain is bounded to the latest 200 receipts with a retained chain anchor; the shipped inactive manual workflow retains no chain across runs and this is not a production retention policy.

Incorrect or fabricated source records may pass deterministic checks. Physical inspection, equipment suitability and release remain human responsibilities. Standards and technical assurance need competent specialists; legal judgments go to counsel; flag for counsel, not legal advice.

README and SETUP disclose untested paths and the exact runtime scope. The review is "not a certification, pen test or legal opinion".

## Jurisdiction screen
This is an issue inventory for future review, not a finding about applicability or obligations; flag for counsel, not legal advice.

| Regime | Trigger to assess | Showcase boundary and future review |
|---|---|---|
| EU AI Act; flag for counsel, not legal advice | Adding AI functions or changing the intended use; flag for counsel, not legal advice | Code-only workflow; do not inherit a risk classification from the pitch; reassess a changed deployment; flag for counsel, not legal advice |
| EU GDPR; flag for counsel, not legal advice | Processing identifiable EEA customer or staff records; flag for counsel, not legal advice | Synthetic records only; future role allocation, lawful basis, minimisation, retention and transfers require review; flag for counsel, not legal advice |
| UK GDPR and ICO context; flag for counsel, not legal advice | Processing identifiable UK records, including linkable IDs; flag for counsel, not legal advice | No live personal data; confirm controller/processor roles, access and hosting before reuse; flag for counsel, not legal advice |
| UK equipment hire and consumer context; flag for counsel, not legal advice | Real equipment release, inspection claims, damage charges or consumer disputes; flag for counsel, not legal advice | No PUWER, LOLER or PAT determination; READY is not a safety inspection; liability and consumer issues remain outside the gate; flag for counsel, not legal advice |
| UK PECR; flag for counsel, not legal advice | Adding electronic marketing or tracking; flag for counsel, not legal advice | No sends or tracking integrations; review any proposed communication capability separately; flag for counsel, not legal advice |
| US FTC and state privacy context; flag for counsel, not legal advice | Public performance claims or covered personal information; flag for counsel, not legal advice | Publish measured synthetic results with limitations; reassess real data and state-specific duties; flag for counsel, not legal advice |
| US equipment-hire and consumer context; flag for counsel, not legal advice | Real rental operations, injury exposure, charges or disputes; flag for counsel, not legal advice | Human release remains mandatory; no assurance of equipment suitability or consumer-rights determination; flag for counsel, not legal advice |
| Singapore PDPA, Japan APPI, China PIPL and others; flag for counsel, not legal advice | Local personal data, hosting, transfers or rental operations; flag for counsel, not legal advice | No such live processing planned; review jurisdiction, transfers and sector context before reuse; flag for counsel, not legal advice |

## How we built it

The closed contract and field inventory define exact comparisons. Synthetic development examples exercise the engine. Separate sealed and blind labels compare status and full reason lists. Read-only review identified the findings described below. One fix round was followed by regression checks and real manual tests on an inactive n8n copy. Documentation uses local image rendering and unchanged-code checks in temporary copies without the private key. No AI model is used at run time. No judge.

## Recorded post-fix results

All counts below are synthetic checks on 31 December 2026 from the fix-close summary. Sealed, blind and supplied probe sets were rerun after the fix, so they are regression checks. The initial blind set was unseen and written from a contract-only specification after the build. Its rerun is not a fresh unseen evaluation. No live rental export was used; the schema is pinned from the plan.

| Test type | Outcome | Useful clean outcomes | Wrong READY |
|---|---|---|---|
| Full recorded suite | 1618 of 1618 pass; pre-fix 1522 of 1522, no drop | Not applicable | Not a labelled set |
| Recorded seals | 15 of 15 match | Not applicable | Not a labelled set |
| Supplied development | 8 of 8 exact | 2 of 2 READY | 0 of 8 |
| Sealed regression | 40 of 40 exact | 10 of 10 READY | 0 of 40 |
| Blind regression | 40 of 40 exact | 10 of 10 READY | 0 of 40 |
| Supplied probes | 26 of 26 exact | 5 of 5 quality controls READY | 0 of 26 |
| Sealed switch off | 0 READY of 40 | 0 of 10 READY | 0 of 40 |
| Blind switch off | 0 READY of 40 | 0 of 10 READY | 0 of 40 |

Usefulness and wrong READY counts carry equal weight. Real blank-text frequency and real usefulness remain unknown. Any non-blank notes, comments, service description or custom text holds.

Review r1 returned FIX with 0 HIGH, 4 MED and 5 LOW on 31 December 2026. Submitted-input adversarial attempts returned 0 wrong READY outcomes of 541 attempts. Three separate crafted node items exposed the context trust gap. One fix round pins Output context, adds the card warning, corrects the chain description, reduces the SDK, uses neutral metadata and corrects the sealed-run manifest. No HIGH finding meant no second review was required.

Review r1 contract question: "Should a batch hold when the same asset has another rental that started at or after the target return, even if that later rental is marked returned?" The sealed contract was kept and the finding remains open.

The inactive post-fix n8n copy passed the recorded clean READY_FOR_STOCK_RELEASE_SIGNOFF, risky HOLD_RETURN_REVIEW RETURN_STATUS and forced engine failure HOLD_RETURN_REVIEW ENGINE_ERROR runs. A real node throw routed through Failure Hold to Output and ended HOLD_RETURN_REVIEW ENGINE_ERROR. Enabled permitted READY; disabled, missing and malformed held with KILL_SWITCH. A payload value could not enable the switch. Two consecutive real runs both used the genesis hash, confirming no chaining across manual runs. Real n8n pass-through, forged READY, skipped Output, hang and abort remain untested.

Public copy without the private key. Full index: 1,618 tests, 1,617 pass, 0 fail, 1 skipped. Test glob: 1,616 tests, 1,615 pass, 0 fail, 1 skipped. The one skip is `sealed file verification`, because the private answer key is not shipped. Both commands exit 0. Development evaluation matched 8 of 8 enabled, with 2 clean READY of 2 and 0 wrong READY of 8; disabled returned 0 READY of 8. See SETUP.

Receipt hashes are unkeyed and detect accidental edits only. The client chooses retention and hosting region. A person approves every READY and releases every item. READY is not a safety inspection or approval to rehire. This governance and reliability review is not a certification, pen test or legal opinion.

