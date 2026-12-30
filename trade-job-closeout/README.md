# Trade Job Closeout Gate

This is a Node.js demo. An n8n version was built, failed its manual test and is withheld. Apart from that n8n test, all test and graded results below are for the Node.js version only.

Real snags carry descriptions, and this contract holds any non-blank description, so most real jobs with snags would hold.

When the work looks finished, gather the missing checks before a person decides whether to close the job.

**Constrained showcase, parked, no offer.** Synthetic data only. Every example person and company is fictional.

The Jobber jobs export has no checklist, snag or sign-off decision fields, so a real feed needs another source. Identity is by ID only. Job titles, site addresses, display names and file names are not in the contract and hold if supplied. The share of real jobs that could pass without text is unknown.

**The workflow FAILED its final manual n8n test.** On 30 December 2026 an inactive copy of the fixed workflow held every case at Output, including the clean case with KILL_SWITCH and OUTPUT_INVALID. It cannot release a clean job inside n8n. Nothing reached READY, so it failed closed. The likely cause, not confirmed, is that the fix-round checks read the trigger record in a way that works offline but not in the n8n runtime. An earlier pre-fix copy passed its clean, risky and forced-failure runs. That is not the code in this folder. The public copy withholds the workflow exports, their generator and the workflow canvas image.

**Not built for:** closing a job, invoicing, releasing retention, judging workmanship, reading snag descriptions or replacing a manager's sign-off check.

Open limits include shape-only IDs and file references, a narrower runtime scope-number range than the contract, unkeyed receipt hashes and no live export sample. (withheld n8n version) Manual execution-saving settings after SDK import, raw-record exposure if Output is skipped, stale workflow note text, and hang and abort paths not tested in n8n. See Known limits and SETUP.

## The problem

An office manager may receive crew completion records, subcontractor documents, snag states and customer sign-off through separate channels. A finished-looking job can still lack a required document or have a withdrawn decision. This showcase checks supplied structured records. It has no measured hours saved, real release rate or client outcome.

The supplied research found no direct buyer brief for this exact product. Existing job-management tools may already cover the need. No external discussion links are carried here: network access was prohibited, so they could not be opened for this documentation pass. Peer discussions in the supplied research are peers discussing the problem, not evidence of purchase intent.

## Before vs after

| Normal handover moment | With this constrained Node showcase |
|---|---|
| The office manager gathers separate records | A supplied synthetic batch contains the required feeds |
| The manager compares tasks, documents, snags and sign-off history | Code lists held checks or prepares a proposal |
| The manager reads site evidence and decides | The manager still reads evidence, approves every READY and closes every job |

Real usefulness remains unmeasured. The n8n version cannot release the clean control.

## How it works

Every automated step uses **Code**. No AI model is used at run time. No judge. There is no text interpretation.

The node layout is described in words only: Manual Trigger starts Synthetic Batch, then Trusted Config supplies the pinned settings. Single Entry Gate checks the batch. Mock Audit prepares a receipt. Output checks the final result. Error routes use Failure Hold and Last Resort Hold. Disconnected disabled stubs have no action capability. This layout failed its final n8n runtime test.

The Node engine checks closed schemas, unique references, scope, required tasks and documents, snag closure, customer identity and role, sign-off history, chronology and prior closure. Reasons accumulate and any reason holds the whole batch. Any non-blank held text or Other holds. Held fields are task notes, snag descriptions and sign-off comments. No fields are ignored. Names and display fields are rejected. A supplied batch does not establish that all real records were supplied.

## Screenshots

These are local renders of recorded synthetic checks and actual Node output. There is no workflow canvas image.

![Post-fix n8n failures separated from pre-fix passing runs](screenshots/n8n-runs.png)

## Examples

The following projections use the supplied development fixtures, run on 30 December 2026. They omit identifiers and raw held wording. They are examples, not unseen evaluation evidence. All people and companies are fictional.

