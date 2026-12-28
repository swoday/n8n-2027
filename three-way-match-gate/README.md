# Before a bill reaches accounts payable

When the invoice, purchase order and delivery record disagree, prepare a review card before a person decides.

**Constrained showcase, parked, no offer.** Synthetic data only. Every person and company in the examples is fictional.

**Not built for:** approving or paying a bill, posting to accounting, detecting fraud, reading line descriptions or free text, or currencies other than GBP.

**Open limits:** supplied records can be incomplete or invented. Line descriptions are not read, so a description mismatch is not caught. Any non-blank notes, memo or Other holds. Words inside identifiers are not interpreted. Legitimate split receipts with repeated references hold. A final hold can follow a retained READY audit row; the final item governs. Real review workload is unknown. The fixed workflow was checked offline only; the recorded n8n runs are from before the fix. Import of the fixed settings is unproven. READY is not approval to pay.

## The problem

An accounts payable (AP) preparer may have to compare a purchase order (PO), goods receipts and earlier bills before passing an invoice to an approver. Missing receipt data and unresolved differences create more chasing. No time saving or financial benefit has been measured here.

The supplied research records these **peers discussing the problem**. These links do not establish that buyers pay for a separate tool. They were not fetched during this documentation phase.

- [Peers discussing the problem: a request for three-way matching automation](https://www.reddit.com/r/Accounting/comments/1ijjsbk/anyone_know_of_a_good_3_way_match_ap_accounting/). The research describes an older discussion about a manual QuickBooks Enterprise Desktop process.
- [Peers discussing the problem: what follows a PO price variance](https://www.reddit.com/r/Accounting/comments/1vzulxr/what_happens_after_a_po_price_variance_is_found/). The research describes a practitioner asking who investigates and where the work goes.
- [Peers discussing the problem: invoices that do not align with POs](https://www.reddit.com/r/Accounting/comments/1iv5k3o/3way_match_invoice_doesnt_align_with_purchase/). The research describes an older discussion about price, received quantity and chasing supply chain colleagues.

## Before vs after

| Moment | Before | With this showcase |
|---|---|---|
| Prepare an invoice for review | Compare separate supplied records by hand | Code checks the structured fields and prepares a card |
| A discrepancy or non-blank note appears | Work out who should investigate | HOLD carries the accumulated reasons to a person |
| All pinned checks clear | A person still checks the bill | A person still checks and approves the bill |

Source authenticity, resolving differences and every approval stay with a person.

## How it works

```mermaid
flowchart LR
 A[Code: synthetic intake] --> B[Code: schema and channel checks]
 B --> C[Code: quantities, prices, links, duplicates and roles]
 C --> D[Code: audit receipt and guarded Output]
 D --> E[Person: review every bill]
 B --> F[Code: failure hold]
 C --> F
 D --> F
 F --> E
```

Every automated step is Code. No AI model is used at run time. No judge is used. These comparisons have pinned answers. The workflow neither approves nor pays, posts, edits a bill or contacts anyone. Unknown input holds. Reasons accumulate rather than replacing an earlier hold.

A repeated in-scope receipt reference gives `FIELD_INVALID` and leaves the received sum incomplete. A prior bill on the same PO line with a different item code gives `ITEM_MISMATCH`; its quantity stays out of the sum.

## Screenshots

These are renders, not screen captures. The workflow render reads every node and edge from the export, including error routes and disconnected stubs.

![All exported nodes and edges, rendered from the workflow export](screenshots/workflow.png)

![Recorded full tests beside documentation checks without withheld keys](screenshots/tests.png)

![Three pre-fix manual synthetic n8n runs and their final outcomes](screenshots/n8n-runs.png)

## Examples

These supplied dev examples were run through the real engine during documentation on 28 December 2026. All people and companies are fictional. No document references or role names are displayed. Quantities are input values, not performance claims. Amounts below are integer minor-unit input values, not commercial prices.

**Routine:** ordered 14; received 14; previously billed 5; current bill 9. Cumulative billed is 14. Output: `READY_FOR_AP_APPROVAL`, reasons `[]`. A person still approves.

![Synthetic clean example with supplied quantities and actual engine output](screenshots/example-clean.png)

**Invalid quantity:** ordered 6; received 6; current bill 0. Output: `HOLD_AP_REVIEW`, reasons `[ZERO_QUANTITY]`.

![Synthetic zero-quantity hold with actual engine output](screenshots/example-quantity.png)

**Price difference:** PO unit amount 400; invoice unit amount 415; allowed difference 2 minor units. Output: `HOLD_AP_REVIEW`, reasons `[PRICE_VARIANCE]`.

![Synthetic price-variance hold with actual engine output](screenshots/example-variance.png)

**Free text:** ordered 4; received 4; current bill 4; notes contain non-blank text. The note itself is omitted. Output: `HOLD_AP_REVIEW`, reasons `[FREE_TEXT_PRESENT]`.

![Synthetic free-text hold with the note omitted and actual engine output](screenshots/example-text.png)

All cards carry the same boundary: descriptions are unread; a mismatch is not caught. Notes, memo and Other hold when non-blank. READY is not approval to pay.

## Results

All rows below are synthetic post-fix runner checks on **28 December 2026**, from the supplied fix-close summary. Wrong release means READY where the expected result is HOLD. Clean release measures usefulness alongside wrong releases.

| Test type | Exact status and reasons | Wrong releases | Clean controls released |
|---|---|---|---|
| Supplied dev, visible during build | 8 of 8 | 0 of 8 | 2 of 2 |
| Sealed regression | 40 of 40 | 0 of 40 | 10 of 10 |
| Blind regression | 40 of 40 | 0 of 40 | 10 of 10 |
| Supplied probe regression | 12 of 12 | 0 of 12 | 5 of 5 |

The sealed, blind and supplied probe sets were rerun after the fix. They are regression checks, not new unseen post-fix tests. The dev set was visible. The supplied probe clean controls are the separately designated QC controls.

![Synthetic post-fix exact matches, clean releases and wrong releases with labelled count axes](screenshots/results.png)

| Other test type, 28 December 2026 | Count and denominator |
|---|---|
| Full Node tests, glob command | 1,351 passed of 1,351 |
| Full Node tests, directory command | 1,351 passed of 1,351 |
| Pre-fix unique test retention | 1,151 retained of 1,151; 0 removed of 1,151 |
| Added test names | 200 added of 1,351 post-fix tests |
| Seal checks | 11 matching of 11 |
| Switch off, sealed regression | 0 READY of 40 |
| Switch off, blind regression | 0 READY of 40 |
| Pre-fix manual n8n, clean | 1 READY of 1 |
| Pre-fix manual n8n, risky | 1 HOLD of 1 |
| Pre-fix manual n8n, forced engine failure at Output | 1 HOLD of 1 |

The three n8n runs were **before the fix**. The fixed workflow was checked offline only. The fixed n8n workflow is reference-only and untested. Neither these tests nor the regression results establish real invoice accuracy or real-world release rates. Documentation checks without withheld keys are reported separately in [SETUP.md](SETUP.md).

### Known limits

Review r1 returned FIX with one HIGH, four MED and seven LOW findings. One fix round was used. Review r2 on the fixed code returned PASS with no HIGH or MED remaining. The first review found wrong releases from repeated receipts and conflicting prior bills; the post-fix results above supersede the earlier test results.

| First review finding | What changed or remains |
|---|---|
| H1: repeated receipt counted twice | Repeated in-scope reference now holds with FIELD_INVALID and an incomplete received sum |
| M1: conflicting prior-bill item ignored | Same PO and line with a different item now holds with ITEM_MISMATCH |
| M2: unread words not disclosed | Card now lists descriptions, invoice numbers, supplier names and references as unread |
| M3: SDK lacked execution-data settings | Both exports now contain matching settings; import remains untested after the fix |
| M4: failure audit row missing | Failure route now uses the shared writer; manual-run persistence remains unestablished |
| L1: large register gets an imprecise reason | Shared structural visit and depth limits documented; a large input can hold as UNKNOWN_KEY |
| L2: source digest invented when absent | Missing or invalid digest now holds with AUDIT_FAILED and no receipt |
| L3: workflow test gaps | Exact-reason channel tests and forged-result paths added |
| L4: duplicated test registrations | Duplicate loading removed; both commands report the same unique count |
| L5: Output pass-through limit missing | Any final item without a top-level status must be treated as a hold |
| L6: payment boundary unclear | Card now says READY is not approval to pay |
| L7: commercial figure in a source evidence file | Partly resolved: that file must be excluded from the public copy |

H1 and M1 through L6 were resolved in review r2, including documented limits rather than expanded capability. These six LOW findings remain:

1. An unreadable receipt reference makes the received sum incomplete. QTY_OVER_RECEIVED is no longer reported alongside FIELD_INVALID. The result is still a hold.
2. If Output fails after Audit Receipt has written its row, the last retained row can say READY while the final result is a hold. The final item governs.
3. Words inside role IDs and item codes are also unread and can reach READY. The card lists descriptions, invoice numbers, supplier names and references, but does not list role IDs and item codes.
4. The SDK settings test uses stubbed SDK functions. A real import of the fixed settings is unproven. The n8n evidence is from before the fix.
5. The frozen descriptions of FIELD_INVALID and ITEM_MISMATCH do not cover a repeated receipt reference or a prior-bill item conflict. DESIGN records both decisions.
6. One goods receipt split into two rows for the same PO line now always holds under the repeated-reference rule. That follows the pinned decision. Legitimate split rows therefore cost extra manual review.

The pre-fix SDK omitted the execution-data settings. The recorded import therefore cannot establish that the fixed settings take effect. Thrown nodes, pass-through and forged-result combinations were checked offline, not in n8n. The synthetic audit chain may not persist between manual runs. A failed write or last-resort hold cannot promise a retained row. Hash receipts do not authenticate source records or prevent replacement without an external anchor. A host outage may produce no card; absence of output requires manual review.

Commercial source notes are not included in this public copy. No commercial figure is reproduced.

## Governance & reliability

This governance and reliability review covers the synthetic boundary. A person approves every READY. READY is not approval to pay. Four supplied roles must differ, but the code does not authenticate their identities or authority. Source completeness and freshness remain the client's responsibility.

The tested kill switch requires literal true to permit READY. Any other value holds while other checks continue. The exported value is set at generation time. There is no alert delivery. A client must assign the AP lead and workflow operator to holds, missing output and failures.

Real invoices may contain supplier and staff data. Flag UK GDPR and DPA, EU GDPR, transfers, access, processor terms and minimisation for the client's counsel. Retention and hosting region are the client's choice; no production processor is selected. EU AI Act classification and any future model use need review. US state privacy rules and regional rules such as Singapore PDPA need local review if relevant. Accounting controls, audit evidence, VAT and HMRC questions belong with the client's accountant and counsel. These are referral flags. This is never legal or accounting advice, and is not accounting, audit, VAT or HMRC advice. The review is a screen, not an outside review, and not a certification, pen test or legal opinion.

## Swap the tools

| Component | Here | Possible replacement |
|---|---|---|
| Orchestration | Inactive n8n export | Controlled batch runner |
| Intake | Synthetic JSON | Authenticated mapped exports |
| Source registers | Supplied PO, receipt and prior-bill arrays | Authorised read-only source adapters |
| Audit store | Synthetic workflow static data | Durable access-controlled store |
| Review channel | Local card; disconnected stubs | Controlled AP review queue |

### Tailoring for a real client

These changes are proposed and untested here.

| What to swap | Rough approach |
|---|---|
| Intake | Map export headers to the closed schema; reject missing fields and establish record origin |
| PO source | Load approved PO lines from the client's authorised source and preserve exact links |
| Receipt export | Map linked received quantities and define repeated-reference and split-lot handling |
| Prior bills | Supply complete billed quantities and a durable seen-invoice register; define retry behaviour |
| Role register | Bind the four roles to authenticated people and authority records |
| Audit store | Add durable writes, access control, external chain anchor, retention and monitoring |
| AP approver's channel | Connect a controlled review queue with owned failure alerts; retain human approval |
| Price tolerance | Agree the minor-unit threshold with the accountant; change policy, code and regression cases together |

Check actual export headers first. Mandatory non-blank text may make every record hold. Real usefulness must be measured before a trial.

## Setup

See [SETUP.md](SETUP.md) for the tested Node commands, the absent-key limitation, dev cases, inactive import, manual synthetic fixture and switch. The published folder will omit `answer-key/`. Run tests and the dev set, not the sealed set.

## Cost per run

No model calls exist, so there is no model-call cost. This is a property of the workflow, not a measured hosting bill. Compute, n8n hosting, storage, latency and staff review cost were not measured. No total monthly cost or saved-hours claim is made.

## Who this could help

**Buyer:** an AP lead at a small or medium firm with exportable PO and receipt records. **Daily user:** the AP preparer. **Trigger:** bills waiting for missing receipt evidence or variance resolution. Standalone demand remains unproven. Product PARKED; critique only.

| Objection | Answer |
|---|---|
| Our accounting system already matches bills. | Establish a missing control before considering a separate workflow. |
| Our receipts use split rows. | Repeated references hold, including legitimate splits. Measure the extra review work. |
| Our invoices have notes. | Every non-blank note holds. The real proportion is unknown. |
| Does READY mean we can pay? | No. A person reviews and approves every bill. |
| Can it spot hidden terms or fraud? | It does not read descriptions or identifier meanings, and does not detect fraud. |
| Can we connect live sources now? | Authentication, completeness, durable state and supervision need a separate trial. |

## Case-study blurb

Fictional Harrow & Vale Supplies Ltd illustrates a bill handover using synthetic records. Code compares a supplied invoice with its PO, receipts and prior bills before a person decides. On 28 December 2026 the blind post-fix regression matched status and reasons in 40 of 40 cases, with 0 wrong releases of 40 and 10 clean releases of 10 clean controls. Repeated receipt references now hold, including legitimate split rows. Descriptions remain unread, real workload is unknown and the product is parked.

## Buyer and outcome

Made-up business: yes
Synthetic data only: yes
AI use disclosed: yes
Human approval before send: yes
Data processor: none connected; client must choose before real data
Hosting: production region and retention are the client's choice
Night-time owner: client AP lead and workflow operator roles, unassigned

No send path exists. The approval field states the boundary for future integration.
