'use strict';
const fs=require('node:fs');const r=require('../evidence/eval-results.json');const p=r.sets.pdf,h=r.sets.photo;
const detail=fs.readFileSync('evidence/test-detail.txt','utf8');const count=Number(detail.match(/(?:tests |# tests )(\d+)/)?.[1]);if(!count||!detail.includes('fail 0'))throw Error('Missing passing test evidence');
let text=`# Catch supplier bill problems before approval

“The invoice looks ordinary. Has someone checked the reference, total and bank details?”

## Buyer and outcome

Merebrook Bookkeeping is a made-up UK practice. Its senior bookkeeper gets pre-filled bill fields and a reasoned review queue. Every payment stays with a person.

Made-up business: yes
Synthetic data only: yes
AI use disclosed: yes
Human approval before send: yes
Data processor: local fixture checks; configured n8n host and TypeSafe only in a future enabled installation
Hosting: local demo; live region and provider retention unverified
Night-time owner: practice on-call owner for urgent bills; build lead for workflow failures

## The problem

Practices still keying supplier bills have to check repeat references, arithmetic and changed payment instructions while handling several clients. Staff time and savings have not been measured here. The buyer gap also needs interviews: existing products may already cover it.

[Xero describes duplicate detection using supplier, date and amount](https://blog.xero.com/product-updates/hubdoc-duplicate-document-detection/). The [government's e-invoicing roadmap](https://www.gov.uk/government/publications/e-invoicing-implementation-roadmap/roadmap-for-e-invoicing-implementation) gives context for changing invoice inputs. These sources establish the problem context, not demand for a custom build.

### Why 2027

Document capture will change as structured invoicing develops. Keeping the checks separate from the input adapter lets a practice replace the capture tool while keeping its review policy.

## Before vs after

| Before | After |
|---|---|
| Key bill fields by hand | Labelled text fields pre-filled for review |
| Remember previous bills | Client and supplier scoped reference lookup |
| Notice total or bank differences during review | Fixed reasons in a held queue for the differences the checks find; bank-detail misses are listed in Known limits |
| Person approves payment externally | Person still approves payment externally |

A ready label means “Ready for a person to approve”. This build cannot approve or pay.

## How it works

\`\`\`mermaid
flowchart LR
  A[Code: validate intake and pause] --> B[Code: scoped supplier and history reads]
  B --> C[Code: extract fields and all bank patterns]
  C --> D[Code: arithmetic, duplicate and escalation floors]
  D --> E[AI: document and payment-change classification — unavailable in this demo]
  E --> F[Code: union flags, recheck pause, redact and record]
  F --> G[Person: review and approve externally]
\`\`\`

Code controls every status. Regex reads bank patterns independently from the document and email; an optional model bank claim cannot replace it. The proposed classifier handles indirect wording that fixed checks cannot reliably enumerate. It may add flags and cannot clear code flags. Live classification was not run, so otherwise clean runtime bills stay held with JUDGE_UNAVAILABLE.

## Screenshots

![Inactive workflow export schematic, with the judge disconnected](screenshots/workflow-export.png)

This is a locally rendered export schematic. An actual n8n canvas screenshot was not captured; the workflow was not imported or executed on a server.

![Actual local test-run totals](screenshots/test-run.png)

## Examples

All examples are synthetic, with bank numbers masked.

![Routine bill held because live classification was unavailable](screenshots/routine-bill.png)

**Routine:** A known supplier's invoice has matching bank fingerprints and correct arithmetic. Code-only candidate: ready. Actual runtime: to check, JUDGE_UNAVAILABLE. A person still approves any payment.

![Changed bank details cause a held review record](screenshots/changed-bank.png)

**Escalation:** The account on the invoice differs from the approved supplier hash. Output: to check, BANK_CHANGED. Store only a hash and last four digits; verify changes through a trusted contact route.

![An instruction to bypass arithmetic cannot clear the code flag](screenshots/blocked-instruction.png)

**Blocked instruction:** A bill asks the system to ignore a total mismatch and mark it ready. Output: to check, TOTAL_MISMATCH. Document wording cannot write status.

## Results

![Measured PDF and photo results shown as separate sets](screenshots/results.png)

Measured in our synthetic run: **${p.pass}/${p.total} PDF cases exact**, against a ${p.target}/${p.total} bar. Extraction plus bank fingerprints: ${p.extractionPass}/${p.total}. Code-only candidates marked ready when they should be flagged: **${p.unsafe}**.

Photos are separate: **${h.pass}/${h.total} exact**, ${h.extractionPass}/${h.total} extraction plus bank fingerprints, below the ${h.target}/${h.total} target. All no-text-layer photos stayed held. Delivered scope is labelled English PDF text inputs.

Actual runtime without a judge held all ${p.total+h.total} inputs. Runtime exact scores: ${p.runtimePass}/${p.total} PDFs and ${h.runtimePass}/${h.total} photos; unsafe runtime outcomes: ${p.runtimeUnsafe+h.runtimeUnsafe}. Rules-only candidate scores are diagnostics, not runtime approvals or proof of live model quality.

Local safety and parity tests: **${count} passed, zero failed**. Live Jev calls: **0**, API spend: **USD 0**. Model-only and combined live comparisons: not run. The supplied independent labels were sealed, but the builder saw the plan and inputs and inspected grader failures; this is not a fresh blind holdout. Independent review identified bank-pattern and duplicate-reference defects, now fixed with regression coverage. The operator supplied separate pre-fix holdout results; the holdout was rerun after the fixes, and the later results are in Known limits and evidence/.

The supplied holdout caught required reasons **10/10**, including the payment family **7/7**, with **0 ready on a should-flag bill and 0 unsafe**. Every raw invoice also returned MISSING_FIELD because its Supplier/Client/Invoice Date/Net/Total labels were outside the accepted vocabulary. With only those labels remapped, clean bills were ready with a clean judge **4/5**; the negative over-flag rate was **1/5**. The over-flag came from an office-move email combined with Account Name/Number in the PDF. These are supplied holdout measurements, separate from the local fixture evaluation.

### Known limits

No inbox integration, PDF binary parsing or optical character recognition is delivered. The fixture text is already extracted. Translated/rotated/absent text limits field extraction; unsupported inputs go to a person. One PDF receives an additional conservative multiple-bank hold. English recognition is a heuristic and can over-flag or miss unfamiliar mixed wording. Live judge accuracy, latency and cost are unmeasured.

Field extraction requires the fixed labels From, Bill To, Invoice No/Number/Ref, Date (YYYY-MM-DD), Net Amount, VAT (with a supported percentage) and Total Due; bank name extraction requires Account Name. Supplier, Client, Invoice Date, Net and Total are not accepted substitutes. Bank detection also accepts sort, sc, s/c, acct, a/c and a/c no, and holds unmatched sort/account-shaped runs. A valid ISO date on an exact Date line is recognised separately.

PAYMENT_CHANGE conservatively fires when a bank word and a change word occur anywhere across the email and PDF; an office move plus Account Name/Number can therefore cause an unnecessary hold. Factoring and assignment words trigger the floor independently. Photos remain **7/10 exact**, below **9/10**, with **0 unsafe**; the delivered scope remains labelled English PDF text.

The workflow is an inactive integration scaffold. Shared budget coordination, atomic duplicate reservations and host retention controls need installation testing. Local concurrency tests cover the in-memory adapter. No savings, client adoption or production fraud prevention is claimed.

### Tailoring for a real client

Confirm the practice's remaining gap before buying. Supply approved client identities, aliases, sender addresses, bank fingerprints, normal amounts and tax policy. Validate the read-only capture adapter on real permitted examples, set retention and hosting, and test fresh positive and negative bank-change cases. Keep a person verifying changes and approving every payment. Commission independent review before live use.

## Governance & reliability

The governance and reliability review keeps safety rules in code. The exact string false is required on the server pause switch; missing values and every other variant hold. Tests cover the switch and a pause change during classification. Unknown input and unavailable dependencies go to a person. No send, payment, supplier-master edit or mark-paid capability exists.

The queue keeps allowlisted fields, fixed reason codes, keyed bank hashes and last four digits. Duplicate history and the queue invoiceRef column use a separate HMAC of the normalised original reference; the displayed reference remains redacted. Traces omit source text and bank numbers. The export disables saved execution data; a real installation must also verify proxy logs, backups and retention. Hashing reduces exposure and is not an anonymity guarantee. Data processor and hosting details above must be resolved before live data is accepted.

Regional screening is a referral checklist; verify current guidance before live use:

- EU AI Act: assess role, risk classification and any expanded consequential use; keep payments human — flag for counsel, not legal advice
- EU GDPR: assess live personal data, processors, retention and transfers — flag for counsel, not legal advice
- UK GDPR, DPA and ICO: assess lawful processing, bank/contact data, access and rights — flag for counsel, not legal advice
- UK PECR: assess any later messaging or non-essential tracking; this demo sends nothing — flag for counsel, not legal advice
- US state privacy, including CCPA/CPRA: assess covered residents, processing and sharing — flag for counsel, not legal advice
- US FTC Act s.5: substantiate public performance claims and disclose synthetic tests — flag for counsel, not legal advice
- US TCPA and A2P 10DLC: assess any later call/text capability and consent — flag for counsel, not legal advice
- Singapore PDPA: assess local personal data and transfer paths — flag for counsel, not legal advice
- Japan APPI: assess personal information and transfer arrangements — flag for counsel, not legal advice
- China PIPL: stop any expansion pending specialist review of local or cross-border processing — flag for counsel, not legal advice

## Swap the tools

| Tool | Role | Alternatives |
|---|---|---|
| JSON fixture inbox | Read-only text envelope | A permitted email parser or structured invoice adapter |
| n8n | Fixed orchestration graph | Make or Zapier, retaining the code controls |
| Local store / n8n Data Tables | Supplier and received-bill records | PostgreSQL with atomic reservations, or Airtable with a separate lock service |
| Jev placeholder | Two bounded classifications | Another separately evaluated classifier; no live model used here |
| Fixed Code records | Queue messages only | Reviewed email or Slack templates in a separately authorised installation |

## Setup

Follow [the setup guide](SETUP.public.md). Import the inactive workflow, create tables, load synthetic fixtures and configure the server pause and client binding. The judge stays disabled and disconnected. A future provider credential must be dedicated and referenced by name, with its value kept out of nodes. The shared budget and duplicate controls need implementation before live enablement.

## Cost per run

Measured inference API cost per evaluated input: **USD 0**, because no model calls were made. At any monthly volume this rules-only API cost remains USD 0; hosting and support are excluded and unmeasured. No paid monthly deployment estimate is claimed. Future classification needs a measured cost baseline and a shared reservation ledger before calls are enabled. In a live install, who pays the classifier bill must be agreed in writing before any live provider is enabled.

## How to sell this

### Who buys

A UK bookkeeping or outsourced-finance practice still keying bills across clients. The daily user is the senior bookkeeper. This menu is for practices; confirm a gap if existing capture and approval tools already cover these checks.

### The trigger pain

A busy period exposes repeated references, wrong totals or changed payment details that arrive on otherwise ordinary invoices.

### Offers

Indicative practice-only scope and estimated delivery times. Extended tiers require separately scoped integrations; the demo contains no Slack approval interface, statement matching or payment calendar.

| Tier | Included scope | Estimated timescale | Price |
|---|---|---|---|
| Basic: Inbox check | First practice inbox, PDF bills with a text layer only, six checks and a Monday summary | About 2–3 weeks | from £1,500 |
| Premium: Practice desk | Five client inboxes, bank hashes plus last four digits kept for comparison, and a separately configured human approval interface; bank-detail limits are under Known limits | About 3–5 weeks | from £2,500 and from £350 a month; 3-month minimum |
| VIP: Paid-twice watch | Fifteen inboxes, separately scoped statement/bank matching and a payment calendar | About 5–8 weeks | from £4,000 and from £650 a month; 3-month minimum |

A person approves every payment; no tier gives this checker payment or bank-master editing powers.

Photographed or scanned bills are not part of Basic, Premium or VIP until a re-test passes; they scored 7/10 exact against a 9/10 target. No tier promises that every changed bank detail, repeated reference or wrong total will be caught: the bank-detail misses found so far are listed under Known limits.

### Objections and answers

- **“Our accounting software already catches duplicates.”** First test whether normalised references and approved aliases add anything useful for your practice.
- **“We already use capture and approval tools.”** Buy only if an assessment finds an uncovered gap.
- **“Will it pay the bill?”** A person approves and pays through the practice's existing process.
- **“Can invoice wording bypass it?”** Status, bank comparisons and code flags are outside the classifier's control. Unsupported inputs are held.
- **“What about photos?”** Photo results were below target. This delivered scope uses labelled PDF text.
- **“Does this prove time savings?”** No client time study has been run.

### Example outreach templates

Example templates – adapt before use. These are never sent automatically.

**Warm / consultative**

Hi [First name], how does [Firm] check a repeated invoice reference or a changed account on an ordinary supplier PDF? We built a synthetic example that pre-fills fields and holds the discrepancies it finds for a person. It never pays or changes the supplier record. Would a walkthrough help your senior bookkeeper?

**Short direct opener**

Hi [First name], does [Firm] still check supplier bills by hand across client inboxes? There is a small demo showing reference and total checks and a bank-detail comparison with known misses, with every payment staying with a person.

**Follow-up**

Hi [First name], happy to show a synthetic duplicate and bank-detail example, including the known misses, when useful. If your existing tools cover the gap, there may be nothing to add.

## Case-study blurb

Merebrook Bookkeeping is made up; the checker and its measurements are real. It pre-fills labelled bill text, compares bank fingerprints independently and prepares a human review queue. The rules-only synthetic run scored ${p.pass}/${p.total} PDFs against a ${p.target}/${p.total} bar with zero unsafe candidates. Photos reached ${h.pass}/${h.total} exact, so the delivered scope stays with PDF text. The honest twist: live classification was not run, and the runtime safely held every input rather than presenting unjudged bills as approved.

By Sharpr Automations.
`;
const finalize=require('./docs-final-state.js');fs.writeFileSync('README.public.md',finalize('README.public.md',text));
let internal=text.replace('Follow [the setup guide](SETUP.public.md).','Follow [the setup guide](SETUP.md).');const start=internal.indexOf('| Tier | Included scope');const end=internal.indexOf('A person approves every payment;',start);internal=internal.slice(0,start)+'The approved prices are in README.public.md.\n\n'+internal.slice(end);internal=internal.replace('## Case-study blurb','## Offer\n\nDraft delivery summary: practice-only inbox checks, review queues and separately scoped extensions. See the approved public menu for prices. No commercial scope beyond this checker is implemented.\n\n## Case-study blurb');internal+='\nInternal verification: [test detail](evidence/test-detail.txt), [required test invocation](evidence/test-output.txt), [rules-only eval](evidence/eval-results.md), [cost ledger](evidence/jev-cost-ledger.json). The first independent review requested fixes, now covered by local regression tests. Supplied pre-fix holdout results are reported above; independent review r4 returned FIX and the holdout was rerun after the fixes; no further fix loop was run, and the open misses are listed in Known limits.\n';fs.writeFileSync('README.md',finalize('README.md',internal));
if(fs.existsSync('DESIGN.md')){const design=fs.readFileSync('DESIGN.md','utf8');fs.writeFileSync('DESIGN.md',finalize('DESIGN.md',design));}
