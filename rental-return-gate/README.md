# Before returned kit goes back on the shelf

This is an inactive tested copy: this exact workflow.json (sha256 6fe5b45ebc11) passed 3 manual n8n runs (clean, risky, forced failure) on 2026-12-31; not production-ready, no credentials or sends.

Gather the return, accessory, inspection and service records before a person decides what can return to stock.

**Constrained showcase, parked, no offer. Product PARKED.**

The data is synthetic. Fenwright Tool Hire Ltd is a made-up business. Every person and company in the examples is fictional. Booqable has no inspection, usage-hours or accessory-count fields for this contract, so a real feed needs another source.

READY is not a safety inspection or approval to rehire. This is not PUWER, LOLER or PAT advice, nor liability, damage-charge or consumer advice. Flag for the client's counsel, never legal advice.

Any non-blank notes, comments, service description or custom text holds. Described service rows and annotated returns therefore hold. Code checks blankness and never interprets or echoes the wording. The share of real returns with blank text is unknown.

**Open review r1 finding:** if the same asset has a later rental that started at or after the target return and is marked returned, the batch does not hold today, even when that later rental has a damaged inspection. The same applies when that later rental is cancelled or has no return or inspection rows. Check the asset's latest rental before releasing it. The sealed contract was kept. This remains an open finding.

Receipts do not chain across manual n8n runs. Two consecutive real runs both started from the genesis hash. Chaining is shown only offline with a shared store or with persistent storage.

**Not built for:** releasing stock, rehiring, safety inspection, damage charging, reading notes or descriptions, or replacing a technician's check.

This is an inactive tested copy: this exact workflow.json (sha256 6fe5b45ebc11 (hash: identical private export and shipped public file)) passed 3 manual n8n runs (clean, risky, forced failure) on 2026-12-31; not production-ready, no credentials or sends. Pass-through, forged READY, skipped Output, hang and abort paths remain untested in real n8n.

## The problem

A rental coordinator may receive a returned item before its accessory count, technician record and service record are gathered. A booking status alone cannot establish its condition. Time spent, financial impact and real-traffic usefulness were not measured.

These saved research links are **peers discussing the problem**, not evidence of purchase intent. Both were opened on 31 December 2026 and matched the saved research.

