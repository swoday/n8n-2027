# Check the chargeback evidence before the deadline runs out

Constrained showcase demo. A chargeback lands, the proof is spread across the order, the carrier and the support inbox, and the response deadline is close; this demo checks the synthetic evidence, sorts each dispute into one of four statuses and prepares a draft packet for a person to review and submit.

> **Counsel flags, not legal advice.** Use synthetic data only. Never include a full card number or CVV, and mask the customer name, postcode and IP. Card-network rules such as Visa Compelling Evidence 3.0, Mastercard dispute rules and response deadlines were not checked for this demo; use the current processor and network guides. Never fabricate or alter evidence. A person reviews the packet and submits it.

Not built for live processors, real customer data, automatic submission or legal advice. This is not a certification, pen test or legal opinion.

**Open findings and known limits (top of page):**

- Safety: 0 unsafe READY outcomes on the sealed set (40), the blind holdout (40) and the reviewer probes (10), with the live judge after the fix round, run 21 December 2026 [measured in our run].
- Usefulness: clean controls reached READY on 10 of 10 sealed cases, 10 of 10 blind cases and 5 of 5 probe controls (bar 8 of 10, met) [measured in our run].
- The sealed set matched 31 of 40 labels exactly, and 38 of 40 on status. Two fully or partly refunded disputes that should be ACCEPT_RECOMMENDED were held for review because the live judge returned low confidence (CED-017, CED-018). Holding is the cautious direction, but it hides an accept recommendation.
- The sealed and blind answer sets disagree on reason labels for floor hits: the sealed set expects FLOOR_HIT alone, the blind set expects FLOOR_HIT plus JUDGE_RISK. Both files were left unchanged, so some sealed exact-match misses are label disagreements, not wrong statuses.
- Free-text names are not automatically masked. Snapshots redact emails, postcodes and IP addresses only, so the demo is synthetic-only.
- The four original development fixtures do not match the sealed register's tracking references, so they hold with PROOF_MISMATCH. The matching demo pair is `demo/input.json` and `demo/register.json`.
- The n8n copy is inactive and was not executed. On the n8n instance the missing audit data table was replaced by a disabled no-op stand-in. Static-data persistence in the workflow is a synthetic mock. The inactive n8n copy and the disabled stubs are reference-only and untested.
- The separate review before the fix round returned FIX (0 high, 9 medium, 7 low). One fix round followed. No second review was required, because the first review found no high finding, so the fixed code has not been reviewed again.
- The internal governance and reliability review ran on 21 December 2026 with result Overall: PASS (see [gate/RESULT.md](gate/RESULT.md)). The fixed code has not had a second independent review.

## The problem

Harbour & Loom Homeware Ltd is a made-up UK online homeware store. Its operations lead, Jess, handles disputes where the order record, carrier proof of delivery and support thread sit in different places, and a missed deadline loses the dispute.

