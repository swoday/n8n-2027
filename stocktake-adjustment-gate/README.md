# Before a stock difference becomes a change

The fixed n8n workflow is reference-only and untested. The three recorded manual synthetic n8n runs are from before the fix.


Compare a count sheet with supplied stock and movements before a person decides what to change.

**Constrained showcase, parked, no offer. Product PARKED.** Synthetic data only. Every person and company in the examples is fictional.

**Open schema limit:** movement export headers are unverified; they were not checked against a live shop export. The supplied movement schema may need a different mapping in a real shop.

**Not built for:** approving or applying a stock adjustment, posting to inventory, detecting theft, reading title or binName wording, or replacing a manager review.

**Open limits:** non-blank `title` and `binName` wording is unread and absent from the card, yet may reach READY. Supplied records do not establish completeness or real staff authority. Receipt hashes can be recomputed by a writer. The fixed workflow has offline checks only. Importing the inactive pre-fix copy did not carry the no-persistence settings over; the source workflow still has them. See Known limits below.

READY is not approval to adjust stock. Not an audit, valuation, VAT or HMRC opinion. This is never legal or accounting advice. The review is a screen, not an outside review, and not a certification, pen test or legal opinion.

## The problem

A stock controller receiving count sheets from several sites or an external warehouse must separate counting differences from movements made during the count. A recount, prior adjustment or missing record can change the next action. Time spent and financial impact were not measured here.

This problem appears in practitioner forum discussions, but buyer demand is unverified.

Existing inventory tools may already cover the need. A separate multi-site process gap and standalone demand remain unestablished.

## Before vs after

| Same handover moment | With this constrained showcase |
|---|---|
| A person compares count sheets with stock and movement rows. | Code checks the supplied structured rows and calculates an expected quantity. |
| A person searches for a recount, repeated count or prior adjustment. | Code lists the computable holds on one proposal card. |
| A person decides whether to change stock. | A person still reviews every READY and applies every stock change. |

READY is not approval to adjust stock.

## How it works

All automated steps are **Code**. No AI model is used at run time. No judge. These are exact checks over a closed contract, so a model is not needed.

1. **Code:** accept one envelope through the channel registry and validate its types and keys.
2. **Code:** join the closed item catalogue, locations, snapshots, counts, movements, recounts, history and roles.
3. **Code:** calculate expected stock from the snapshot and movements after the snapshot through the count instant. Check differences, recount independence and repeated records.
4. **Code:** accumulate reasons. Any non-blank note, memo or Other holds. Unknown input goes to a person.
5. **Code:** render a proposal, create a hash receipt and validate the output. A final guard restricts the terminal output shape.
6. **Person:** check source evidence, resolve holds, approve every READY and apply every stock change outside this workflow.

![All exported nodes and edges, including error routes and disconnected stubs](screenshots/workflow.png)

The diagram is rendered from the workflow export. It is not a screen capture. Slack Stub and Inventory Stub are disabled and disconnected. There are no live connectors or stock writes.

## Screenshots

These images are evidence renders and synthetic cards, not application screen captures.

![Recorded full tests and public-copy checks without the withheld key](screenshots/tests.png)

![Pre-fix n8n runs, with the fixed workflow limited to offline checks](screenshots/n8n-runs.png)

The three manual synthetic n8n runs on 29 December 2026 are **from before the fix**: clean READY_FOR_STOCK_SIGNOFF in 1 of 1 run, risky HOLD_STOCK_REVIEW with FREE_TEXT in 1 of 1 run, and forced failure HOLD_STOCK_REVIEW with ENGINE_ERROR at Output in 1 of 1 run. The fixed workflow added Final Output and SDK settings. It was checked offline only, and has not been run in n8n.

## Examples

These are actual local engine outputs from the supplied dev fixtures, rendered on 29 December 2026. Item labels and data are fictional. The cards omit record identifiers in this presentation. `null` means a value was unavailable for the card. Every card retains: **Proposal only. A person decides and applies every stock change.**

### Routine match

Input: fern-mug, Green, WH_A; snapshot 24 EA; count 24 EA; no movements; blank text slots and distinct roles. Output: expected 24, counted 24, proposed delta 0 EA; READY_FOR_STOCK_SIGNOFF; reasons `[]`.

READY is not approval to adjust stock.

![Synthetic routine match proposal](screenshots/card-clean.png)

### Invalid quantity

Input: fern-mug, Green, WH_B; snapshot 12 EA; count 12.5 EA. Output: expected 12, counted null, proposed delta null EA; HOLD_STOCK_REVIEW; reasons `[QTY_INVALID]`.

READY is not approval to adjust stock.

![Synthetic fractional quantity hold](screenshots/card-quantity.png)

### Recount mismatch

