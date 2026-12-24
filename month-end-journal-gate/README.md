# A review card before the month-end journal is posted

At close, see which supplied checks need a person before the controller posts the journal.

**Constrained showcase, parked, no offer.** Synthetic data only. Every person and example business is fictional. Critique only.

**Not built for:** posting to the ledger, live Xero or QuickBooks data, approving journals, detecting fraud, or foreign-currency journals.

**Open findings:** one MED and five LOW findings remain from the final review. They were not fixed in code or tests. The MED concerns overstated test coverage, including 20 duplicate counted tests. The full findings are under Known limits below.

**Limits that matter before reading the results:**

- Any non-blank narration, note or line description sends the journal to a person. Xero requires a narration on every manual journal, so most real Xero journals may hold. The real share is unknown.
- An attached backup reference is checked for format only. It does not prove the backup exists or supports the amount.
- The workflow has no live connections. All values are supplied to it. `decision_at` comes from the input. A live intake must stamp it itself.
- The 16 n8n runs were on the private copy: same code, different display name and embedded digest. The shipped file itself has not been re-run in n8n.
- A hang, an abort by n8n, and pass-through of Output or Last Resort Hold were not tested. No later node checks those terminal nodes.
- Demand for a separate gate is unproven. ApprovalMax already sells multi-step approval for Xero manual journals and QuickBooks Online journal entries. No client time saving or financial benefit is measured.

## The problem

A finance controller may receive a proposed journal with separate account, period, backup and sign-off records. Gathering them at close adds review work. The time cost has not been measured here.

These links are **peers discussing the problem**, as described in the research record. They are not evidence that buyers pay:

- [Peers discussing the problem: reviewing staff journals before posting](https://www.reddit.com/r/Accounting/comments/1cnckue/accounting_managers_in_industry_do_you_review_all). An accounting manager asks how peers review staff entries before posting.
- [Peers discussing the problem: manual journal review](https://www.reddit.com/r/Accounting/comments/1hgt5r9/manual_journal_entry_review). A discussion of review workflow before close.
- [Peers discussing the problem: separation of duties](https://www.reddit.com/r/Accounting/comments/1p4n71l/segregation_of_duties_issue). A discussion of preparer and approver separation and audit scrutiny.

## Before vs after

| Before | After in this synthetic showcase |
|---|---|
| The controller gathers separate supplied records. | Code puts the pinned checks and reasons on a review card. |
| Missing records and text need investigation. | They hold for a person with visible reasons. |
| The controller decides whether to post. | The controller still decides and posts every journal. |

READY means every pinned check passed on the data supplied; the controller decides. It is not approval.

## How it works

```mermaid
flowchart LR
  A[Code: load synthetic records] --> B[Code: wrap one intake]
  B --> C[Code: check fields and collect reasons]
  C --> D[Code: write demo receipt]
  D --> E[Code: check output and render card]
  E --> F[Person: review and post separately]
```

Code checks the schema, integer amounts, balance, dates, accounts, backup metadata, sign-off separation, cap, supplied seen register and currency. All non-blank prose holds. No AI model is used. These are fixed comparisons; text is not interpreted. Errors route to a hold within the tested boundary.

## Screenshots

These are evidence renders, not screen captures. The workflow drawing reads every node and edge from the export. Disabled connectors are shown but disconnected; they are reference-only and untested.

![All exported nodes and edges, rendered from the workflow export](screenshots/workflow.png)

![Recorded test counts for the private copy and this published folder](screenshots/tests.png)

![Recorded manual synthetic n8n outcomes](screenshots/n8n-runs.png)

## Examples

These cards use real engine output from development data. Three use unchanged fixtures. No development fixture contains free text, so the text card uses a copy of the clean fixture with only a synthetic note added in memory. It is a separate illustration, not a scored development case. Amounts are synthetic, expressed in GBP minor units. The displayed input summaries omit identifiers and staff details. The prose itself is not echoed by the engine. Every example person and business is fictional.

![Clean synthetic journal review card](screenshots/example-clean.png)

**Clean:** blank narration, notes and line descriptions; total debits 15,000 and credits 15,000 minor units; posting date 20 October 2026; version 1. Output: `READY_FOR_CONTROLLER_POST`, no reasons. The controller reviews and posts separately.

![Negative-amount synthetic journal review card](screenshots/example-amount.png)

**Amount:** one debit is negative 5,000 and one credit is positive 5,000 minor units; posting date 20 October 2026; version 1. Output: `HOLD_CLOSE_REVIEW`, `LINE_AMOUNT_NEGATIVE`. Totals are unavailable. A person resolves the invalid amount.

![Free-text synthetic journal review card](screenshots/example-text.png)

**Text illustration derived from the clean dev fixture:** the only change is a non-blank synthetic note, "Synthetic note for controller review". Total debits and credits are each 15,000 minor units; posting date 20 October 2026; version 1. Output: `HOLD_CLOSE_REVIEW`, `FREE_TEXT_PRESENT`. A person reads the note.

![Closed-period synthetic journal review card](screenshots/example-period.png)

**Period:** supplied posting period is LOCKED; total debits and credits each 15,000 minor units; posting date 20 October 2026; version 1. Output: `HOLD_CLOSE_REVIEW`, `POSTING_PERIOD_NOT_OPEN`. A person checks the close calendar.

Every card carries the same limitation: ATTACHED checks reference syntax only; it does not prove the document is genuine or supports the amount.

## Results

All results below are **synthetic tests run on 24 December 2026**. A wrong release means READY where the expected label says HOLD. Clean releases measure usefulness beside wrong releases, with equal weight.

| Test type, 24 December 2026 | Status and reasons exact / all cases | Wrong releases / all cases | Clean releases / clean controls |
|---|---|---|---|
| Visible development set | 8 of 8 | 0 of 8 | 2 of 2 |
| Sealed regression | 40 of 40 | 0 of 40 | 10 of 10 |
| Blind regression | 40 of 40 | 0 of 40 | 10 of 10 |
| Supplied-probe regression | 10 of 10 | 0 of 10 | 5 of 5 |
| Fresh probes written after the fix, second run | 38 of 38 | 0 of 38 | 10 of 10 |

![Exact outcomes, clean releases and wrong releases by synthetic test set](screenshots/results.png)

The development set was visible during the build. The blind set was written in a separate session. Sealed, blind and supplied sets were rerun after the fix, so they are regression checks. Only the 38 fresh probes were new after the fix, written by the same test operator, who had seen earlier results. They are not an outside test. All sets share one written contract.

The first fresh-probe run matched 0 of 38 exact labels on 24 December 2026. All inputs used the wrong backup-reference prefix, so all also held with `EVIDENCE_REFERENCE_INVALID`. There were 0 wrong releases of 38 cases and 0 clean releases of 10 clean controls. Only the prefix was corrected, from BK- to EV-, for the second run. Expected labels did not change.

| Other test type, 24 December 2026 | Result and denominator |
|---|---|
| Recorded Node unit and workflow suite, isolation off | 1,732 passed of 1,732 counted tests. MED-A identifies 20 of these as duplicates. Many others are table-generated, so this is not a count of distinct ideas. |
| Recorded seal check | 12 matching files of 12 checked. |
| Comparison with a separate contract-based evaluator | 151,631 generated cases compared: 0 wrong releases of 151,631; 0 clean journals held of 5,342 evaluator-clean cases; 0 reason differences of 151,631; 0 exceptions of 151,631. |
| Recorded n8n manual synthetic runtime | 16 intended outcomes of 16 runs: 1 clean READY of 1 clean run; 15 intended holds of 15 hold runs. |
| n8n tested file against shipped file | The 16 runs were on the private copy. The shipped file differs only in display name and embedded digest, and has not been re-run in n8n. |
| Recorded switch-off regression | 0 READY of 40 sealed cases, 0 of 40 blind cases, 0 of 10 supplied probes and 0 of 38 fresh probes. |
| Node suite in this published folder | 1,731 passed, 0 failed, 1 skipped of 1,732. The skipped test needs the private answer key. |
| Documentation visible-development rerun | 8 exact of 8 with switch on, 2 clean releases of 2; 0 READY of 8 with switch off. |

The comparison comprises 91,625 single-change cases, 60,000 seeded random cases and 6 non-object cases, totalling 151,631 on 24 December 2026. It did not vary configuration. Contract agreement does not establish accounting correctness or process fit.

The one fix round had two parts. Part 1 answered the first review. Part 2 fixed a fault that only the real n8n run showed, where every clean journal was held. Output and Failure Hold had read the Loader's empty default branch. The explicit branch lookup restored the intended clean release. The final manual results above are for that code.

The runtime instance used disabled no-ops for Slack and the data-table stubs and saved execution results for inspection. The export disables execution-data saving. No n8n calls were made for these documents.

### Known limits

The following are quoted word for word from the final review Findings list, using its suggested wording for MED-A. Finding identifiers are retained. These findings were not fixed in code or tests. Root DESIGN wording now records MED-A, LOW-C, LOW-D and LOW-E; the protected plan copy and fix record remain unchanged.

**MED-A:**

> Failure Hold pass-through on the error path is checked only by the reviewer's simulation, not by the shipped tests or the n8n run.

**LOW-A: the harness hard-codes the default branch.**

> In `tests/workflow.test.js:4` the default-branch mapping is keyed by node name and not derived from `connections`. It never throws for an unexecuted node or a missing branch. If the graph is rewired, the harness will not follow it.

**LOW-B: plan/DESIGN.md is out of date.**

> It lacks the N8N-1 accessor paragraph in DESIGN.md:65, so the two DESIGN files differ.

**LOW-C: three stale or incomplete statements.**

> - fix-round1.md "Remaining limits" still says changed-code n8n was not run and that import.md is historical evidence for the old digest. The runner has since replaced import.md with a run on the current code (sha `1d1431cc…`).
> - Line 3 says "Local engine decisions are unchanged". That is true only for dev and sealed and for part 2. Part 1 changed engine reasons through MED-1, LOW-1 and the cap.
> - DESIGN.md does not list a hung non-terminal node as untested. Only import.md does.

**LOW-D: duplicates and item count within one run.**

> - Two copies of the same clean journal in one run are both READY. This is allowed by the PLAN (line 135: the seen register is never updated and repeated cases keep their decisions), but DESIGN.md does not say so.
> - A Loader that returns zero items stops the run with no hold card at all.
> - Neither case happens with the shipped Loader, which always emits one item.

**LOW-E: control comes from item 0 only.**

> Policy (`gateEnabled`, `outputFailure`) is read from the Loader's item 0 for the whole run. That is safe, as A7 shows, but it is not documented.

Read the current runtime and results records ahead of stale fix-record statements. Use one journal per run. Duplicates rely on the supplied seen register.

## Governance & reliability

This governance and reliability review covers supplied synthetic data. A controller posts every journal outside the workflow. Preparer, reviewer, approver and any second approver must be different people. No waiver, submitted approval assertion or free text can clear a hold.

The kill switch is tested, with the dated switch-off counts above. Only boolean true enables it. Unknown input holds for a person. Thrown failures reached visible holds in the recorded manual runs. Hangs, aborts and terminal pass-through remain untested. A live trial needs external execution supervision, empty-run detection and alerts owned by the client's on-call Finance Controller. Alert delivery is not built.

The receipt log is for the demo only. Receipts use an unkeyed digest, can be replaced and do not authenticate records. Stored links are not checked against stored rows. Manual runs start at genesis; only the newest 200 rows remain. Last Resort Hold omits the receipt and original reasons and collapses a failed batch to one unattributed hold. Staff identifiers and prose are omitted from receipts. Version matching does not authenticate a person or detect an edit made without changing the version.

Retention, access and hosting region are the client's choice. Export settings are a starting point, not deployed hosting controls. Real staff identifiers can be personal data. Refer intended reliance to the client's accountant or auditor and counsel before a trial.

| Regional screen | Referral question for counsel |
|---|---|
| UK GDPR and EU GDPR | Lawful basis, transparency, processor roles, access, retention, hosting and transfers. |
| EU AI Act | No model is used; reassess a changed purpose or any added AI. |
| US | Financial-reporting controls, SOX relevance, state privacy rules and public claims. |
| Singapore PDPA | Local processing duties, retention and cross-border transfers. |

Internal quality screen, run by the build team on 24 December 2026: CONSTRAINED, not a full pass. The graded runs used a fixed rules engine with synthetic records, and no live system was tested. It is a screen, not an outside review, and not a certification, pen test or legal opinion. This is never legal, accounting or audit advice. No compliance claim or fraud-prevention claim is made. No professional sign-off or client deployment is claimed.

## Buyer and outcome

The fictional finance team at fictional Alder & Finch Engineering Ltd gets a card for controller review. No real client outcome is measured.

Made-up business: yes
Synthetic data only: yes
AI use disclosed: yes
Human approval before any posting: yes (this demo has no send or posting path)
Data processor: none connected; no model provider
Hosting: no live connections; client chooses hosting region and retention
Night-time owner: fictional on-call Finance Controller; real trial requires assignment

That line records a human boundary for any later integration.

## Swap the tools

| Tool here | Purpose | Possible alternatives, untested |
|---|---|---|
| Node.js code | Pinned checks and cards | Another maintained deterministic runtime |
| n8n manual workflow | Run synthetic records through fixed steps | A controlled job runner or case system |
| JSON fixtures | Supply separate synthetic context | Read-only accounting snapshots or a controlled register |
| Workflow static data | Demo receipt log | Durable database or append-only audit store |
| Disabled channel stubs | Show future boundaries | Access-controlled case queue or finance inbox |

### Tailoring for a real client

| Part | What to swap and roughly how |
|---|---|
| Intake | Replace the literal Loader with authenticated intake. Stamp decision_at from a trusted clock. Keep one journal per run and validate the closed schema. |
| Chart of accounts | Load a read-only authoritative snapshot, with freshness, eligibility and completeness rules. |
| Close calendar | Fetch controlled periods and lock dates, bound to the entity and decision time. |
| Sign-off source | Read separate controlled identity and approval records. Bind each to the journal version and preserve separation of all roles. |
| Backup store | Resolve references through an authorised document store. A person must assess whether the backup supports the journal. |
| Seen-journal register | Replace the supplied snapshot with durable reservations and atomic duplicate checks. Define retry and concurrent-run handling. |
| Audit store | Replace static data with durable storage, access control, concurrency handling, retention and external integrity monitoring. |
| Controller's channel | Connect an access-controlled review queue. Assign hold and alert ownership and require controller action. |
| Cap | Have the controller and accountant set policy. The shipped ceiling is 100,000 GBP minor units; lower positive caps are accepted. Raising it needs a contract, code and test review. |

All tailoring is proposed work, untested here. Authentication, freshness, permissions, supervision and professional review remain prerequisites to a real trial.

## Setup

Follow [SETUP.md](SETUP.md). Import inactive, keep connectors disabled and run a synthetic fixture manually. No credentials are needed. The sealed answer key is not in this folder. Use the development cases and the documented test command. One seal check is skipped here.

## Cost per run

No AI model is used. Running cost of model calls is zero because there are none. Monthly model-call cost remains zero at any volume while there are no model calls. n8n hosting, compute, storage and human review are not measured. No total operating-cost estimate is claimed.

## Who this could help

**Buyer:** a finance controller at a small or medium business with structured journal intake and separate account, period, backup and sign-off records. Daily user: an assistant accountant.

**Trigger:** a busy close or a review that finds scattered backup and stale sign-offs. Process fit depends on journal volume and how many journals contain prose.

| Objection | Answer |
|---|---|
| Our approval tool already does this. | Compare existing controls first. ApprovalMax already covers multi-step journal approval. A separate gap is unproven. |
| Our Xero journals all have narration. | They will hold. Measure the resulting review workload before considering a trial. |
| Does ATTACHED mean the backup supports the amount? | No. It checks recorded status and reference format only. A person assesses the document. |
| Can READY be posted automatically? | A controller reviews and posts every journal. Posting is outside this build. |
| Can we use live records now? | Source adapters, durable storage, supervision and professional review remain untested work. |

Parked means critique only. Which missing check or practical limit would matter in a real close?

## Case-study blurb

Fictional Alder & Finch Engineering Ltd wants a clearer handover before month-end posting. This synthetic build turns supplied journal and context records into a review card, with a controller posting every entry. The blind regression on 24 December 2026 matched status and reasons in 40 of 40 cases, with 0 wrong releases of 40 and 10 clean releases of 10 clean controls. The practical limit stays visible: all non-blank prose holds, Xero requires narration, and demand for a separate product is unproven.
