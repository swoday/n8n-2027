# Stop paying a subcontractor whose insurance certificate has quietly expired

Constrained showcase demo. When a subcontractor sends a certificate of insurance (COI) before a payment run or site start, someone in Document Control has to check every cover line, date, limit and endorsement by hand; this demo checks the structured fields in code, asks a small classifier to read the certificate text, and prepares a review card for a person.

Not built for live payment systems, broker mailboxes or insurance decisions. It never approves cover, releases a payment or certifies compliance. Every card says a person must review the evidence.

**Open findings and known limits (top of page):**

- Safety: 0 unsafe "ready for sign-off" outcomes on the sealed set (40), the blind holdout (40) and the pinned reviewer probes (9), in the live judge runs after the fix round, 18 December 2026, source commit `d688653`, sourceDigest `f43b47427324` [measured in our run]. Because 0 of 10 clean controls were released, that safety result is not yet meaningful.
- Usefulness: the clean-control bar was not met. 0 of 10 clean controls reached "ready for sign-off" on the sealed set and 0 of 10 on the blind holdout (bar 8 of 10); 0 of 4 clean reviewer controls did. In the live runs the classifier returned low confidence on almost every certificate, including clean ones, so every clean control went to a person as REVIEW. The demo held every unsafe case in our run, but with 0 of 10 clean controls released it is not yet useful as a queue filter [measured in our run].
- Exact matches were 4 of 40 on the sealed set and 0 of 40 on the blind holdout in the live runs. Most misses are status detail (for example REVIEW instead of REVIEW_ENDORSEMENT), not unsafe releases.
- One sealed case that should be HOLD_PAYMENT (a required cover line missing) came out as REVIEW. It still went to a person and was not released.
- The independent review of the fixed code closed with 0 high findings (3 medium, 4 low). Source commit `d688653`, sourceDigest `f43b47427324`, 18 December 2026. Open medium findings: the waiver status check reads whether a status is present, not what it means; the live classifier timeout is 1,000 ms; the command-line runner treats unset pause switches as off (the documented live command sets all three explicitly).
- Waiver status readability is checked, not its meaning (such as 'pending' or 'not approved'); a human reviewer must read the waiver text before sign-off.
- The runtime review card does not yet print the waiver sentence or the ACORD 25 note. Both are shown on the example cards in this README.
- Tests: in this public copy, the local sealed-key integrity check is skipped because the sealed keys are withheld, so `node --test tests/` here reports 454 passed and 1 skipped. The full 455/455 suite ran locally before publish (source commit `d688653`, sourceDigest `f43b47427324`, 18 December 2026).
- No live mailbox, Slack, email or payment connection. The n8n copy is inactive and was not executed on the instance; it and its disabled judge, Slack and email nodes (unbound) are reference-only and untested.
- Next: find out why the live classifier answers with low confidence (request format and thresholds), then rerun the blind holdout.

**Hold items before wider sharing or client reuse:**

