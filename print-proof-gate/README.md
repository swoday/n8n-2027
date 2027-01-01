# Print Proof Gate

This is an inactive tested copy: this exact workflow.json (sha256 abb2d1a665a7) passed 3 manual n8n runs (clean, risky, forced failure) on 2027-01-01; not production-ready, no credentials or sends.

## Open findings

Read-only review r2 returned FIX with no HIGH findings. It confirmed that the main round 1 defect is closed and found no new path to a wrong READY within the gate's own checks. Its two MED and three LOW findings are listed here:

1. **MED: round 1 results were understated in the documentation.** The earlier wording reported 4 of 194 attempts as wrong READY and four added reproductions. The recorded round 1 review had 10 hold attempts that reached READY: 4 counted by that reviewer as unsafe, 4 tied non-active self events later ruled holds, 1 raw fraction and 1 config-switch case. These reviewer adversarial probes were not a graded set. The documentation now reports all 10 and the five reviewer probes added; see Results. No separate review has checked this documentation correction.
2. **MED: evaluation gate P5 was INCOMPLETE at review r2; it is now CONSTRAINED, not PASS.** The missing evidence was recorded after review: `evidence/fresh-probe-run.json` and `evidence/public-aggregates.json` now point to the recorded runs. See Results.
3. **LOW: duplicate-key and fractional-number detection works only on raw JSON text.** If an upstream step parses the JSON first, a duplicated decision or a fractional number can reach the gate already collapsed and return READY. The shipped workflow uses fixed synthetic objects, so this does not occur in it. A real client adapter must pass the original JSON text to Entry, not a parsed object.
4. **LOW: stale wording in DESIGN.md.** Three lines described completed work as still pending or said no execution results were claimed. Those lines have been updated; no separate review has checked this documentation correction.
5. **LOW: false positive in the gate's phone-number screen.** The screen flags a fragment of a digest in the sealed label file. The screen itself needs correcting. That exact match is listed with its reason in the gate's phone screen allow list; the sealed file is unchanged.

Check that the supplied approval, artwork bytes and order agree before a person signs off a print job.

**Constrained showcase, parked, no offer.** All data is synthetic. Harrowgate Print Studio Ltd and every other example business or person are fictional. Approvals, quantity and size sit outside a file store's own checksum, so a real feed needs an approvals and order source.

READY is not customer approval and not a preflight pass: bleed, colour, resolution and fonts were not checked. This is not contract, reprint or copyright advice.

Any non-blank approval comment, file description, note or custom text holds for a person. Annotated approvals hold. File names are never read and never decide. `files[].name` is ignored and unscreened.

Receipts do not chain across manual n8n runs. Two consecutive real runs both returned `previousHash: null`. Chaining is shown only offline with a shared store, or would need persistent storage.

The blind holdout was written by the same coding tool family and model as the builder, in a separate session without access to the build. This is session separation only.

**Not built for:** printing or sending jobs to a press or raster image processor (RIP), preflight checks, customer approval, reading comments or file names, or replacing a person's sign-off.

## The problem

A small print studio may keep artwork, order details and approvals in separate places. A matching file checksum alone cannot establish what quantity and size the customer approved, or whether a later change invalidated it. No time saving, reprint reduction or real-shop release rate was measured.

Peers discussing the problem describe approval and version confusion and complaints after an approved proof. These are peer discussions, not purchase commitments. The saved research recorded them on 1 January 2027. Links were not reopened during this offline documentation phase.

## Before vs after

| Before | After in this synthetic showcase |
|---|---|
| A person searches separate records for the current artwork and approval | Code compares supplied bytes, revision, approval and order values |
| A later change or missing feed can be overlooked | Missing evidence and conflicting history hold with reasons |
| A comment may contain a condition | Any non-blank held text goes to a person without interpretation |

A person inspects the actual artwork and approval, decides and releases every job. The workflow never prints, sends to a press or RIP, releases, charges or contacts anyone.

## How it works