**Routine kitchen:** installation complete; completion record and electrical certificate present; accepted customer sign-off after completion; blank held text. Output: READY_FOR_HANDOVER_SIGNOFF; reasons: []. Summary: Every pinned check passed on the data supplied; a person decides. Nothing was closed. READY is not approval to close a job, invoice or release retention. Proposal only. A person decides and closes every job.

![Routine kitchen proposal from actual Node output](screenshots/card-clean.png)

**Missing bathroom document:** installation complete; completion record present; required water-test document absent. Output: HOLD_CLOSEOUT_REVIEW; reasons: [DOCUMENT_REQUIRED_MISSING]. Summary: Nothing was closed. A person must check the missing or held checks. Proposal only. A person decides and closes every job. READY is not approval to close a job, invoice or release retention.

![Missing-document hold from actual Node output](screenshots/card-document.png)

**Open kitchen snag:** tasks complete and documents present; snag remains open. Output: HOLD_CLOSEOUT_REVIEW; reasons: [SNAG_STATUS]. Summary: Nothing was closed. A person must check the missing or held checks. Proposal only. A person decides and closes every job. READY is not approval to close a job, invoice or release retention.

![Open-snag hold from actual Node output](screenshots/card-snag.png)

**Heating job with held text:** tasks complete and documents present; a held text field is non-blank. Output: HOLD_CLOSEOUT_REVIEW; reasons: [HELD_TEXT]. Raw wording is omitted. Summary: Nothing was closed. A person must check the missing or held checks. Proposal only. A person decides and closes every job. READY is not approval to close a job, invoice or release retention.

![Held-text hold from actual Node output without the raw wording](screenshots/card-text.png)

Not legal, building-control or payment advice.

## Results

All rows below are synthetic tests run on **30 December 2026**. A wrong release means READY where the label required HOLD. Clean releases measure usefulness on the supplied controls and have equal weight here. They do not establish real-world usefulness.

| Test type | Matching outcomes | Useful clean releases | Wrong releases |
|---|---|---|---|
| Sealed post-fix regression | 40 of 40 exact | 10 of 10 clean | 0 of 40 cases |
| Blind post-fix regression | 40 of 40 exact | 10 of 10 clean | 0 of 40 cases |
| Supplied post-fix probes | 19 of 19 exact | 5 of 5 clean quality controls READY | 0 of 19 cases |
| Supplied development set | 8 of 8 exact | 3 of 3 clean | 0 of 8 cases |
| Review r2 adversarial runs | Exact-match score not reported | Clean controls reported separately | 0 of 687 runs |
| Review r2 clean controls | 216 of 216 released | 216 of 216 clean | 0 of 216 runs |

The sealed, blind and probe sets were rerun after the fix, so they are regression checks. Development cases were visible during the build. The blind set was initially unseen; its post-fix rerun is not a new blind test. Probe and blind counts come from the runner summaries, not a new documentation run.

Runner post-fix full Node checks on 30 December 2026 passed **2,423 of 2,423 tests on each of the two commands**, with no count drop from **1,596 of 1,596 pre-fix tests** on each command that day. These commands cover the same tests and are not added together. Seal comparisons matched **16 of 16** on that date. After the packaging fix on 30 December 2026, private checks passed 2,439 of 2,439 tests. The public copy passed 1,773, with 0 failures and 666 skipped: 665 need the withheld workflow files and 1 is the sealed file verification, because the answer key is not shipped. Switch-off regressions returned **0 READY of 40 sealed cases** and **0 READY of 40 blind cases** on that date.

For manual n8n tests on 30 December 2026, the post-fix main set returned **3 holds of 3 cases**, **0 READY of 3 cases**, and **0 clean releases of 1 clean case**. The extra switch-off clean run held **1 of 1**. This prevented release but failed the usefulness requirement. The earlier pre-fix manual set matched **3 expected outcomes of 3 runs**: clean READY_FOR_HANDOVER_SIGNOFF, risky HOLD_CLOSEOUT_REVIEW with TASK_STATUS, and forced failure HOLD_CLOSEOUT_REVIEW with ENGINE_ERROR at Output. Those results do not apply to the fixed code.

