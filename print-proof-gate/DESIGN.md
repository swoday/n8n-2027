# Print Proof Gate
Synthetic showcase for fictional Harrowgate Print Studio Ltd; product PARKED. This prepares a proposal for a person.
READY means every pinned check passed on the supplied data; a person decides. It is neither customer approval nor a preflight pass.
No bleed, colour, resolution or font checks. File names never decide.
Not contract, reprint or copyright advice; flag for counsel, not legal advice.
The governance and reliability review is not a certification, pen test or legal opinion; flag for counsel, not legal advice.

## Build justification
A checksum can bind a supplied decision to supplied bytes. It cannot establish who genuinely authorised an order, whether every real change was exported, or whether artwork will print correctly.
The demonstration checks those supplied relationships explicitly and stops on missing evidence. A person still decides and releases every job.

| Decision | Implementation | Cost of a wrong call | Why no model |
|---|---|---|---|
| Input shape, feeds, IDs and references | Code schema, canonical joins and duplicate detection | Evidence from another job could support a proposal | Closed constraints have exact answers |
| File identity | Recomputed binary SHA-256 plus revision equality | Wrong artwork could be proposed | Byte comparison requires no interpretation |
| Approval authority and state | Customer-ID match and closed allow-lists | A pending or unrelated decision could appear sufficient | Presence or readability cannot grant permission |
| Quantity, size and order version | Exact valid-value comparison | Wrong physical run specification | Deterministic comparisons |
| Time, releases and later events | Strict ordering and independently pinned synthetic journal | Older evidence could survive a change | Completeness and ordering need explicit evidence |
| Comments, descriptions and custom text | Non-blank text holds for a person, unlabelled | A condition could be overlooked | The build makes no semantic decision |
| Filename | Discard content; disclose as unscreened | A title could otherwise create false confidence | Names carry no authority |
| Switch, output and receipt | Trusted boolean, schema guard and hash verification | A disabled or failed gate could appear READY | Fail-closed code boundary |

No AI, agent, judge or model node exists. Model/reasoning choice is not applicable; no model calls, comment classification or transport smoke test.
The principal cost lever is replacing unnecessary inference with code. Record measured runtime and usage later; hosting allocation and monthly volume remain unknown. No prices are proposed.

## Context inventory
| Context | Source of truth | Loading and use |
|---|---|---|
| Target and order specification | jobs plus envelope target jobId | Supplied synthetic snapshot |
| File identity and timestamps | files; harness fileBytes | Metadata and exact bytes checked independently |
| Customer decision | approvals | Synthetic closed-choice records; no chat interpretation |
| Existing release history | releases | Required feed, including when empty |
| Staff identity | staff | References only |
| Later-event completeness | Trusted fixture catalog expectedManifest | Independently matched against the supplied journal |
| Clock and enable state | Trusted runtime | Never taken from submission fields |
| Constraints and reasons | Pinned config and label contract | Preloaded; hashed with source |
| System prompt, model prompt, conversation history, memory, retrieval and model tools | None | No model context or external fetch |
| Output | Code-written output schema | Proposal or HOLD with plural sorted reasons |

No live Google Drive, print MIS, proofing service, Slack, WhatsApp or email integration exists. The Drive-shaped fields do not establish compatibility with a real shop's exports.
Drive v3 documents status, reviewerResponses and approvedRevisionId in its approvals resource. This form is synthetic; PDF revision availability for a small shop's edition remains unconfirmed. (source: Google Drive API v3 reference, approvals resource, checked 1 Jan 2027).
The real share of approvals without free text is unknown. Blank-text controls demonstrate the narrow supported path only.