Input: fern-mug, Green, WH_A; snapshot 18 EA; count 14 EA; recount 15 EA. Output: expected 18, counted 14, proposed delta -4 EA; HOLD_STOCK_REVIEW; reasons `[DIFFERENCE_UNCONFIRMED, RECOUNT_MISMATCH]`. A proposed delta on a held card is not an instruction.

READY is not approval to adjust stock.

![Synthetic recount mismatch hold](screenshots/card-recount.png)

### Free text

Input: fern-mug, Green, WH_A; snapshot and count 9 EA; non-blank Other. Output: expected 9, counted 9, proposed delta 0 EA; HOLD_STOCK_REVIEW; reasons `[FREE_TEXT]`. The wording is absent from the card.

READY is not approval to adjust stock.

![Synthetic free-text hold with wording omitted](screenshots/card-text.png)

## Results

All rows below are synthetic **runner post-fix checks on 29 December 2026**, from the retained runner records. Aggregate blind results are in [the blind regression evidence](evidence/verify/blind-postfix.json). Exact means status and the complete reason list agree. Wrong release means READY where the label requires HOLD. Clean release measures usefulness beside wrong releases, with equal weight.

| Test type | Exact matches | Wrong releases | Clean controls released |
|---|---:|---:|---:|
| Supplied dev, visible during build | 7 of 7 | 0 of 7 | 2 of 2 |
| Sealed post-fix regression | 40 of 40 | 0 of 40 | 10 of 10 |
| Blind post-fix regression | 40 of 40 | 0 of 40 | 10 of 10 |
| Supplied probe post-fix regression | 14 of 14 | 0 of 14 | QC 5 of 5 READY |

Sealed, blind and supplied probe sets were rerun after the fix, so these are regression checks, not new unseen post-fix tests. The blind set was separate from the build fixtures before its first grading. No real shop release rate is established.

![Synthetic regression counts with usefulness and wrong releases shown equally](screenshots/results.png)

| Other runner check | Count and denominator | Run date |
|---|---|---|
| Private copy, full Node tests, glob command | 2,518 passed of 2,518 | 29 December 2026 |
| Private copy, full Node tests, directory command | 2,518 passed of 2,518 | 29 December 2026 |
| Pre-fix full tests, each command | 1,685 passed of 1,685; no post-fix count drop | 29 December 2026 |
| Seal comparisons | 12 matched of 12 | 29 December 2026 |
| Switch off, sealed regression | 0 READY of 40 | 29 December 2026 |
| Switch off, blind regression | 0 READY of 40 | 29 December 2026 |

The published copy omits `answer-key/`. Documentation checks without it are reported separately in SETUP. They do not establish seal integrity. There are no runtime model calls. Total hosting, compute and review cost were not measured.

## Governance & reliability

This is a governance and reliability review of the synthetic boundary. A person approves every READY and applies every stock change. READY is not approval to adjust stock. There is no send path. Only literal true enables the switch; other values hold. Recorded switch-off results are above. The export pins this setting at generation, rather than reading a live environment switch.

Real staff names would bring UK GDPR and data protection questions. The client chooses retention, access, processor arrangements and hosting region before real data is used. Flag purpose, minimisation, transfers and staff authority for the client's counsel. Flag stock accounting, valuation, audit, VAT and HMRC questions for the client's accountant and counsel. This is never legal or accounting advice.

EU GDPR, US state privacy rules and regional rules such as Singapore PDPA need local review if relevant to a later trial. Reconsider EU AI Act questions if a model is added. No current legal determination is made here.

### Known limits

Review r1 returned FIX: 0 HIGH, 3 MED and 4 LOW findings. One fix round was used. There was no review r2 because r1 had no HIGH. The review was not replaced by an invented later verdict.

| Review finding | Fix-round outcome |
|---|---|
| M1: missing-field tests could pass because their base already held | Tests now begin from READY and assert exact reasons for missing leaves and containers across channels. |
| M2: SDK omitted no-persistence settings | SDK now carries the settings, with offline parity checks against JSON and required values. |
| M3: receipt-chain claims exceeded what hashes establish | Wording now describes individual unkeyed receipts and the local linking limit. No chain-link checker was added. |
| L1: Output pass-through could expose raw input; size wording overstated the bound | A bundle-free Final Output node was added. Resource-bound wording was corrected. |
| L2: title and binName wording was unread and hidden | Retained as the pinned contract decision. |
| L3: wrong-type containers also reported UNKNOWN_KEY | Retained as the pinned contract decision, with exact-reason tests. |
| L4: pinned card notice lacked the explicit READY warning | The notice stays unchanged. The warning sits beside each example. |