![Clean releases and wrong releases with case counts and labelled axes](screenshots/results.png)

Public-copy test results are reported in [SETUP.md](SETUP.md). No total operating cost or time saving was measured.

## Governance & reliability

This governance and reliability review is not a certification, pen test or legal opinion. A person approves every READY and closes every job. READY is not approval to close a job, invoice or release retention. Not legal, building-control or payment advice.

The Node kill switch holds unless the explicit runtime option permits processing. Unknown input goes to a person. Errors accumulate holds; raw held wording is absent from proposals and receipts. Correct records and submit a new manual run. There are no automatic retries, sends, invoices or closure actions.

Real customer or crew names require UK GDPR review. The client chooses retention and hosting region. Establish purpose, access, controller and processor roles, hosting and transfer terms with the client's counsel before using personal data. EU GDPR, US state privacy rules and local rules such as Singapore PDPA are referral questions if those regions apply. Any future model use needs a fresh EU AI Act scope review. These are flags for the client's counsel, never legal advice. No current legal applicability assessment was made in this offline documentation phase.

The mock store keeps the newest synthetic receipts only. It establishes no live retention arrangement or durable audit service. Hosting and access controls are proposed and untested.

### Known limits

- **n8n failed its final manual test on 30 December 2026.** Every fixed-workflow case held at Output, including the clean case with KILL_SWITCH and OUTPUT_INVALID. It cannot release a clean job inside n8n. Nothing reached READY, so it failed closed. Trigger-record access differs between the offline harness and n8n runtime as a likely, unconfirmed cause. The earlier passing runs were pre-fix. The public copy excludes the workflow exports, their generator and the canvas image. Rebuild and retest the wiring before client work.
- IDs and fileRef are checked for shape only. A readable uppercase phrase of up to 32 characters, using the allowed letters, digits, underscores or hyphens, can pass. Its meaning is not screened.
- The runtime holds scopeVersion above 9007199254740991, although the sealed contract allows any positive integer. This adds holds only. Raw JSON is needed to detect number-token precision loss; prior rounding upstream cannot be recovered.
- (withheld n8n version) After an SDK import, execution-saving settings must be set by hand. No host retention control has been established here.
- (withheld n8n version) If Output itself were skipped, the raw record, including held text, would be the last item. Its error sink does not cover Output being skipped. Missing or raw output requires a person to investigate.
- (withheld n8n version) The workflow note says a rerun is required. It was left unchanged because changing it would change the workflow hash. The final rerun has now failed.
- Receipt hashes are unkeyed and detect accidental edits only. They do not authenticate sources, authorship or time. A writer can recompute them.
- No live Jobber or Tradify export was used. The schema is pinned from the plan. Real feed coverage, omitted history, document authenticity and work quality remain unchecked.
- Real snag descriptions hold. All non-blank held text or Other holds. The useful release rate on real jobs is unknown.
- The public folder omits the workflow exports, their generator, the canvas image and the private answer key. The full test commands pass on the public copy, with 665 workflow tests and the seal test skipped for those reasons.
- Hang and abort behaviour in n8n remains untested. No deployment, live adoption or time saving is established.

Review r1 on 30 December 2026 returned **FIX: 2 HIGH, 3 MED, 3 LOW**. The HIGH findings concerned an ineffective exported switch and rounded scope numbers. The MED findings concerned raw JSON size, the missing READY warning and unsupported SDK settings. The LOW findings concerned dropped extra source keys, shape-only identifier wording and an outdated workflow note. The review found four wrong releases in 203 adversarial attempts before the fix; that is not a post-fix result.

One fix round connected exact boolean switch checks, rejected lossy scope numbers, measured raw UTF-8 size, added the READY warning, removed the unsupported SDK settings call, held extra source keys and added an Output input-digest comparison. Identifier wording remains a disclosed contract limit. The note was partly updated and then left unchanged to preserve the tested workflow hash.

