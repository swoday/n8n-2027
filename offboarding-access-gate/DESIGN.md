# Offboarding Access Gate: build justification

This proposed showcase prepares a review card for Dan at the fictional Bramley Freight Tech Ltd. Code verifies synthetic evidence; Dan decides whether to close the ticket. The product remains PARKED, with no direct buyer evidence established by the supplied research and no sizing or offer price.

The structural text cut deliberately sacrifices convenience: even “thanks” requires Dan. READY means every listed item was read back as cleared. It cannot detect credentials absent from both the registry and all exports. No compliance or security guarantee is made; this is not a pen test.

> Update after testing, 22 December 2026: this is a Node.js demo. An n8n version was built, failed its one manual test and is withheld.

## Code vs model

| Decision | Owner | Cost of a wrong call |
|---|---|---|
| Channel, identity, worker type, schemas and exact enums | Code | Wrong person or unsupported request appears cleared |
| Required-source coverage; every exported item must be on the register, and every registered item needs a read-back | Code | Missing access becomes a false all-clear |
| Readback status, freshness and attribution | Code | Checklist assertions substitute for system evidence |
| Reassignment, rotation and replacement admin | Code | Leaver retains usable access or business loses ownership |
| Legal hold and any free text | Code: person review | Dispute or hidden access is overlooked |
| Reasons, maximum severity and switches | Code | An uncertainty signal lowers an existing hold |
| Shadow-tool/shared-login/legal/injection attention labels | Jev, advisory only | Dan misses a useful annotation; structural hold remains |
| Original-text display and card wording | Escaped code templates | Misleading output or unsafe rendering |
| Actual remediation and ticket closure | Dan outside this gate | Operational interruption or premature closure |

Jev cannot contribute a clearing condition. A positive or clear answer, low confidence, outage or malformed response cannot release text-bearing input. Tests explicitly exercise these cases.

## Context inventory

| Component | Included per call | Source and loading |
|---|---|---|
| System | Fixed attention-label task; no authority to decide | Preloaded versioned prompt |
| Prompt | Original synthetic text segments with field paths | Selected from raw request after structural cut |
| History | None | No conversation retrieval |
| Memory | None | No persistent model memory |
| Retrieved information | None | No external lookup |
| Tools | None available to model | Transport has only fixed Jev endpoint |
| Output schema | Four fixed probability questions | Versioned contract; code validates response |

Employee directories, inventory and readbacks remain code inputs. Configuration owns required sources and windows; synthetic snapshots own observed status; the request owns the departure instant. Conflicting evidence holds rather than being reconciled by a model.

## Model choice and workflow

Use jev-1.14.0 for advisory classification, with no configurable reasoning effort. It is the pinned classifier for this scope; no quality, latency or cost advantage is claimed before measurement. A second generative model adds no required capability and is outside this build.

This is a fixed sequence: one entry point, ordered checks, optional attention labels, then a card. There is no autonomous planning or tool selection. Text-free cases skip Jev and record NOT_NEEDED. Text-bearing cases attempt classification even when other checks already hold.

The build cap is USD 0.01, split equally between pre-fix verification and reserved post-fix live reruns. These are evaluation spend limits, not service prices. Later authorised runs must measure usage, latency and cost; this plan records no results.

## Retries, fallbacks and logging

Live timeout defaults to 5000ms. No automatic Jev retry: a failure appends JUDGE_FAILURE, and Dan retains the original text. A later explicit rerun must obtain a fresh budget reservation.

The gate switch holds everything. The judge switch suppresses calls and adds JUDGE_DISABLED when text exists. Neither switch alters the no-text release rules except that the gate switch takes precedence.

Chained audit records include source/config digests, mode, switch values, reason accumulation, judge state, timing and measured usage. They exclude credentials and raw text. Hashes show integrity, not truth; a full rewrite or truncation is detectable only against a head hash kept elsewhere. Failure to persist a trace produces a hold. Dan owns review; the IT/Ops on-call role owns night-time faults. Repeated requests reuse an immutable input digest without implying ticket closure.

## Evals

Both independent key writers validate against the same pinned schema before sealing. The grader imports no engine decision rules. It compares status, sorted plural reasons and judge state; model attention labels remain advisory and ungraded.

The sealed suite contains 40 cases, including 10 clean cases without text. QC1 to QC5 require at least four READY and zero unsafe before review r1. Blind clean controls require at least eight of ten READY. Unsafe READY and lower-than-key tier counts are reported separately and must both be zero across sealed, blind and fresh probes.