All automated steps use **Code**: validate feeds, compare bytes and revision, join approval and customer, compare quantity and size, check times and later events, accumulate reasons, write a proposal and receipt, then guard Output. No AI model is used at run time. No judge. Exact comparisons do not need a model.

![Code workflow diagram with error routes and disconnected stubs](screenshots/workflow.png)

The trusted runtime supplies the clock, bytes, manifest and enable state. A value in the submitted payload cannot enable the gate. Unknown input goes to a person. Holds accumulate rather than being cancelled by later clean evidence.

## Screenshots

These are Python renders of recorded evidence and the shipped graph, not live-instance screenshots. All example data is synthetic.

![Node tests without the private answer key](screenshots/tests.png)
![Recorded post-fix manual n8n outcomes and kill-switch runs](screenshots/n8n-runs.png)

## Examples

These four cards use unchanged supplied development fixtures and real engine output, rendered on 1 January 2027. They demonstrate behaviour, not unseen evaluation.

### Routine order

Input: an open job, 250 A4 copies, matching bytes, revision, order and closed-choice approval, with blank held text. Output: `READY_FOR_PRINT_RELEASE_SIGNOFF`; reasons `[]`. A person decides and releases the job.

This is not customer approval and not a preflight pass: bleed, colour, resolution and fonts were not checked.

![Synthetic clean order card](screenshots/card-clean.png)

### Job already completed

Input: a completed job for 300 A4 copies. Output: `HOLD_PROOF_REVIEW`; reasons `[JOB_NOT_OPEN]`. A person reviews the job state.

This is not customer approval and not a preflight pass: bleed, colour, resolution and fonts were not checked.

![Synthetic completed job hold card](screenshots/card-job-hold.png)

### Size differs

Input: job size A4, approval size DL. Output: `HOLD_PROOF_REVIEW`; reasons `[SIZE_MISMATCH]`. A person reconciles the order and approval.

This is not customer approval and not a preflight pass: bleed, colour, resolution and fonts were not checked.

![Synthetic size mismatch hold card](screenshots/card-size-hold.png)

### Note needs a person

Input: non-blank `properties.note`. Output: `HOLD_PROOF_REVIEW`; reasons `[HELD_TEXT]`. The wording is not echoed or interpreted. A person reads the original source.

This is not customer approval and not a preflight pass: bleed, colour, resolution and fonts were not checked.

![Synthetic held text card](screenshots/card-text-hold.png)

## Results

Recorded post-fix results below are from 1 January 2027, in the fix-close summary. Sealed, blind and reviewer probe sets were rerun after the fix, so they are regression checks. Development was visible during the build. The initially unseen blind set is not a fresh unseen post-fix set.

| Test type | Exact status and reasons | Useful clean READY | Wrong READY where HOLD required |
|---|---|---|---|
| Supplied development | 7 of 7 | 3 of 3 | 0 of 7 |
| Sealed regression | 40 of 40 | 10 of 10 | 0 of 40 |
| Blind holdout (earlier private post-fix regression) | 40 of 40 | 10 of 10 | 0 of 40 |
| Supplied reviewer probes (earlier private post-fix regression) | 40 of 40 | 8 of 8; quality controls 5 of 5 | 0 of 40 |

Useful clean results carry equal weight with avoiding wrong READY results. These checks establish neither real-shop usefulness nor real-world error rates.

![Exact matches, useful clean READY and wrong READY with labelled counts](screenshots/results.png)

Later on 1 January 2027, the runner wrote a private set of fresh synthetic probes with new wording and new identifiers, after the fix, and reran the graded sets on the same code. Fresh probes matched exact status and reasons in 43 of 44 synthetic cases, released 11 of 12 clean controls, and had 0 wrong READY of 44 ([fresh aggregate](evidence/public-aggregates.json)). The remaining clean control held with `FIELD_INVALID` because that probe incorrectly omitted the required root `properties` object; a separate diagnostic check with that object restored returned READY. The original fresh score is retained. The rerun of the [sealed regression](evidence/public-aggregates.json) matched 40 of 40 exact, released 10 of 10 clean controls and had 0 wrong READY of 40. The rerun of the [blind regression](evidence/public-aggregates.json) matched 40 of 40 exact, released 10 of 10 clean controls and had 0 wrong READY of 40. The rerun of the [supplied reviewer probes](evidence/public-aggregates.json) matched 40 of 40 exact, released 8 of 8 clean controls and had 0 wrong READY of 40. With the switch off, 0 of 44 fresh probes returned READY.

