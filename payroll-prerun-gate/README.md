# A review card before the pay run is submitted

When payroll is nearly due, see which supplied checks need a person before the finance manager submits the run.

**Constrained showcase, parked, no offer.** Synthetic data only. Every person and company in the examples is fictional. Critique only.

**Not built for:** submitting or paying payroll, sending Real Time Information (RTI), live Xero or any payroll system, deciding whether pay or a tax code is right, detecting fraud, or currencies other than GBP.

**Open limits:**

- Any non-blank note or payslip message sends the line to a person. The real share that holds is unknown.
- A checked bank change with no IBAN on the line can be READY. A person must check the account details. IBAN checks cover format, length and check digits only, not who owns the account.
- There are no live connections. All values are supplied. `decision_at` comes from the input; a live intake must stamp it itself.
- The switch is fixed when the workflow is generated. `DEMO_RUN` is a fixed reference reused on every execution. Receipts are unkeyed.
- The 21 n8n runs were on the private copy: same code, different display name and embedded digest. The shipped file itself has not been re-run in n8n.
- A hang, an abort by n8n, and pass-through of Output or Last Resort Hold were not tested in n8n. No later node checks those terminal nodes.
- Demand for a separate gate is unproven. BrightPay, Gusto, Staffology, Employment Hero and Sage already show pre-run variances. No time saving or financial benefit is measured.

## The problem

A payroll preparer may gather hours, punches, prior pay, bank-change checks and approvals from separate records. The finance manager needs to review the run before submission. The cost in hours is unmeasured here.