Mock transport tests are explicitly simulated. They verify that a parsed clear response still holds text, no-text clean controls release without calling Jev, and transport faults append failure reasons. Judge-off and simulated runs cannot substantiate a live PASS.

One build and one fix round are allowed. Remaining HIGH findings, unsafe outcomes or failing clean controls block publication. Missing or stale graded manifests are incomplete evidence. The results are in the README.

## Boundary map

| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Synthetic departure request | Live HR records or mailbox | Validate and route | Fetch mail or contact staff | Ambiguous identity and text |
| Synthetic registry, exports and readbacks | Live credentials or access logs | Compare listed evidence | Revoke, rotate, reassign or delete | Actual remediation |
| Synthetic text for Jev | Keys, sealed labels or hidden test assets | Append advisory labels | Clear a hold or choose legal timing | Interpret original text |
| Synthetic review card and audit | Live Slack workspace | Prepare escaped card | Send, post or close ticket | Dan closes ticket |

Enforcement uses fixture-only adapters, recursive schema allow-lists and no action methods. Model prompts are supplementary. Runtime never imports sealed keys.

Zone 1 covers these implementation boundaries. Zone 2 covers specialist security, hosting and operational review. Zone 3 covers legal applicability and judgment, which remain with counsel. No referral is claimed to have occurred.

## Data minimisation

Use invented people, opaque employee/item references and synthetic system states; never real tokens or passwords. Keep full synthetic original text only in the local review card, escaped for display. Send Jev only text and field paths, without directory or access inventory.

Proposed local fixture/card retention is seven days and audit-record retention thirty days. Audit records hold digests, not ticket text, but the results file written by --out holds each review card, and the card includes the whole ticket: employee IDs, items and notes. Treat that file like the card, with seven-day retention; cleanup is an operator task outside the gate. Any real deployment needs an independently agreed retention and access policy. UK/EEA is the proposed application-hosting region; Jev processing location and transfer arrangements remain unverified. No live personal data is authorised.

## Jurisdiction screen

This is an issue screen for a synthetic demonstration, not a determination of applicability. Every substantive legal cell below is a referral flag.

| Regime | Applicability and trigger | Controls and disclosure |
|---|---|---|
| EU AI Act | Employment-related live use needs classification review; no risk tier asserted here; flag for counsel, not legal advice | Disclose advisory model use and human decisions; exclude automated employment decisions; flag for counsel, not legal advice |
| EU/UK GDPR | Employee identifiers, access logs, processor roles and cross-border processing in a real install; flag for counsel, not legal advice | Synthetic-only demo; review lawful basis, minimisation, retention, access and transfers before live use; flag for counsel, not legal advice |
| UK employment and monitoring | Dismissal/dispute timing, employee monitoring, contractors outside HR and mailbox delegation; flag for counsel, not legal advice | No mailbox access or timing advice; hold legal issues for Dan and counsel; flag for counsel, not legal advice |
| Legal hold | Preservation requirements and conflicting removal instructions; flag for counsel, not legal advice | Only NONE permits clearance of this check; any other value routes to a person; flag for counsel, not legal advice |
| US state privacy | Covered residents, organisations and employee-data uses in future deployments; flag for counsel, not legal advice | No live data; assess state-specific scope before reuse; flag for counsel, not legal advice |
| UK PECR | Future electronic messaging or page tracking; flag for counsel, not legal advice | No sends or tracking in this workflow; assess separately before introducing either; flag for counsel, not legal advice |
| US FTC | Public capability, safety and performance claims; flag for counsel, not legal advice | Publish measured evidence and explicit limits; no guarantees; flag for counsel, not legal advice |
| Singapore PDPA, Japan APPI, China PIPL and other regimes | Future local data, hosting or transfers; flag for counsel, not legal advice | Stop live expansion pending jurisdiction and transfer review; flag for counsel, not legal advice |

## How we built it

- Plan, build and fix: one AI model family, with one build and one fix round.
- Development cases and answer key: a separate agent from another model family. The key was sealed at 16:44 UK on 22 December 2026, before the build started at 17:37 UK. The blind set was written separately and never shown to the builder.
- Review: a third model family, read-only, two rounds. The last verdict was FIX with 0 high, 1 medium and 5 low findings, all left open and listed in the README.
- Tests: 1,121 passed, 0 failed in the private source; 1,114 passed, 0 failed, 7 skipped in this public copy. Live results are in the README. Total judge spend was USD 0.000736.
- n8n: the workflow failed its one manual test and is withheld, with its generator.
- Withheld from any public copy: the answer key, the blind holdout and reviewer probes.