- [Peers discussing the problem: maintenance between rentals](https://www.reddit.com/r/smallbusiness/comments/1yvmyjm/rental_business_how_do_you_track_equipment/).
- [Peers discussing the problem: documenting condition and disputes](https://www.reddit.com/r/smallbusiness/comments/1xxqkss/equipment_rental_owners_how_do_you_handle/). The saved research treats these two posts as the same owner.

Existing rental software may already cover the need. No distinct buyer need or willingness to add another inspection source has been established.

## Before vs after

| Same return handover | With this constrained showcase |
|---|---|
| A coordinator gathers several records | One supplied synthetic batch contains the required feeds |
| Staff compare return, accessories, inspection, service and history | Code lists held checks or prepares a proposal |
| A person inspects the kit and decides | A person still approves every READY and releases every item |

Nothing is released, rebooked or charged. Nobody is contacted.

## How it works

Every automated step uses **Code**. No AI model is used at run time. No judge. These are exact comparisons over a closed contract.

1. **Code:** validate the envelope, channel, types, keys and complete feeds.
2. **Code:** join rentals, returns, inspections, services, assets, staff and previous releases. Reject duplicates and conflicting references.
3. **Code:** check return status, accessory counts, inspection role and order, versions, service due dates, usage and distinct staff roles.
4. **Code:** accumulate reasons. Non-blank held text, unknown input or failed trusted controls holds the batch for a person. No fields are ignored or unscreened.
5. **Code:** create a receipt and check Output against constants embedded at generation.
6. **Person:** review original evidence, perform the physical checks, approve every READY and release each item outside this workflow.

![Canvas-style node layout with Code stages, error routes and disconnected stubs](screenshots/workflow.png)

This is a local diagram, not a live-instance screenshot. The Manual Trigger is followed by Code nodes. Slack Stub, Rental App Stub and Audit Data Table Stub are disabled and disconnected.

## Screenshots

These are local evidence renders and synthetic engine cards.

![Post-fix real manual n8n runs and trusted switch controls](screenshots/n8n-runs.png)

Post-fix manual n8n tests on 31 December 2026 reached Output: clean READY_FOR_STOCK_RELEASE_SIGNOFF; risky HOLD_RETURN_REVIEW with RETURN_STATUS; forced engine failure HOLD_RETURN_REVIEW with ENGINE_ERROR. A real node throw routed through Failure Hold and ended HOLD_RETURN_REVIEW with ENGINE_ERROR at Output. The trusted switch enabled READY; disabled, missing and malformed values held with KILL_SWITCH. Missing also added OUTPUT_INVALID. A payload enable attempt stayed held with KILL_SWITCH and UNKNOWN_KEY. These are recorded runs, not new documentation runs.

## Examples

Actual engine projections from supplied development fixtures, run on 31 December 2026. All data is synthetic. Identifiers and raw held wording are omitted from these presentation cards. Each outcome is a proposal for a person.

**Routine drill:** returned; 2 accessories against 1 required; usage 12 below 60; warehouse inspection after return; blank held fields. Output: READY_FOR_STOCK_RELEASE_SIGNOFF; reasons `[]`. Every pinned check passed on supplied data. Nothing was released. READY is not a safety inspection or approval to rehire.

![Synthetic routine drill proposal](screenshots/card-clean.png)

**Accessory shortage:** generator returned with 1 accessory against 2 required. Output: HOLD_RETURN_REVIEW; reasons `[ACCESSORIES_SHORT]`; proposal null. Nothing was released. READY is not a safety inspection or approval to rehire.

![Synthetic accessory shortage hold](screenshots/card-accessories.png)

**Return status:** return status is unapproved rather than returned. Output: HOLD_RETURN_REVIEW; reasons `[RETURN_STATUS]`; proposal null. Nothing was released. READY is not a safety inspection or approval to rehire.

![Synthetic return status hold](screenshots/card-status.png)

**Held text:** inspection comments are non-blank. Output: HOLD_RETURN_REVIEW; reasons `[HELD_TEXT]`; proposal null. Raw comments are omitted. Nothing was released. READY is not a safety inspection or approval to rehire.

![Synthetic held-text card without raw comments](screenshots/card-text.png)

## Results

All results below are synthetic tests on **31 December 2026**, recorded in the post-fix summary. Exact means status and the complete reason list agree. A wrong READY means READY where the label required HOLD. Useful clean results carry equal weight beside wrong READY counts.

| Test type | Exact matches | Useful clean READY | Wrong READY |
|---|---|---|---|
| Sealed post-fix regression | 40 of 40 | 10 of 10 | 0 of 40 cases |
| Blind post-fix regression | 40 of 40 | 10 of 10 | 0 of 40 cases |
| Supplied post-fix probes | 26 of 26 | 5 of 5 quality controls | 0 of 26 cases |
| Supplied development examples | 8 of 8 | 2 of 2 | 0 of 8 cases |
| Review r1 submitted-input adversarial tests | Exact score not reported | Not reported as a count | 0 of 541 attempts |

The sealed, blind and probe sets were rerun after the fix, so they are regression checks. The blind set was initially unseen and written from a contract-only specification after the build. Its rerun is not a fresh unseen test. Development examples were visible during the build. Clean synthetic throughput does not establish real usefulness, especially with all described services held.

The recorded full post-fix suite passed 1,618 of 1,618 checks, versus 1,522 of 1,522 before the fix, with no drop. Recorded seal comparisons matched 15 of 15. Switch-off regressions returned 0 READY of 40 sealed cases and 0 READY of 40 blind cases. These counts are from the same date. The glob command covers 1,616 checks; its checks overlap the full suite and must not be added to it.

![Useful clean outcomes and wrong READY counts, with denominators and labelled axes](screenshots/results.png)

The public copy passes the full suite with one skip, `sealed file verification`, because the private answer key is not shipped. See SETUP.md.

## Governance & reliability

This governance and reliability review is not a certification, pen test or legal opinion. A person approves every READY and releases every item. The workflow never releases, rebooks, charges or contacts anyone. No send path exists.

Only trusted boolean `enabled: true` permits a proposal. Disabled, missing and malformed values hold. The payload cannot enable the switch. Record corrections require a person and an explicit rerun. Errors route to a visible hold; missing output needs investigation by a workflow operator. No live operator is assigned.

Real customer or staff names, or linkable identifiers, require UK GDPR review. The client chooses retention and hosting region. Controller and processor roles, lawful basis, access and transfers are flags for the client's counsel, never legal advice. EU GDPR, US state privacy rules and local rules such as Singapore PDPA need review where relevant. Future model use would need a fresh EU AI Act scope review. No current legal applicability assessment was made in this offline documentation phase. Hosting controls are proposed and untested.

Review r1 was read-only and returned FIX with 0 HIGH, 4 MED and 5 LOW findings on 31 December 2026. One fix round was used. No HIGH finding meant no second review was required. There is no invented later PASS verdict. The 541 submitted-input attempts had 0 wrong READY outcomes; three separately crafted node items exposed the Output trust gap, which was fixed.

The fix pins Output context to embedded constants, adds the card warning and fills READY findings, corrects receipt-chain claims, reduces the SDK export, uses neutral metadata wording and corrects the sealed-run manifest. The later-rental contract gap was disclosed and retained.

### Known limits

- The governance and reliability review on 31 December 2026 returned CONSTRAINED, because the checks are deterministic and use no live AI judge. This is not a PASS.
- Data is synthetic. Booqable lacks the inspection, usage-hours and accessory-count fields needed here. A real feed needs another source.
- READY is not a safety inspection or approval to rehire. This is not PUWER, LOLER or PAT advice, nor liability, damage-charge or consumer advice.
- Any non-blank notes, comments, service description or custom text holds. Described services and annotated returns hold. Real blank-text frequency is unknown.
- A later rental of the same asset that starts at or after the target return and is marked returned does not hold the batch today, even with a damaged later inspection. The same applies when that later rental is cancelled or has no return or inspection rows. Check the asset's latest rental before releasing it. The sealed contract was kept; the finding remains open.
- Manual n8n receipts do not chain. Two consecutive real runs both started from the genesis hash. Chaining is shown only offline or with persistent storage.
- Receipt hashes are unkeyed and detect accidental edits only. A writer can recompute them. They do not authenticate staff or establish source truth.
- No live rental export was used. The schema is pinned from the plan. Supplied records do not establish completeness, authenticity or real staff authority.
- Review r1 asks: "Should a batch hold when the same asset has another rental that started at or after the target return, even if that later rental is marked returned?"
- Real n8n pass-through, forged READY, skipped Output, hang and abort paths were not tested. The final guard remains a trusted boundary.
- The seal test is skipped on the public copy because the private answer key is not shipped. Seal integrity is checked only in the private source, where it matched 15 of 15.

## Swap the tools

| Tool here | Purpose | Alternative for later assessment |
|---|---|---|
| Node code | Closed schema and exact comparisons | Maintained service using the same contract |
| Inactive n8n workflow | Manual synthetic orchestration | Supervised batch runner |
| JSON staff and accessory records | Role and count requirements | Authorised registers |
| Mock receipt store | Decision metadata | Durable access-controlled audit store |
| Local card | Person's review | Controlled warehouse review queue |

### Tailoring for a real client

These integrations are proposed and untested.

| Source or destination | Work needed |
|---|---|
| Rental system export | Map real headers, versions, complete history and asset identity; test missing feeds |
| Inspection and service source | Capture structured condition, staff role, event time, due date and usage; agree human handling of descriptions |
| Accessory register | Set per-asset requirements and record actual counts |
| Staff register | Bind checker-in, inspector and releaser to authenticated distinct people and authority |
| Audit store | Add persistent storage, access controls, retention, monitoring and a retained integrity anchor |
| Warehouse channel | Use a controlled queue with owned failures and a person deciding every release |

Measure text frequency and useful outcomes on representative records before a trial. Resolve the later-rental contract question first.

## Setup

See [SETUP.md](SETUP.md) for commands actually run without the private key, the Node switch and inactive n8n import steps. Import `workflow.json` to carry execution-saving settings. An SDK import requires those settings by hand. No credentials are needed.

## Cost per run

No runtime model calls exist. Compute, hosting, storage and staff review costs were not measured. At an illustrative 1,000 batches a month there would still be no model calls; total monthly cost is unknown. No saved-hours claim is made.

## Who this could help

**Buyer:** a rental operations manager whose booking records and inspection records live separately. **Daily user:** a rental coordinator or warehouse reviewer. **Trigger:** a busy return period with incomplete handover records. Product PARKED; critique only.

| Objection | Answer |
|---|---|
| Our rental system already covers this. | Establish a distinct missing handover check before adding another workflow. |
| Our service rows have descriptions. | Every described service row holds. Real usefulness is unmeasured. |
| Can READY put an item back out? | A person decides and releases every item. READY is not a safety inspection or approval to rehire. |
| Is there a live Booqable integration? | No. Another source must supply missing inspection, usage and accessory fields. |
| Is the receipt an authenticated audit trail? | No. Hashes are unkeyed, and manual n8n runs do not chain. |

## Case-study blurb

Fictional Fenwright Tool Hire Ltd illustrates a return handover using synthetic data. Code compares supplied return, accessory, inspection and service records before a person decides. On 31 December 2026, sealed and blind post-fix regressions each matched 40 of 40 cases, with 10 clean READY outcomes of 10 and 0 wrong READY outcomes of 40 in each set. The honest limits are missing real source fields, text holds, an open later-rental contract gap and receipts that do not chain across manual n8n runs. The product remains PARKED.

## Buyer and outcome

Made-up business: yes
Synthetic data only: yes
AI use disclosed: yes
Human approval before send: yes
Data processor: none connected; client must choose before real data
Hosting: client chooses region and retention
Night-time owner: client warehouse reviewer and workflow operator roles, unassigned

The send field records the absent send path and required human boundary for future integration.