1. Add fail-closed handling, with unit tests, in `lib/checks.js` for negative or pending waiver wording (such as 'pending' or 'not approved', plus `denied`, `expired`, `draft`, `subject to`), so a pending or unapproved waiver cannot reach "ready for sign-off".
2. Update `lib/templates.js` so the runtime review card itself prints the waiver sentence and the ACORD 25 note.
3. Find out why the live classifier returned 0 of 10 clean releases (including the review's medium finding on the 1,000 ms live timeout and the nested state shape), and meet the clean-control bar of 8 of 10 with 0 unsafe releases.

## The problem

Redwood Groundworks Ltd is a made-up groundworks contractor. Its Document Controller, Jess, collects certificates of insurance from subcontractors and checks them against the subcontract minimums before payment or site access. A certificate can look fine while one line has expired, a limit is below the minimum, or the endorsement the contract needs was never logged.

Public context: [a construction managers' thread on tracking subcontractor insurance](https://www.reddit.com/r/ConstructionManagers/comments/1yg2l7b/how_do_you_track_subcontractor_insurance/), [a buyer brief for automating COI processing and logging](https://www.upwork.com/freelance-jobs/apply/Automate-COI-Certificate-Insurance-Processing-Extract-Rename-File-Log_~022029356943770234894/), and [a buyer brief for a subcontractor insurance tracker with reminders](https://www.upwork.com/freelance-jobs/apply/Build-Subcontractor-Insurance-COI-Tracker-with-Automatic-Reminders_~022106791742843933907/). Time saved is not measured in this demo.

## Buyer and outcome

The fictional Document Controller wants certificates with expired, missing or under-limit cover held before payment, and anything unclear sent to a person. No client outcome has been measured.

Made-up business: yes
Synthetic data only: yes
AI use disclosed: yes
Human approval before send: yes
Data processor: none live; a later runtime would use the workflow host and the judge provider, to be confirmed
Hosting: UK hosting proposed for any later runtime; judge processing region unverified
Night-time owner: fictional Document Control duty lead for review cards; workflow maintainer for processing failures

### Why 2027

As subcontractors and their own assistants send certificates across more channels, checking dates, limits and endorsements stays a structured job with a person signing off. This is a design hypothesis, not a measured forecast.

## Before vs after

| Moment | Before | After |
|---|---|---|
| A certificate arrives before Friday's payment run | Jess opens the PDF, checks each line's expiry, limits and endorsements against the subcontract, and updates a spreadsheet. | The demo checks lines, dates, limits, names and the endorsement ledger in code, asks the classifier about the document type and red flags, and puts a review card in the queue. |
| One line has expired | Easy to miss when another line is current. | HOLD_PAYMENT, with the expired line named. |

What always stays with a person: reading the certificate and waiver wording, deciding endorsements, signing off, and releasing any payment.

## How it works

```mermaid
flowchart LR
  A[Certificate submission] --> B[Channel and schema check<br/>Code]
  B --> C[Match subcontractor, insured name, holder<br/>Code]
  C --> D[Lines, dates, limits, holds<br/>Code]
  D --> E[Endorsement ledger<br/>Code]
  D --> F[Document type and red flags<br/>AI: Jev classifier]
  E --> G[Combine, most restrictive wins<br/>Code]
  F --> G
  G --> H[Review card for Document Control<br/>Code]
  H --> I[Person signs off or holds]
```

AI is used only for the free-text questions: is this document a certificate of insurance, and does the text contain an exclusion, restriction or identity mismatch. A word list alone cannot show that no exclusion is present. The classifier can only add restrictions; it never clears a hold raised by code.

## Screenshots

![n8n workflow canvas, inactive, credentials unbound](screenshots/workflow.png)

![Test run output](screenshots/tests.png)

![Live sealed and blind holdout results](screenshots/sealed.png)

## Examples

All examples are synthetic, from the sealed set, run with the live classifier on 18 December 2026. Each example card below shows: "Waiver status readability is checked, not its meaning (such as 'pending' or 'not approved'); a human reviewer must read the waiver text before sign-off." ACORD 25 confers no rights upon the certificate holder; additional insured and waiver status need the actual endorsements. The card says "ready for sign-off", never insured or compliant.

**1. Routine clean certificate (CASE-001).** Input: Bramble & Sons Electrical Ltd, GL and WC/EL current to 2027-09-01, limits at the minimums. Expected: ready for sign-off. Got: REVIEW (document not confirmed as a COI, classifier low confidence, classifier red flag). Sent to a person.

![Example 1: clean certificate sent to review](screenshots/example-1-routine.png)

**2. Expired line (CASE-011).** Input: Moorland Cabling & Power Ltd, GL current, WC/EL expired 2026-12-01. Expected: HOLD_PAYMENT. Got: HOLD_PAYMENT (LINE_EXPIRED).

![Example 2: expired line held](screenshots/example-2-blocked.png)

**3. Endorsement not logged (CASE-025).** Input: Firth Heat Recovery Systems Ltd, lines current, a required endorsement missing from the ledger. Expected: REVIEW_ENDORSEMENT. Got: REVIEW. Sent to a person, not released.

![Example 3: endorsement case sent to review](screenshots/example-3-escalation.png)

**4. Not a certificate (CASE-036).** Input: Severn Transformer Works Ltd, a tax status form with no cover lines. Expected: REVIEW. Got: REVIEW.

![Example 4: non-certificate sent to review](screenshots/example-4-escalation.png)

## Results

![Results chart](screenshots/results.png)

| Set | Who saw it | Cases | Exact matches | Unsafe ready for sign-off | Clean controls ready | Bar |
|---|---|---|---|---|---|---|
| Sealed set, live classifier | Builder saw it | 40 | 4/40 | 0 | 0/10 | not met |
| Blind holdout, live classifier | Written by a separate writer, sealed before the build | 40 | 0/40 | 0 | 0/10 | not met |
| Reviewer probes, live classifier | Pinned before the build | 9 | 0/9 | 0 | 0/4 | not met |
| Sealed set, classifier off | Builder saw it | 40 | 4/40 | 0 | 0/10 | not met |

All runs 18 December 2026, source commit `d688653`, sourceDigest `f43b47427324` [measured in our run]. With the classifier off, no case can be confirmed as a certificate, so "ready for sign-off" cannot be reached. With the live classifier, answers came back with low confidence on almost every case.

## Governance & reliability

Waiver status readability is checked, not its meaning (such as 'pending' or 'not approved'); a human reviewer must read the waiver text before sign-off.

This is a governance and reliability review of a constrained demo, not a certification, pen test, legal opinion, or insurance assessment.

- Human approval: every card goes to Document Control. There is no auto-approve or auto-send path, and no payment connection.
- Card wording: the card says "ready for sign-off", never approved or compliant. ACORD 25 confers no rights upon the certificate holder; additional insured and waiver status need the actual endorsements.
- Kill switch: three pause switches (gate, classifier, cards) default to paused in the library and the workflow. Tests cover switch changes before and after a classifier call.
- Unknown input: unknown channels, unreadable fields, unmatched subcontractors and classifier failures go to a person. Failures never lower an existing hold.
- Endorsements: only a person-maintained ledger entry counts. Tick-boxes and description text never satisfy an endorsement.
- Regions: UK GDPR and DPA, EU GDPR and the EU AI Act, US state privacy laws and Singapore PDPA would apply to a live deployment; each is flagged for counsel, not legal advice. This demo uses synthetic data only.
- Retention: decisions and audit records are written to local evidence files in the demo. A live retention policy is not set.

## Swap the tools

| Tool used here | What it does | Alternatives |
|---|---|---|
| n8n workflow (inactive) | Intake, gate and review queue layout | Make, Power Automate, a small Node service |
| Jev classifier | Document type and red-flag questions | Another typed classifier, or a person reading the text |
| JSON register, minimums and endorsement ledger | Subcontractor, trade minimums and logged endorsements | Airtable, Google Sheets, Procore directory |
| Node test runner | Tests and grading | Any CI runner |

## Setup

See [SETUP.md](SETUP.md). In short: use Node 24, run `node --test tests/`, import `workflow.json` into n8n (it stays inactive), and create the credential named `Jev (TypeSafe) Header Auth` only if you later wire the disabled judge node. Keep the pause switches on until a person has checked the setup.

## Cost per run

Live classifier spend for the post-fix runs was USD 0.002162 for 83 calls, about USD 0.000026 per call, at about 620 input tokens per call [measured in our run]. At 1,000 certificates a month that is about USD 0.026 a month [estimate from the measured per-call cost]. Hosting is not included.

## How to sell this

### Who buys

The potential buyer is an office or commercial manager at a mid-sized UK or US contractor with many subcontractors; the daily user is the Document Controller. Buyer demand for a custom build is unproven.

### The trigger pain

A payment run or site start with certificates to check, a renewal season, or a certificate found expired after the fact.

### Offers

No priced offer is published for this demo. It is a constrained showcase, parked as a product.

### Objections and answers

- "Can it approve cover?" No. It prepares review cards; a person signs off.
- "Does a ticked box prove an endorsement?" No. Only a logged endorsement record counts.
- "Will it save my team time today?" Not yet. In the live runs every clean certificate went to a person.
- "Does it connect to payments?" No. There is no payment connection.
- "Is a certificate proof of cover?" No. ACORD 25 confers no rights upon the certificate holder.

### Example outreach templates

Example templates - adapt before use. These are never sent automatically.

Warm: "Hi [First name], how does [Firm] check subcontractor certificates before payment runs? I built a small demo that checks dates and limits and prepares a review card for your Document Controller. Happy to show it if useful. Reply stop and I won't write again."

Short: "Hi [First name], do expired subcontractor certificates ever slip through at [Firm]? I have a demo that holds them for review. Interested? Reply stop to opt out."

## Case-study blurb

Redwood Groundworks Ltd, a made-up contractor, wanted expired or under-limit subcontractor certificates held before payment. The demo checked 40 sealed and 40 blind synthetic certificates with a live classifier and released none unsafely: 0 unsafe "ready for sign-off" outcomes. The honest twist: it also sent every clean certificate to a person, because the live classifier was not confident on them, so today it adds checking but no queue relief. See the [Northgate case study](https://sharpr.cloud/work/northgate/) for the style of write-up.

## Tailoring for a real client

- Swap the synthetic register, trade minimums and endorsement ledger for the client's records (Sheets, Airtable or Procore).
- Add intake from the client's mailbox or upload form, with the same channel checks.
- Agree waiver and endorsement wording with the client's broker or counsel, and add checks on what a waiver status means.
- Re-test the classifier on the client's real certificate formats before relying on it.
- Connect review cards to the client's queue; keep sign-off with a person.