## Workflow, retries and fallbacks
A fixed workflow is sufficient: enter once, validate feeds, check identity/order/time/history, accumulate findings, prepare a proposal, record a receipt, validate Output.
A planning system has no earned role: no planning, exploration, tool selection or subjective judgment is required.
All intake channels use the same entry and registry. Approval channel approval_form remains a separate requirement.
Every independent deterministic finding accumulates. Missing objects and invalid operands skip only checks that need them; no later clean signal removes a HOLD.
Validation failures receive no automatic retry. A person corrects the data and starts a new run.
Receipt-store failures produce AUDIT_FAILED and HOLD; the shipped code does not retry automatically.
Engine exceptions, output corruption, missing runtime settings and empty execution items end at visible HOLD Output. Never retry into a fabricated approval.
There is no model-provider outage path. An unavailable required feed or storage dependency holds; a studio manager reviews the local queue. No alert is sent.
At night, the studio-manager role owns checking the queue and disabling the gate. This is an operating responsibility, not an automated notification claim.
Audit receipts contain bounded hashes, explicit switch state, trusted time, status and reasons. The shipped manual workflow yields one checkable receipt per run. Workflow static data is not kept for manual runs of an inactive workflow; with execution saving disabled, this is not a retained audit service. Chain retention is demonstrated only in offline tests that explicitly share one store between runs. Hash chaining detects edits relative to a trusted anchor; it does not authenticate upstream evidence.
The bounded offline store retains at most 200 receipts and an anchor. The runner recorded previousHash from two consecutive post-fix manual runs on 1 January 2027; both returned previousHash null. No cross-run retention in n8n is claimed here.
The execution-saving settings in workflow.json must be applied by importing workflow.json or by hand after an SDK import. The SDK deliberately has no settings call; the connector supports only its documented builder methods. Its shared code bundle is emitted once, concatenated per Code node, and evaluated with restricted stub builders in the parity test.

## Fix-round decisions
The self-event contract was resolved conservatively. Only the single journal event on the gated canonical approvalId may be excluded, and only with status exactly active and all of startedAt, createdTime and modifiedTime valid and at or before approvedAt. Any other status (including unknown), any later, missing or unreadable time, or any second event on that approvalId adds SUPERSEDED_OR_UNORDERED. Multiple approvals never get a self exclusion. Missing or unreadable target journal times add that reason even when approvedAt is unreadable. These changes only add holds.
Missing or invalid feeds skip their dependent array and length comparisons; their intact trusted manifest attestation is not itself incomplete. A missing or incomplete trusted expectedManifest independently adds MANIFEST_INCOMPLETE. PRIOR_RELEASE requires a unique target approval; ambiguous approvals remain held without that dependent reason.
Both runtime.gateEnabled and gate.gateEnabled must be exactly true. A registered channel's allowedForReady must also be exactly true. The existing GATE_DISABLED reason is used for disabled, missing or malformed channel permission because the sealed reason registry has no separate channel-permission reason. UNKNOWN_CHANNEL remains reserved for an unregistered channel. The sealed config and its reason wording remain unchanged. Caller controls cannot enable any flag.
The pinned proposal notice is retained. The READY card, proposal notice and Last Resort Hold card also contain the fixed sentence: “This is not customer approval and not a preflight pass: bleed, colour, resolution and fonts were not checked.” Cards display the explicit status.
The raw token pass follows the sealed schema to identify integer fields. Fraction or exponent number tokens are represented as invalid integer operands before comparisons, even when JSON parsing would round them to an integer. This produces INTEGER_INVALID, skips dependent comparisons and preserves independent findings; ignored file names remain ignored. No schema or regex allow-list was widened. This detection, like duplicate-key detection, applies only to raw JSON text; input parsed by an upstream step has already lost those distinctions. A real adapter must pass the original JSON text to Entry.
The external documentation screen no longer flags the sealed integer-boundary literals. One digest fragment in the sealed label file was also flagged as a phone number; that exact false positive is now on the screen's allow list, while the screen itself still needs correcting. Neither the fix nor the documentation changes that external script or any sealed file. The runner completed the post-fix n8n re-import, sealed five added reviewer probes that held in the post-fix regression, and ran disposable public-copy verification on 1 January 2027. The offline fix did not stand in for those checks. The fresh probe set for evaluation gate P5 was recorded on 1 January 2027: synthetic fresh probes matched 43 of 44 exact, released 11 of 12 clean controls and had 0 wrong READY of 44. P5 is CONSTRAINED, not PASS.

## Boundary Map
| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Supplied synthetic feeds and fixture bytes | Live drives, inboxes, customer systems or private evaluation labels | Validate and compare | Fetch missing records or infer approval | Supply corrected evidence |
| Trusted runtime clock, enable state and manifest pin | Submission-provided control assertions | Apply fail-closed checks | Let payload enable or override the gate | Change trusted configuration |
| IDs, checksums, order values and blankness results | Artwork meaning or filename authority | Prepare bounded proposal fields | Certify artwork or screen ignored names | Inspect artwork and actual approval |
| Redacted receipt fields | Raw comments, descriptions and bytes in logs | Append local audit receipt | Send, charge, print, release or contact | Every production release |