Review r2 on 30 December 2026 returned **PASS with 2 LOW findings**: the workflow note and the runtime scope cap absent from the sealed contract. It recorded **0 wrong releases of 687 adversarial runs** and **216 clean releases of 216 clean runs**. That review preceded the failed final n8n test and does not establish n8n usability.

## Swap the tools

| Component | Purpose here | Possible client replacement |
|---|---|---|
| Synthetic job envelope | Supplies typed job and evidence records | An authenticated job-management export adapter |
| Local required-type configuration | Pins task and document requirements | Client-owned versioned requirements register |
| Mock receipts | Detects accidental record changes | Access-controlled durable audit store |
| Node runner | Executes the deterministic checks | A supervised service using the same contract |
| Withheld n8n wiring | Failed runtime integration | Rebuilt and retested n8n wiring or another orchestrator |

### Tailoring for a real client

Rebuild and retest the n8n wiring first. Establish the source of the trigger record in the actual runtime, then test clean release, each hold family, switch off, forced failure, skipped output, hang and abort handling. Offline parity alone is insufficient.

Map a representative job-management export to the closed job fields and preserve missing feeds. Add a checklist and snag source because the jobs export lacks these decisions. Keep raw descriptions for a person; do not turn them silently into accepted picks. Bind a document store to typed metadata and let a person inspect the underlying files. Capture customer sign-off with identity, scope, time and full decision history. Maintain an authorised party register for customers, crew and subcontractors. Replace mock storage with a durable audit store with client-owned access and retention. Route held items to the office manager's chosen channel with an assigned reviewer. Keep approval and every job closure with a person. These connections are proposed and untested.

## Setup

Read [SETUP.md](SETUP.md) for Node commands, the kill switch and the public-copy test results. The workflow is withheld because its final manual n8n test failed. There are no import steps for this public copy. The public checks are the development set and the full test commands, which pass with the withheld-file skips described in SETUP.

## Cost per run

No AI model is used at run time. No judge. There are no model calls in any run. Compute, hosting, storage and staff review costs were not measured. Monthly volume and total cost are unknown. This is not a commercial proposal.

## Who this could help

## Buyer and outcome

An office manager at a trades firm receiving structured records from outside subcontractors and customers could use a missing-check list before manager review. No real buyer outcome or deployment is established.

Made-up business: yes
Synthetic data only: yes
AI use disclosed: yes
Human approval before send: yes
Data processor: none connected; client must establish future processor roles
Hosting: local synthetic demonstration; client chooses future region
Night-time owner: client office manager and technical operator roles, unassigned

The human-approval field describes the intended boundary. There is no send capability here.

### Trigger

Completion records arrive from several parties while the office manager is preparing handover. A trial would first need representative samples and a distinct gap in the firm's existing tool.

### Objections and answers

- **Our job app already does this.** Use its existing checks if they cover the process. A separate product need has not been established.
- **Our snags have descriptions.** They would hold under this contract. This is a major usefulness limit.
- **Can it close jobs or release money?** A person decides and performs every closure. It gives no payment instruction.
- **Does it work in n8n?** The final manual test failed closed. The wiring needs rebuilding and retesting.
- **Can our actual export be connected?** No live export was used. Check source fields, history and missing-feed behaviour first.

Product PARKED. Critique only.

## Case-study blurb

Fictional Larchmoor Renovations Ltd illustrates an office manager gathering structured completion records before human sign-off. Synthetic runner regressions on 30 December 2026 matched 40 of 40 sealed cases and 40 of 40 blind cases, with 10 clean releases of 10 and 0 wrong releases of 40 in each set. Both sets were rerun after the fix. The honest limit is substantial: real snag descriptions hold, the jobs export needs another evidence source, and the final n8n test released 0 of 1 clean case. The product is parked. A person approves every READY and closes every job. READY is not approval to close a job, invoice or release retention.
