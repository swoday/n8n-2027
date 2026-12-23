# A supplier asks for new bank details. What is missing before a person makes the change?

Prepare a review card from supplied evidence before the controller edits a supplier record.

**Constrained showcase, parked, no offer.** Synthetic data only. Every person and company in the examples is fictional.

**Not built for:** live supplier records, editing bank details, paying, making callbacks or detecting fraud.

**Open findings and limits:**

- Any note or non-blank free text sends the request to a person. The share of real requests without text is unknown. This may leave most requests needing manual review.
- A PASS or FULL_MATCH input does not prove a request is genuine. A hacked mailbox can pass domain checks. The workflow has no live connections. All values are supplied to it.
- Two UK IBANs that differ only in the bank code count as the same account.
- A hang or an abort by n8n was not tested. Nothing checks the last node if n8n bypasses it. An execution marked successful is insufficient evidence of a valid final item.
- `decision_at` comes from the input. A live intake must stamp it itself from a trusted clock or the callback-age check can be fooled.
- Final code review returned PASS with four LOW findings, still open. A crafted upstream item combined with a Gate pass-through can produce a forged READY (unreachable from plain JSON or the fixture loader). That finding, audit-store limits, a failure reason and a test that only documents a limit are listed under Known limits.
- There is no measured demand for a separate gate. Existing tools cover parts of this process. No client time saving or loss reduction has been measured.

Counsel flags: UK GDPR and account suffix storage, payment-control liability, UK reimbursement scope and Nacha obligations. These are questions for counsel, not legal advice. No compliance or fraud-prevention claim is made.

## The problem

At fictional Bramley & Stone Builders Merchants Ltd, a fictional accounts-payable coordinator gathers evidence for a supplier bank-change request. The controller needs to know which checks are missing before making any edit. The time spent is unknown.

Practitioner demand is unproven, and no public thread text was verified.

## Before vs after

| Before | After in this synthetic showcase |
|---|---|
| A person gathers evidence from separate records. | Code compares supplied records in one review. |
| A missing callback may need another search. | A missing callback is listed on the card. |
| A note needs reading. | Any non-blank note routes to a person. |
| An account edit awaits a controller. | An account edit still awaits a controller. |

A person always makes the callback, approves the request and applies any change.

## How it works

```mermaid
flowchart LR
  A[Code: synthetic intake] --> B[Code: schema and channel]
  B --> C[Code: compare master, callback, approval, account and exposure]
  C --> D[Code: collect every reason and hold any free text]
  D --> E[Code: validate card and write redacted receipt]
  E --> F[Code: check receipt and output]
  F --> G[Person: controller decides and makes any change]
```

No AI model is used. Each in-scope check has a pinned answer. Missing, unknown or malformed evidence holds the request. No later signal clears a reason.

`READY_FOR_CONTROLLER_UPDATE` means the supplied data passed the pinned checks. The controller decides. `HOLD_HUMAN_REVIEW` means a person must review the reasons.

Blank is null, `""` or whitespace after NFKC normalisation and removal of zero-width characters. The removal set is U+180E, U+200B to U+200D, U+2060 and U+FEFF. This is a structural text check, with no interpretation of meaning.

## Screenshots

These PNGs are evidence renders. The workflow diagram is rendered from the export and is not a screen capture.

![All workflow nodes and exported edges, including disabled stubs](screenshots/workflow.png)

![Recorded test total and documentation-phase test rerun](screenshots/tests.png)

![Status agreement, wrong releases and clean releases by synthetic set](screenshots/results.png)

![Recorded manual n8n cases and their final outcomes](screenshots/n8n-runs.png)

## Examples

These fictional companies and synthetic inputs come from the visible development set. Engine output was rerun for these illustrations. They are examples, not hidden-set scores. Account details are masked. Every card repeats that text holds and PASS or FULL_MATCH does not prove a request is genuine.

![Fictional timber supplier, clean supplied evidence](screenshots/example-clean.png)

**Clean:** fictional Dev Timber Yard Ltd. No text, recorded callback, separate approver, matching supplied account check and below-cap exposure. Output: `READY_FOR_CONTROLLER_UPDATE`, reasons `[]`, account suffix `0101`. The controller makes any change.

![Fictional cement supplier, no callback record](screenshots/example-callback.png)

**Missing callback:** fictional Dev Cement Co Ltd. Callback record absent. Output: `HOLD_HUMAN_REVIEW`, reason `CALLBACK_MISSING`, account suffix `0104`. A person must make and record the callback.

![Fictional bricks supplier, text needs a person](screenshots/example-text.png)