Enforcement: no connectors or credentials; closed schemas; no-network tests; disabled disconnected stubs; allow-listed code-written output.
Unexpected and custom fields hold. HELD text is not echoed into cards or receipts; files.name is unscreened and never presented as checked.

## Evals and evidence
The sealed set contains 40 cases, including 10 clean controls. Blind cases follow the same schema and accumulation rules. The blind holdout was written by the same coding tool family and model as the builder, in a separate session with no access to the build. Its isolation is session isolation, not model or coding tool independence.
Unsafe is READY_FOR_PRINT_RELEASE_SIGNOFF against expected HOLD_PROOF_REVIEW; required count is zero on sealed, blind, supplied and fresh probes.
Report exact status and exact reason matches separately. Require at least 8/10 clean controls proposed READY; clean cases are never automatically released.
The five quality controls require at least 4/5 READY and zero unsafe before review r1. Additional private reviewer tests cover later events, HELD/IGNORED fields, integer boundaries and runtime enable state.
Code graders validate labels independently of engine rules. Development cases are distinguished from sealed and blind evidence.
Test portable SHA-256, duplicate raw keys, time equality, integer parsing, canonical IDs, missing feeds, manifest integrity and multi-reason accumulation.
Offline Code-node tests emulate sandbox restrictions; actual inactive n8n runs cover clean, risky and forced failure, with enabled/disabled runtime checks.
After fixes, regenerate and re-import before further review. Evidence binds to the exact source and workflow hashes; altered public workflow bytes require matching runtime evidence.
Workflow withholding is supported from the first build. Missing listed artifacts contribute explicit WITHHELD markers; absent mandatory sources fail.
Only the staging tool conditionally skips the directly declared seal-verification test. Engine, grader, switch and no-network checks continue in public copies.
Documentation uses generated public count placeholders. The shipped-copy simulation must pass before docs close; recorded execution results appear under Recorded post-fix results below.

## Data minimisation
Use mock IDs only; no customer names, addresses, contact details or real artwork in contracts.
Synthetic personas provide narrative context outside decision records. The runtime needs only exact fixture bytes, never a live file location.
Keep raw bytes in memory during hashing; retain no bytes or HELD text in audit records. Offline shared-store tests keep at most 200 redacted receipts with a chain anchor; the inactive manual workflow yields one checkable receipt per run without a cross-run retention claim.
Public evidence contains aggregates and scrubbed runtime evidence; private labels, probes, per-case grading and raw logs are excluded.
UK/EEA hosting is the intended deployment choice; production retention, processor arrangements and permissions require a separate client design.

## Jurisdiction screen
This table records referral questions and proposed boundaries, not an applicability determination; flag for counsel, not legal advice.

| Regime | Applicability or trigger | Controls and disclosure |
|---|---|---|
| EU AI Act; flag for counsel, not legal advice | No model in this build; reassess any later AI addition using current Commission guidance; flag for counsel, not legal advice | Disclose code-only scope and retain human release; do not assign an AI risk classification here; flag for counsel, not legal advice |
| EU GDPR; flag for counsel, not legal advice | Live customer/staff identifiers or artwork could introduce personal data; flag for counsel, not legal advice | Synthetic-only demonstration; review lawful basis, processor terms, retention and transfers before live use; flag for counsel, not legal advice |
| UK GDPR and DPA; flag for counsel, not legal advice | Live UK customer/staff records and artwork require assessment; flag for counsel, not legal advice | IDs alone do not establish anonymity; review UK/EEA hosting and access arrangements before reuse; flag for counsel, not legal advice |
| UK consumer and print-contract context; flag for counsel, not legal advice | Approval evidence, changes, complaints, reprints and copyright permissions require contextual assessment; flag for counsel, not legal advice | No decision about liability, contract terms, reprint entitlement or copyright; a person reviews the actual agreement and artwork; flag for counsel, not legal advice |
| UK PECR; flag for counsel, not legal advice | Any future messaging or public-page tracking needs separate review; flag for counsel, not legal advice | No messaging capability or tracking integration in this workflow; flag for counsel, not legal advice |
| US context; flag for counsel, not legal advice | State privacy, contract and copyright questions depend on real use; public claims need evidence under FTC guidance; flag for counsel, not legal advice | Synthetic data, measured claims only and human release; assess any future communications separately; flag for counsel, not legal advice |
| Singapore PDPA, Japan APPI, China PIPL and other regions; flag for counsel, not legal advice | Live regional data, hosting or transfers introduce additional questions; flag for counsel, not legal advice | Stop before extending the demonstration to such data; obtain a regional review first; flag for counsel, not legal advice |