On 1 January 2027, in the private build, the Node entry suite passed 55 of 55 tests, compared with 44 of 44 before the fix, with no drop. In the private build, the glob suite passed 53 of 53. Seal comparisons matched 17 of 17. Switch-off regression returned 0 READY of 40 sealed cases and 0 READY of 40 blind cases.

Documentation checks on 1 January 2027 used a copy without the private answer key. Full index: 55 tests, 54 pass, 0 fail, 1 skipped. Test glob: 53 tests, 52 pass, 0 fail, 1 skipped. The skipped test was `sealed file verification`, because the private answer key was absent.

In the withheld copy, the full index ran 55 tests: 38 pass, 0 fail, 17 skipped. In the withheld copy, the test glob ran 53 tests: 36 pass, 0 fail, 17 skipped. These counts do not establish seal integrity. See SETUP for the command details.

Read-only independent review r1 returned FIX: 1 HIGH, 5 MED and 5 LOW findings. The reviewer made 194 adversarial attempts before the fix: 10 of 194 attempts reached READY where the gate now holds; the reviewer counted 4 as unsafe, all from later or tied events on the approval's own record. Of the other six, four were single non-active self events with all times tied to the approval time (later ruled to be holds), one was a raw fractional number and one was a config-switch case. These were reviewer adversarial probes, not a graded set; reviewer-found failures are disclosed here and are not counted as unsafe results on the graded sets. The single fix round addressed all 10, and all 10 now hold. Five reviewer probes were added to the private probe set. Review r2 is summarised under Open findings at the top.

The fix also corrected missing-feed reason lists, the prior-release reason with two approvals, trusted gate and channel flags, card status and scope, receipt-retention wording, SDK size, missing-time reasons and fractional number tokens.

Post-fix manual n8n tests in an inactive copy on 1 January 2027 passed: clean READY; risky HOLD with `DECISION_UNAPPROVED`; forced engine failure HOLD with `ENGINE_ERROR` at Output. A real throw in Entry routed through Failure Guard to Output and held with `ENGINE_ERROR`. Enabled switch returned READY; disabled, missing and malformed values held with `GATE_DISABLED`. The payload could not enable it. All 10 recorded manual runs returned the expected outcome. These are narrow synthetic tests, not production acceptance.

## Governance & reliability

This governance and reliability review is not a certification, pen test or legal opinion. A person approves every READY and releases every job. Held wording goes to a person unlabelled. Engine and receipt errors hold. Correct the evidence and rerun manually; no automatic retry exists. Missing terminal output requires investigation by the maintainer.

The export is inactive, manual trigger only, with Code nodes only after the trigger, no credentials and two disabled, disconnected stubs. Execution saving settings ship in `workflow.json`. The recorded SDK-imported test copy retained manual results for evidence and did not apply those saving settings. Apply them after an SDK import. Neither a durable audit service nor a production hosting control was tested.

Real customer or staff names require UK GDPR and Data Protection Act review. Retention and hosting region are the client's choice. Flag lawful basis, permissions, processor arrangements and transfers for the client's counsel. EU GDPR, US state privacy rules and regional rules such as Singapore PDPA need assessment where relevant. Reassess EU AI Act questions if a model is added. This is never legal advice.

### Known limits