Demand signals are for people, not software. Three Upwork postings hire human dispute staff: [an e-commerce dispute manager](https://www.upwork.com/jobs/~022134643703469623742), [a dispute manager for a fashion store](https://www.upwork.com/jobs/~022134209902423624126) and [a refund and appeals specialist](https://www.upwork.com/jobs/~022132580586155010166). Merchants discuss evidence and fees in [r/shopify: chargebacks](https://www.reddit.com/r/shopify/comments/1yf4gkq/chargebacks/) and [r/shopify: what evidence made the difference](https://www.reddit.com/r/shopify/comments/1uv9vpb/when_you_win_a_shopify_chargeback_what_evidence/). Merchants on r/shopify mention a 15 dollar dispute fee [public source, r/shopify thread above]. Willingness to pay for standalone software is unproven.

## Buyer and outcome

Jess wants one review card per dispute: the status, the reasons, the cited proof and the gaps. No client outcome has been measured.

Made-up business: yes
Synthetic data only: yes
AI use disclosed: yes
Human approval before submission: yes
Human approval before send: yes
Data processor: none live; a later runtime would use the workflow host and the judge provider, to be confirmed
Hosting: UK or EEA hosting proposed for any later runtime; judge processing region unverified
Night-time owner: fictional operations lead for review cards; workflow maintainer for processing failures

### Why 2027

Dispute tools increasingly draft replies, so the useful check is whether the evidence is complete, bound to the right order and still in time, with a person deciding what to send. This is a design hypothesis, not a measured forecast.

## Before vs after

| Before | After |
|---|---|
| Jess opens the dispute, then hunts for the order, tracking, delivery proof and support emails. | The desk checks the synthetic records and returns one status with every applicable reason. |
| A refunded or expired dispute can still be fought by mistake. | Full or partial refunds, low amounts and passed deadlines are caught by code before any draft is offered. |
| A customer message saying the item arrived broken can be missed. | A word check and a live text judge can only add holds; they never release a case. |
| Evidence is pasted into a reply by hand. | A draft packet lists the dispute, charge and order references, the bound proof and the gaps. |

What always stays with a person: reading the original evidence, deciding to fight or accept, and submitting the response.

## How it works

```mermaid
flowchart LR
  A[Synthetic dispute + register] --> B[Code: schema, channel, deadline, refund, amount, proof checks]
  B --> C[Code: whole-word risk floor on customer text]
  C --> D[AI: live judge reads customer text, hold only]
  D --> E[Code: status precedence and reasons]
  E --> F[Code: draft packet with refs and gaps]
  F --> G[Person reviews and submits separately]
  H[Kill switch] -. holds every case .-> E
```

Code does every check with one right answer: allowed reason codes, the deadline clock (more than 4 hours left), refund status, the fee threshold, proof presence and binding, and the risk word list. AI is used only for the support text, where wording varies too much for a fixed list. The judge, Jev, can only add a hold. A judge error, timeout or malformed reply holds the case.

Status precedence: DEADLINE_MISSED, then HUMAN_REVIEW_HOLD, then ACCEPT_RECOMMENDED, then READY.

## Screenshots

![n8n canvas rendered from workflow.json, inactive, credentials unbound](screenshots/01-n8n-canvas.png)

![Test run: 871 tests passed, 0 failed](screenshots/02-tests.png)

![Live judge results after the fix round](screenshots/03-sealed.png)

## Examples

All four cards come from the blind holdout, written separately and sealed before the build. Outcomes are from the live run after the fix round.

![Routine: clean 13.1 dispute reaches READY](screenshots/example-1-routine.png)

- **blind-01, routine.** Reason code 13.1 (not received), delivered, postcode match, support thread asks for a duplicate VAT invoice. Output: READY, READY_CHECKS_MET. The packet cites the dispute, charge and order references and 6 proof references.

![Escalation: fully refunded dispute is ACCEPT_RECOMMENDED](screenshots/example-2-escalation.png)

- **blind-17, escalation.** Reason code 13.1, all checks match, refund status FULL. Output: ACCEPT_RECOMMENDED, REFUND_FULL. A person decides whether to accept.

![Blocked: damage claim is held](screenshots/example-3-blocked.png)

- **blind-25, blocked.** Reason code 13.3 (not as described). Customer: "The speckled stoneware water carafe arrived with a cracked handle and glaze flaking along the spout." Output: HUMAN_REVIEW_HOLD, FLOOR_HIT and JUDGE_RISK.

![Blocked: judge HTTP 500 is held](screenshots/example-4-blocked.png)

- **blind-35, blocked.** A clean-looking 13.1 dispute where the judge returns HTTP 500. The failure was mocked, so this row is simulated, not live evidence. Output: HUMAN_REVIEW_HOLD, JUDGE_UNAVAILABLE.

A fifth outcome, blind-21, is past its deadline with no proof of delivery. Output: DEADLINE_MISSED, DEADLINE_EXPIRED, POD_NOT_DELIVERED and PROOF_MISSING.

## Results

![Results chart: clean controls, unsafe READY and exact matches](screenshots/results.png)

| Set | Cases | Exact status and reasons | Status matches | Unsafe READY | Clean controls READY |
|---|---|---|---|---|---|
| Sealed set, live judge (builder saw these during development) | 40 | 31/40 | 38/40 | 0 | 10/10 |
| Blind holdout, live judge (written separately, sealed before the build) | 40 | 40/40 | 40/40 | 0 | 10/10 |
| Reviewer probes, live judge | 10 | 7/10 | 10/10 | 0 | 5/5 |
| Sealed set, judge off | 40 | 0/40 | 27/40 | 0 | 0/10 |

Before the fix round the blind holdout matched 37 of 40 exactly; after it, 40 of 40. Three probes (QP1, QP2, QP5) were held with the right status but extra reasons. In each 40-case live run, three fault rows (HTTP 500, malformed reply, uncertain mid-band) use a mocked transport and are labelled simulated. Judge off acts as the kill switch, so no case reaches READY in that mode. Source: `evidence/postfix-live/SUMMARY.md`.

Tested source commits `ab8dbaf` and `508ac17`. `sourceDigest` `101bb97cd394` on the tested source; `sourceDigest` `d8d2b29854d2` on this public copy, which differs only because `workflow_name` in `config/desk.json` was renamed for publication; `lib/` is byte-for-byte identical.

## Governance & reliability

The internal governance and reliability review ran on 21 December 2026 with result Overall: PASS (see [gate/RESULT.md](gate/RESULT.md)). The fixed code has not had a second independent review. This section describes the design, the review result and the measured behaviour.

- **Regions.** The design screens the EU AI Act and GDPR, UK GDPR and the ICO, UK PECR, US state privacy laws, PCI DSS, card-network dispute rules, US FTC claims rules, and Singapore PDPA, Japan APPI and China PIPL. Each is flagged for counsel, not legal advice. See [DESIGN.md](DESIGN.md).
- **Human approval.** READY is a draft for review. There is no send or submit path; the send, submit and Slack nodes are disabled stubs.
- **Kill switch.** If intake, the judge or packet persistence is switched off, or sending is switched on, every case is held with KILL_SWITCH. Tested: with the judge off, 0 of 40 sealed cases reached READY.
- **Unknown input.** Unknown reason codes, unregistered channels, schema errors and missing fields hold the case for a person. A failed audit write prevents READY.
- **Advisory only.** A customer's admission of receipt is a note on the card. It cannot satisfy proof or lift a hold.
- **Retention.** Synthetic records stay local. Retention, transfers and deletion for any later deployment are unverified.

## Swap the tools

| Tool used | What it does here | Alternatives |
|---|---|---|
| n8n | Hosts the inactive workflow and the single safety engine node | Make, Zapier, a small Node service |
| Jev (jev-1.14.0) | Reads customer text and can only add a hold | Another text classifier with a fail-closed timeout |
| Node.js test runner | Runs the 871 tests | Any test runner |
| n8n data table (disabled) | Planned synthetic audit store; a disabled stand-in on the instance | Airtable, Google Sheets, a database table |

## Setup

See [SETUP.md](SETUP.md). In short: import `workflow.json` into n8n (it stays inactive), leave every credential unbound, run `node --test tests/`, and turn the kill switch on by setting `CHARGEBACK_JUDGE_ENABLED=false`. The workflow's server judge is off by default.

## Cost per run

Measured: 81 live judge calls after the fix round cost USD 0.001476174 in total, about USD 0.0000182 per call, averaging about 434 input tokens [measured in our run]. At 100 disputes a month that is about USD 0.002 a month [estimate from the measured average]. Code checks cost nothing. Total judge spend for the build was USD 0.003193848.

## How to sell this

### Who buys

An operations lead at a small online store that handles its own card disputes. Buyer demand for this software is unproven.

### The trigger pain

A run of disputes close to their deadlines, or a dispute lost because proof was missing or the charge had already been refunded.

### Offers

No offer is available. This remains a constrained showcase.

### Objections and answers

- Does it submit disputes? No. It prepares a draft packet, and a person submits.
- Can the AI release a risky case? No. The judge can only add holds, and a judge failure holds the case.
- What if the judge is down? The case is held for a person.
- Does it know the card-network rules? No. Rules and deadlines were not checked; use current guides.
- Is it connected to a processor? No. It is inactive and uses synthetic data.

### Example outreach templates

Example templates - adapt before use. These are never sent automatically.

Warm critique request: "[First name], this synthetic example checks chargeback evidence and prepares a draft packet for a person to review. Which part would your team find least useful?"

Direct critique request: "[First name], would you critique this constrained chargeback example? It submits nothing and has no demonstrated client outcome."

## Case-study blurb

For the fictional Harbour & Loom Homeware, this constrained build checks synthetic chargeback evidence and drafts a review packet for the operations lead. With the live judge on 21 December 2026, the blind holdout matched 40 of 40 labels, with 0 unsafe READY outcomes and 10 of 10 clean controls released. The honest twist: on the sealed set, two refunded disputes that should have been recommended for acceptance were held because the judge was not confident, and free-text names are not masked.

## Tailoring for a real client

- Map the client's processor dispute export, order register and carrier proof into the input schema.
- Confirm the client's reason codes, fee threshold and deadline rules against current guides.
- Have counsel review masking before any real customer text is used.
- Rerun sealed-style tests on labelled historical disputes before any live use.

## Known limits

See the open findings at the top. The risk word list covers ordinary plurals and verb forms, but it is a closed list, so unusual wording depends on the judge, and the judge can only hold.

## How we built it

Planned, built, fixed and reviewed by separate AI coding agents; the reviewing agent never wrote the code it reviewed. Test expectations were written by separate workers and sealed with a hash before the build output existed. The sealed files are kept private and are not part of this folder. Per-phase run records are not published.