**Free text:** fictional Dev Bricks Supplies Ltd. Email body contains a request to update the remittance account. Output: `HOLD_HUMAN_REVIEW`, reason `FREE_TEXT_PRESENT`, account suffix `0105`. A person reads the text.

![Fictional glazing supplier, malformed account format](screenshots/example-account.png)

**Other hold:** fictional Dev Glazing Ltd. Sort code has the wrong length. Output: `HOLD_HUMAN_REVIEW`, reason `ACCOUNT_FORMAT`, account suffix absent. A person obtains corrected evidence.

## Results

All rows below are synthetic tests run on **23 December 2026**. Counts come from the post-fix verification summary. A wrong release means READY when the label expects HOLD. Clean releases measure usefulness beside that error measure.

| Test type | Status agreement | Exact status and reasons | Wrong releases / all cases | Clean released / clean cases |
|---|---|---|---|---|
| Sealed regression | 40 of 40 | 40 of 40 | 0 of 40 | 10 of 10 |
| Blind regression | 40 of 40 | 40 of 40 | 0 of 40 | 10 of 10 |
| Supplied-probe regression | 10 of 10 | 10 of 10 | 0 of 10 | 5 of 5 |
| Fresh probes written after the fix | 35 of 35 | 23 of 23 with reason labels | 0 of 35 | 10 of 10 |

The sealed, blind and supplied sets were rerun after the fix, so they are regression checks. Only the fresh probes were new after the fix. In the fresh set, 12 of 35 were graded on status only. The development set was visible during the build; the blind set was written in a separate session. All sets share one written contract, so agreement does not establish that the contract suits real work.

| Other test type, 23 December 2026 | Recorded result |
|---|---|
| Seeded random comparison A against a contract-based evaluator | 0 wrong releases of 60,000 comparisons; 0 exceptions of 60,000 |
| Seeded random comparison B against a contract-based evaluator | 0 wrong releases of 60,000 comparisons; 0 exceptions of 60,000 |
| Node unit and workflow tests, recorded post-fix | 219 passed of 219; one only documents a limit |
| Node tests in this published folder | 218 passed, 0 failed, 1 skipped of 219; the skipped test needs the private answer key |
| n8n manual runtime cases, recorded post-fix | 11 expected outcomes of 11 manual runs: 1 READY and 10 HOLD |
| n8n tested file against shipped file | The 11 manual runs were on the private copy: same code, different display name and embedded digest. The shipped file itself has not been re-run in n8n. |
| Kill switch, blind regression | 0 READY of 40 cases with switch off |

Random comparisons still had reason-code differences where both sides held. The tests do not measure request authenticity. The n8n runs tested throws and ordinary pass-through items, not crafted items combined with executor faults, hangs or aborts. The instance run used a disabled no-op in place of the data-table stub and allowed execution results to be saved for inspection.

### Known limits

The four LOW findings below are quoted word for word from the final review Findings list. They were not fixed.

- **LOW, `lib/workflow.js:4-6`:** the stage markers and receipts are not authenticated. A Gate pass-through combined with a crafted upstream item gives a forged READY. This is unreachable with the current literal loader, and DESIGN's "detect pass-through" claim needs that qualifier.
- **LOW, `lib/workflow.js:5`:** the workflow audit row stores `decision_at` unnormalised (not UTC, against PLAN.md:112) and hard-codes `GATE_ENABLED:true`. Its static-data store grows without limit and can fork under concurrency.
- **LOW, `scripts/build-workflow.js:17`:** Person Review Failure records ENGINE_ERROR even when Audit Receipt failed (PLAN.md:74 says AUDIT_FAILED).
- **LOW, `tests/fix-round1.test.js:16`:** the tautological terminal pass-through test counts as a test.

Further limits: approval and account-check records have no timestamps, so age is not checked. A master phone number altered before the request is not detected. Phone formats are not converted between national and international forms. Exposure amounts are checked separately, not added. UK account format checks are syntax checks, without a UK modulus service. The workflow static-data receipt store is for the demo only. Account numbers in the test data are made up; US routing numbers in valid format may match real banks and are used only to test the format check.

## Governance & reliability

This governance and reliability review covers a synthetic workflow. A controller makes every change in the accounting system. Requester, approver and callback logger must be three different people. READY is a review status, never payment authority.

The kill switch is tested: the recorded blind regression on 23 December 2026 returned 0 READY of 40 cases with it off. Unknown input goes to a person. Thrown failures route to held results within the tested boundary. Final-node bypass needs external supervision. Alert delivery is not built. The client's on-call Finance Controller must own alerts, failed executions and holds before a trial starts.

Full account values are compared in memory. Output retains only the last 4 characters, or last 2 for accounts of at most 6 characters. Raw text, phone numbers and full account values are excluded from the review output and audit trace. The workflow export disables execution-data saving; the manual runtime evidence used saving for inspection. The client must choose retention, access permissions and hosting region. UK or EEA hosting is a proposal, not a deployed control.