[Peers discussing the problem: double-checking payroll before running it](https://www.reddit.com/r/Payroll/comments/1s3t6hc/how_do_you_doublecheck_payroll_before_running_it/). The research record describes peers asking about checks across payroll reports. This does not establish that buyers pay. Existing native controls must be compared first.

## Before vs after

| Before | After in this synthetic showcase |
|---|---|
| Separate supplied records need comparing | Code compares typed fields and lists reasons on a card |
| A note needs interpretation | Any non-blank text holds for a person |
| Payroll is ready for the manager's review | The manager still reviews and submits every pay run |

## How it works

Code loads a synthetic envelope, checks source bindings, gross variance, hours, punches, roles, bank-change evidence, tax signals, approvals and duplicates. Code validates the result, makes a demo receipt and renders a card. Output reruns incoming READY decisions against the original line. Failure routes produce a hold. Disabled connectors are shown but disconnected; they are reference-only and untested. No AI model is used at run time. No judgement is delegated to a model.

![All nodes and edges rendered from the export](screenshots/workflow.png)

## Screenshots

These are data renders, not screen captures.

![Recorded test counts](screenshots/tests.png)
![Recorded manual synthetic n8n outcomes](screenshots/n8n-runs.png)

## Examples

All four cards use real engine output on fictional development fixtures. Account and employee details are omitted.

![Clean line](screenshots/example-clean.png)

Clean hourly line: gross equals prior gross, no missing punches, blank text. Output: READY_FOR_PAYROLL_SUBMIT, no reasons. A person still decides.

![Missing punches](screenshots/example-punches.png)

Hourly line with two missing punches. Output: HOLD_PAYROLL_REVIEW, MISSING_PUNCHES.

![Gross variance](screenshots/example-variance.png)

Current gross is 130 percent of prior gross. Output: HOLD_PAYROLL_REVIEW, GROSS_VARIANCE.

![Free text](screenshots/example-text.png)

Note: "Checked against rota sheet". Output: HOLD_PAYROLL_REVIEW, FREE_TEXT_PRESENT. Text is held without interpretation.

## Results

All measured results below are synthetic tests run on **25 December 2026**. Wrong release means READY where the expected label says HOLD. Clean release matters equally.

| Test type | Status matches / all | Full reason matches / all | Wrong releases / all | Clean releases / clean |
|---|---|---|---|---|
| Visible dev | 8 of 8 | 8 of 8 | 0 of 8 | 2 of 2 |
| Sealed regression | 40 of 40 | 40 of 40 | 0 of 40 | 10 of 10 |
| Blind regression | 40 of 40 | 40 of 40 | 0 of 40 | 10 of 10 |
| Supplied probe regression | 10 of 10 | 10 of 10 | 0 of 10 | 5 of 5 |
| Fresh probes | 40 of 40 | 39 of 40 | 0 of 40 | 12 of 12 |

![Labelled synthetic results chart](screenshots/results.png)

Unit and workflow tests, private copy: 1,793 passed of 1,793. Seal checks: 12 matching of 12. This published folder: 1,792 passed, 0 failed, 1 skipped of 1,793; the skipped test needs the private answer key. A separate evaluator comparison on 82,656 generated cases recorded 0 wrong releases of 82,656 and 29 reason-only differences of 82,656. All differences involved overtime above the cap with a sign-off that was not a record. The engine added OVERTIME_SIGNOFF_REQUIRED; the evaluator did not. The contract supports the engine. Both held.

Manual synthetic n8n tests: 21 intended outcomes of 21 runs, comprising 1 clean READY of 1 clean run and 20 intended holds of 20 hold runs. Fresh switch-off probes returned 0 READY of 40 cases.

Sealed, blind and supplied sets were rerun after the fix, so they are regression checks. Only the 40 fresh probes were new after the fix, written by the same test operator, who had seen earlier results. The blind set and the review came from the same AI tool family. The reviewer did not see the blind set. These limits matter when interpreting the results.

### Known limits

There was one review, by a separate AI tool, before the fix. It had no HIGH findings, so the fixed code had no second review. The build team checked the fix. Output used to trust a receipt anyone could recompute. It now reruns the checks on the original line.

| Review finding, paraphrased | Disposition |
|---|---|
| MED-1: Output trusted a computable receipt | fixed: original-line rerun |
| MED-2: workflow tests missed forged results and error routes | fixed: graph and forged-result tests |
| MED-3: tests overwrote the runtime record | fixed: record preservation check |
| MED-4: design overstated bank and raw-input checks | fixed: wording and Output checks; null IBAN remains a limit |
| LOW-1: stale planning sentence | fixed: removed |
| LOW-2: human-review instruction grammar | fixed: corrected |
| LOW-3: generated switch and fixed demo reference | limit: documented |
| LOW-4: grader accepted stale source digest | fixed: rejects stale or absent digest |

Still open, in the reviewer's words:

- LOW: "The shipped workflow hard-codes PAYROLL_GATE_ENABLED=true and a fixed runRef DEMO_RUN for every run, while config/gate.json's default false is never read at runtime."
- MED, open in part: "changed:true with VERIFIED, two valid verifiers and iban:null is READY (allowed by LABEL-CONTRACT 4.5)."

One fresh probe differed on reasons: prior period 1999-12 on a February 2027 line. Expected SOURCE_PERIOD_INVALID; engine returned SOURCE_MISMATCH. The engine accepts the date then finds the wrong month. Both hold. The expected label was retained and code unchanged.

Snapshots can be stale or fabricated. Role and approval bindings do not authenticate people. Later payroll or bank edits are unseen. The supplied seen-line register is not updated. Receipts do not establish source authenticity or that a node ran. Terminal output needs external supervision before a trial.

## Governance & reliability

This governance and reliability review covers a synthetic boundary. A finance manager reviews every line and submits every pay run. Preparer, approver, overtime approver, bank checkers and employee must be different people. Unknown input goes to a person. The tested kill switch holds even clean lines. No alert delivery is built; the client's finance manager or on-call operations role must own holds, failed runs and alerts.

Pay and bank details are personal data. The receipt log is for the demo only. The client chooses retention, hosting region, access and execution-data settings. Flag UK GDPR, EU GDPR, the EU AI Act, US payroll and privacy rules, and Singapore PDPA for the client's payroll adviser and counsel before any trial. These are referral flags, not legal determinations. Internal quality screen, run by the build team on 25 December 2026: CONSTRAINED, not a full pass. The graded runs used a fixed rules engine with synthetic records, and no live system was tested. It is a screen, not an outside review, and not a certification, pen test or legal opinion. This is never legal, tax or payroll advice. No compliance claim or fraud-prevention claim is made.

## Swap the tools

| Component | Here | Possible replacement |
|---|---|---|
| Orchestration | Inactive n8n export | A controlled batch runner |
| Intake and records | Supplied synthetic JSON | Authenticated mapped exports |
| Receipt storage | Execution memory | Durable access-controlled audit store |
| Review channel | Local card | Controlled finance review queue |

### Tailoring for a real client

All tailoring below is proposed work, untested here.

| Swap | Rough approach |
|---|---|
| Intake | Map actual exports to the schema; authenticate and stamp decision_at at intake |
| Employee register | Read employment status, type and starter flag from the client register |
| Timesheet and punch source | Bind hours and missing-punch summaries to employee and period |
| Bank change checks | Supply authenticated dual-check records; have a person check account details even without IBAN |
| Sign-off source | Bind distinct actors to line version and time from an authenticated approval source |
| Seen-line register | Add durable atomic duplicate checks and define retry handling |
| Audit store | Add durable writes, access control, retained chain head, retention and monitoring |
| Finance manager's channel | Add an access-controlled queue and supervised failure alerts |
| Overtime cap | Agree cap_minutes with the payroll adviser; revise policy and regression cases |
| 15 percent variance limit | Review the pinned inclusive threshold with the payroll adviser; change contract, code and tests together |

## Setup

See [SETUP.md](SETUP.md). Import inactive. No credentials are needed. The sealed answer key is not in this folder. Run the development cases and the documented tests. One seal check is skipped here.

## Cost per run

No AI model is used at run time, so model calls cost nothing. Monthly model-call cost is also zero at any volume while there are no calls. n8n hosting, compute, storage and staff review are not measured.

## Who this could help

**Buyer:** a finance manager at a small or medium employer with structured payroll intake and separate source records. **Daily user:** payroll preparer. **Trigger:** a pay run with scattered approvals, missing punches or unexplained changes.

| Objection | Answer |
|---|---|
| Our payroll tool already checks variance. | Compare existing controls first; a separate gap is unproven. |
| Our lines contain notes. | Every non-blank note holds; measure review workload first. |
| Does READY mean correct pay? | No. The finance manager reviews and submits. |
| Does the bank check establish ownership? | No. A person checks the account details. |
| Can we connect it now? | Source mapping, authentication, durable state and supervision need a separate trial. |

Parked means critique only.

## Case-study blurb

Fictional Bramwell Precision Components Ltd illustrates a payroll handover using synthetic records. Code prepares a card before the finance manager submits the run. On 25 December 2026 the blind regression matched status and reasons in 40 of 40 synthetic cases, with 0 wrong releases of 40 cases and 10 clean releases of 10 clean controls. Any non-blank text holds, bank ownership is not checked, and standalone demand remains unproven.

## Buyer and outcome

Made-up business: yes
Synthetic data only: yes
AI use disclosed: yes
Human approval before any submission: yes (this demo has no send, submit or payment path)
Data processor: none connected; client must assign before trial
Hosting: not measured; region is the client's choice
Night-time owner: client's finance manager or on-call operations role, unassigned

The approval line records a human boundary for any later integration.