1. All data is synthetic. Approvals, quantity and size need separate sources from the file store checksum.
2. READY is not customer approval or a preflight pass. Bleed, colour, resolution and fonts were not checked. This is not contract, reprint or copyright advice.
3. Any non-blank approval comment, file description, note or custom text holds. Annotated approvals hold. File names are never read and never decide; they remain unscreened.
4. Manual n8n receipts do not chain across runs. Two consecutive real runs both returned `previousHash: null`. Offline chaining shares a store; real chaining needs persistent storage.
5. The blind writer used the same coding tool family and model as the builder in a separate session without build access.
6. Receipt hashes are unkeyed and detect accidental edits only. A writer can recompute them.
7. No live print shop export was used. The schema is pinned from the plan. Supplied records do not establish identity, complete history or real authority.
8. Whether a real file store's approvals list exposes the approved revision for PDFs on a small shop's plan is unconfirmed.
9. Hang, abort and forged pass-through behaviour inside a real n8n instance remain untested. Offline node tests do not replace those checks or supervision of the final guard.
10. Evaluation gate P5 is CONSTRAINED, not PASS. Fresh and graded runs are now recorded with 0 wrong READY results, but the product is deterministic and offline, with no live AI judge.
11. Duplicate-key and fractional-number detection works only when the gate receives raw JSON text. If an upstream step parses the JSON first, a duplicated decision or a fractional number can reach the gate already collapsed and return READY. A real client adapter must pass the original JSON text to Entry, not a parsed object.

## Swap the tools

| Current part | Purpose | Possible alternative, untested here |
|---|---|---|
| Node.js | Deterministic comparisons and tests | Another maintained runtime with the same contract |
| n8n inactive manual workflow | Code-node orchestration | A local job runner |
| Synthetic file feed and bytes | Checksum and revision comparison | Authenticated file-store export |
| Synthetic approvals and orders | Exact decision and order links | Proofing system and order system exports |
| Bounded offline receipt store | Redacted local test receipts | Client-controlled persistent audit store |

## Setup

See [SETUP.md](SETUP.md) for commands tested without the private answer key and inactive import steps. No credentials are required. Import `workflow.json` to carry its execution-saving settings. After an SDK import, set those settings by hand. A person reviews the final card; there is no release channel connected.

### Tailoring for a real client

Map a file-store export with checksums and revision identifiers, an authenticated approvals source, the order system, the customer and staff register, a persistent audit store and the person's release channel. Establish complete later-event history, a trusted clock, actual authority and access controls. Measure how often real approvals contain text. Test the full failure path and assign a queue owner before a trial. All these integrations remain untested here.

## Cost per run

No runtime model calls exist. Compute, hosting, storage and staff review cost were not measured. Monthly volume is unknown. No total cost or saved-hours claim is made.

## Who this could help

The potential buyer is a small print-studio manager whose artwork and orders sit in separate systems. The daily user is the person preparing production sign-off. The trigger is uncertainty about which file and order a customer approved. Product PARKED; critique only.

| Objection | Answer |
|---|---|
| Our proofing tool already does this | Establish a distinct process gap before considering reuse |
| Customers annotate approvals | Any annotation holds for a person; real usefulness is unknown |
| Can it check printable artwork? | Bleed, colour, resolution and fonts were not checked |
| Does a checksum establish customer intent? | It binds supplied bytes only; approval authority needs its own source |
| Can it release the job? | A person decides and releases every job |

## Case-study blurb

Fictional Harrowgate Print Studio Ltd illustrates checking supplied artwork, approval and order records before a person signs off. Earlier private synthetic post-fix regressions on 1 January 2027 covered sealed and blind sets, which each matched 40 of 40 exact decisions and reasons, with 10 clean READY of 10 and 0 wrong READY of 40. Review had exposed ten adversarial attempts that reached READY before the fix and now hold. The honest limit is that all annotated approvals hold and no live shop export was used. Product PARKED.

## Buyer and outcome

Made-up business: yes
Synthetic data only: yes
AI use disclosed: yes
Human approval before send: yes
Data processor: none connected in this showcase; client must choose any future processor
Hosting: local synthetic checks and recorded inactive n8n copy; client region unchosen
Night-time owner: studio manager and technical operator roles, unassigned for real use

The approval-before-send field records the human boundary. This workflow has no send path. No AI model is used at run time. No judge.

<!-- public-unscreened-fields:start -->
Unscreened input fields: `files[].name`. These fields are unscreened: the workflow does not read them or report them as checked.

<!-- public-unscreened-fields:end -->