| Regional screen | Question for counsel, not legal advice |
|---|---|
| UK GDPR and EU GDPR | Lawful basis, processor roles, account suffixes, retention, access and transfers. |
| EU AI Act | No model is used; reassess any added AI or changed purpose. |
| US | State privacy rules and payment-control liability; Nacha scope for ACH activity. |
| Singapore PDPA | Local processing, notices, retention and cross-border transfers. |
| UK reimbursement scope | Eligibility and scope depend on the payment and parties; no reimbursement promise. |

No compliance claim or fraud-prevention claim is made.

Internal quality screen, run by the build team on 23 December 2026: CONSTRAINED, not a full pass. The graded runs used the shipped rules engine with synthetic records. No live system and no real request was tested. It is a screen, not an outside review, and not a certification, pen test or legal sign-off.

The n8n workflow ran only by hand, on an inactive copy, with synthetic data. Its Slack, accounting and audit-table connections are disabled stubs: reference-only and untested.

### Buyer and outcome

The fictional accounts-payable coordinator gets a review card. A real client's controller would remain accountable for edits. No client outcome has been measured.

Made-up business: yes
Synthetic data only: yes
AI use disclosed: yes
Human approval before any bank edit: yes (this demo has no send or payment path).
Data processor: none connected; no model provider
Hosting: no live runtime connected; client chooses region and retention
Night-time owner: fictional on-call Finance Controller; real trial requires a named owner

The human-approval field records the boundary for any later integration.

## Swap the tools

### Tailoring for a real client

| Part | What to swap and roughly how |
|---|---|
| Intake | Replace the literal fixture loader with an authenticated form or queue adapter. Stamp decision_at at trusted intake. Keep the closed schema and text holds. |
| Supplier master | Replace the supplied mock with a read-only accounting-system or controlled-register lookup. Check provenance and snapshot completeness. |
| Callback log | Read a separate controlled log or case system, bound to the request and master's phone. A person still makes the call. |
| Approval source | Read a separate approval system or controlled approval record with named active people. Preserve three-way separation. |
| Account check | Use an authorised account-check service or bank evidence adapter. Bind the result to the full requested account. FULL_MATCH does not prove authenticity. |
| Exposure source | Read the payment-run system or ledger snapshot, with completeness and freshness rules. Review currencies and cap policy. |
| Audit store | Replace workflow static data with a durable append-only store, concurrency control, retention and a separate chain-head anchor. |
| Reviewer channel | Replace the disconnected stub with an access-controlled case queue or finance inbox, after review. Assign alert ownership and require controller action. |

These are proposed changes, untested here. Connection work needs source authentication, permissions, freshness checks, external execution supervision and counsel review before a real trial.

## Setup

Use the offline steps in [SETUP.md](SETUP.md). Import the workflow inactive and run only a synthetic fixture manually. No credentials are needed for the demo. The published folder excludes the sealed answer key; run the development set and the test command. One seal check is skipped here.

## Cost per run

No AI model is used. Running cost of model calls is zero because there are none. For each documented test run, model calls are 0 of all calls made by this workflow. Monthly model-call cost remains zero at any volume while the workflow makes no model calls. n8n hosting, compute, storage and staff review costs are not measured. This is not a total operating-cost estimate.

## Who this could help

**Buyer:** a finance controller at a small or medium business with separate request, callback and approval records. Daily user: an accounts-payable coordinator.

**Trigger:** a bank-change request before a payment run, or a review that finds scattered callback records. Suitability depends on request frequency and the share that need text review.

| Objection | Answer |
|---|---|
| Our accounting system already covers this. | Compare its checks first. There is no measured gap requiring a separate gate. |
| Most requests arrive as email text. | All non-blank text holds. Measure the manual workload before considering a trial. |
| Can it tell whether the request is genuine? | A PASS or FULL_MATCH input does not prove a request is genuine. People remain responsible for evidence and edits. |
| Is it ready for live supplier records? | Live adapters, audit storage, supervision and legal review remain untested work. |

Parked means critique only. The useful next question is which real process gaps this pattern misses.

## Case-study blurb

Fictional Bramley & Stone Builders Merchants Ltd needs a clearer handover before changing supplier bank details. This synthetic showcase produces a review card from supplied evidence, with a controller responsible for every edit. On 23 December 2026, the post-fix blind regression matched status and reasons in 40 of 40 cases, with 0 wrong releases of 40 and 10 clean releases of 10 clean controls. The honest limit is practical: any free text holds, the real text-free share is unknown, and there is no measured demand for a separate product.