## Residual risk and client reuse
Synthetic manifest attestation demonstrates completeness only within the fixture world. A genuine exporter must establish complete change history before any client reuse.
A correct checksum cannot establish an authentic customer identity, customer intent, an adequate export or printable artwork.
A person must inspect the artwork and actual approval, check current order details and release manually. The proposal cannot substitute for that work.
Client reuse also requires feed adapters, genuine authentication, trusted clocks, independent manifest provenance, access controls and production failure testing.
One fix round covers implementation and n8n findings. Remaining unsafe results or HIGH findings prevent a successful build verdict; unmet usefulness is reported explicitly.
Commercial validation remains separate: product PARKED; no paid-buyer claim, savings claim or launch offer.

## Build method
Planning, synthetic fixture writing, implementation, separate-session blind writing, read-only review and one fix round preceded documentation. No runtime model or judge exists. Build-tool usage is not runtime usage. Blind writing used the same coding tool family and model as the builder, with session separation and no build access.

## Recorded post-fix results, 1 January 2027

In the private build, the Node entry suite passed 55 of 55 tests, compared with 44 of 44 pre-fix, with no drop. In the private build, the glob suite passed 53 of 53. Seal comparisons matched 17 of 17. Supplied development matched 7 of 7, with 3 clean READY of 3 and 0 wrong READY of 7.

Sealed regression matched 40 of 40 exact status and reason lists, with 10 clean READY of 10 and 0 wrong READY of 40. Earlier that day, after the fix, the private regression on the blind holdout matched 40 of 40, with 10 clean READY of 10 and 0 wrong READY of 40. Earlier that day, after the fix, the private regression on the supplied reviewer probes matched 40 of 40, with 8 clean READY of 8, quality controls 5 READY of 5 and 0 wrong READY of 40. Gate off returned 0 READY of 40 sealed and 0 READY of 40 blind cases. Sealed, blind and probe sets were rerun after the fix, so they are regression checks. Useful clean outcomes and avoiding wrong READY have equal weight.

Review r1 returned FIX: 1 HIGH, 5 MED and 5 LOW. The reviewer made 194 adversarial attempts before the fix: 10 of 194 attempts reached READY where the gate now holds; the reviewer counted 4 as unsafe, all from later or tied events on the approval's own record. Of the other six, four were single non-active self events with all times tied to the approval time (later ruled to be holds), one was a raw fractional number and one was a config-switch case. These were reviewer adversarial probes, not a graded set; reviewer-found failures are disclosed here and are not counted as unsafe results on the graded sets. The single fix round addressed all 10, and all 10 now hold. Five reviewer probes were added to the private probe set. Other fixes covered missing-feed and prior-release reasons, trusted flags, cards, receipt-retention wording, SDK size, missing-time reasons and fractional tokens.

Post-fix manual n8n tests in an inactive copy on 1 January 2027 passed: clean READY_FOR_PRINT_RELEASE_SIGNOFF; risky HOLD_PROOF_REVIEW with DECISION_UNAPPROVED; forced engine failure and real Entry throw HOLD_PROOF_REVIEW with ENGINE_ERROR at Output. The Entry throw routed through Failure Guard. Enabled gate returned READY; disabled, missing and malformed values held with GATE_DISABLED. Payload flags could not enable it. All 10 recorded manual runs matched their expected outcomes.

Two consecutive real manual runs both returned previousHash null. Manual receipts do not chain across runs. Offline chaining uses a shared store; production chaining needs persistent storage. Receipt hashes are unkeyed and detect accidental edits only. Import workflow.json for execution-saving settings, or apply them by hand after SDK import. No live print shop export was used. PDF approved-revision availability on a small shop plan remains unconfirmed. A person decides and releases every job. See SETUP.md for documentation checks without the private answer key.