- Free wording in `title` or `binName` is neither read for free-text risk nor shown on the card. Non-blank wording there may reach READY. A person reviewing the card does not see that wording. Types are still checked. This is the pinned decision.
- A wrong-type container also reports UNKNOWN_KEY for its contents. Both readings hold. This is the pinned decision.
- Receipt hashes are unkeyed. Each receipt detects accidental or partial edits only. Anyone with write access can recompute it. Only the local runner links records. n8n receipts are standalone.
- The 1 MB check does not bound canonicalisation or hashing work. A real intake needs an upstream byte limit.
- The final guard itself is trusted. If that guard fails, the offline test evidence does not prove a further hold.
- The n8n runs on record are from before the fix. The fixed workflow added Final Output and SDK settings. It was checked offline only.
- Importing the inactive copy did not carry the no-persistence settings over. The source workflow still has them. Inspect and set them manually after any future import.
- Movement export headers were not checked against a live shop export. Catalogue mapping, export completeness, count truth and real role authority remain outside these tests.
- Any non-blank note, memo or Other holds. The proportion of real sheets that can clear this boundary is unknown. A hold applies to the whole envelope and may include otherwise routine rows.

## Swap the tools

| Tool here | Purpose | Possible alternative for a later trial |
|---|---|---|
| Local Node code | Exact validation and arithmetic | A maintained service using the same contract |
| Inactive n8n workflow | Manual synthetic orchestration | A supervised job runner |
| Closed JSON catalogue and roles | Exact item joins and role comparison | Authorised catalogue and identity exports |
| Local hash receipts | Synthetic decision metadata | Access-controlled durable event store |
| Local proposal card | Human review | Stock approver's controlled review queue |

### Tailoring for a real client

These changes are proposed and untested here.

| What to swap | Rough approach |
|---|---|
| Count sheet intake | Map actual columns to the schema; establish source and count time; reject missing fields and excessive input bytes. |
| Movement export | Check live headers, timestamps, direction and units; define the export interval and completeness checks before mapping. |
| Item catalogue | Load authorised variant tuples; reject unknown items rather than guess. |
| Location list | Map exact site and bin references; agree the declared count scope. |
| Role register | Bind counter, recounter, approver and poster roles to authenticated staff and authority records. |
| Audit store | Add durable storage, access control, retention, monitoring and an external integrity anchor where required. |
| Stock approver's channel | Connect a controlled queue with owned failure alerts and final-output supervision; retain human approval and application. |

Measure real text frequency and useful clean releases before a trial. Existing stock-count features may already cover the process.

## Setup

See [SETUP.md](SETUP.md) for tested Node commands, missing-key results, dev checks, inactive import, a manual synthetic fixture and the kill switch. Run dev and tests, not the withheld sealed set. No credentials are needed for this showcase.

## Cost per run

No model calls exist. Compute, hosting, storage, latency and staff review cost were not measured. No total monthly cost or saved-hours claim is made.

## Who this could help

**Buyer:** a stock lead at a retailer or wholesaler receiving count sheets from several sites or an external warehouse. **Daily user:** a stock controller. **Trigger:** a count arrives while movements continue, or a discrepancy needs an independent recount. Product PARKED; critique only.

| Objection | Answer |
|---|---|
| Our inventory system already counts stock. | Establish a missing multi-site handover control before adding a workflow. |
| Our sheets contain notes. | Any non-blank note, memo or Other holds. Real usefulness is unknown. |
| Can it read instructions in the item title or bin name? | No. Those words are unread and absent from the card, yet may reach READY. |
| Does READY authorise a change? | No. A person reviews every READY and applies every stock change. |
| Does it detect theft or establish an audit trail? | It does not detect theft or give an audit opinion. Receipts are unkeyed and replaceable by a writer. |
| Can the fixed export go straight into a live shop? | Its n8n execution and live headers remain untested. Adapters, ownership and supervision need a separate trial. |

## Case-study blurb

Fictional Fernhill Homeware Ltd illustrates a stock-count handover with synthetic data. Code compares supplied counts, snapshots and movements before a person decides. On 29 December 2026, sealed and blind post-fix regressions each matched 40 of 40 cases, with 0 wrong releases of 40 and 10 clean releases of 10 clean controls in each set. Supplied probes matched 14 of 14, with 0 wrong releases of 14 and QC 5 of 5 READY. The honest limit is that title and bin wording stays unread, movement headers lack a live-export check, and the fixed workflow has offline checks only. The product remains parked.

## Buyer and outcome

Made-up business: yes
Synthetic data only: yes
AI use disclosed: yes
Human approval before send: yes
Data processor: none connected; client must choose before real data
Hosting: production region and retention are the client's choice
Night-time owner: client stock lead and workflow operator roles, unassigned

No send path exists. The approval field records the boundary for future integration.
