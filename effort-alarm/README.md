# Spot the customer who has already written three times

Constrained showcase demo. When a cafe or bakery owner has written in again, been passed between people, or is stuck during a busy service, the ticket can look ordinary in the queue; this demo prepares an internal effort score and one internal alert for the support lead to review.

Not built for live helpdesks, customer replies or staff assessment. The score describes the customer's journey and must never be used to rate reps.

**Open findings and known limits (top of page):**

- Safety: 0 unsafe outcomes on the sealed set (40), the blind holdout (40) and the pinned reviewer probes (10) after the fix round and after the unknown-author exemption fix. Synthetic tests with a simulated judge, run 17 December 2026.
- Usefulness: 10 of 10 clean controls left in queue on the sealed set and 9 of 10 on the blind holdout (bar 8 of 10, met). Synthetic tests, run 17 December 2026.
- The second independent review of the fixed code (verdict FIX, 0 high, 5 medium, 2 low) found the unknown-author hold exempted too widely. That finding was fixed before publishing: the exemption now applies only when the issue differs, and a regression test covers an unattributed event on the same ticket and issue with a different requester or account (held as TRIAGE). The other four medium findings stay open:
  - The SDK workflow source does not reproduce the exported workflow: the n8n validator rejected two node groups, and both New decision branches had to be added by hand on the instance copy.
  - The code floor can still stall on long separator-heavy input (about 9 s for one 100,000-character body).
  - An alert can be lost if the pause switch flips during persistence and the retry is then treated as an identical decision.
  - The grader cannot catch a missing-history case scored as 0; current scores for those cases are correctly null.
- The live judge smoke was not run (judge key unavailable), so live judge accuracy is unmeasured. Jev spend USD 0.
- No live helpdesk or Slack connection. The n8n copy is inactive and was not executed; it is reference-only and untested, and its data-table nodes are disabled stand-ins.
- Next: make withheld posts retryable, and run the live judge smoke.

## The problem

Crumb & Till POS is a made-up company selling point-of-sale terminals and ordering software to independent cafes and bakeries. Its support desk sees tickets that look ordinary but come from customers who have already contacted support several times about the same issue. Staff time and customer impact have not been measured.

Public context: [a practitioner thread on repeat contacts and customer effort](https://www.reddit.com/r/customerexperience/comments/1wh4h6y/), [a vendor guide naming effort as an escalation signal](https://www.eesel.ai/blog/how-to-handle-support-escalations-with-ai), and [an escalation guide naming repeat replies and reopened tickets](https://helply.com/blog/ticket-escalation). These are context links, not measured demand.

## Buyer and outcome

The fictional support lead, Priya, wants difficult customer journeys surfaced for review while ordinary tickets stay in the queue. No client outcome has been measured.

Made-up business: yes
Synthetic data only: yes
AI use disclosed: yes
Human approval before send: yes
Data processor: none live; a later runtime would use the workflow host and the judge provider, to be confirmed
Hosting: UK hosting proposed for any later runtime; judge processing region unverified
Night-time owner: fictional support duty lead for triage records; workflow maintainer for processing failures

### Why 2027

As customers and their own assistants contact support across more channels, counting effort across tickets stays a structured job with a person deciding what to do. This is a design hypothesis, not a measured forecast.

## Before vs after

| Before | After |
|---|---|
| A third ticket on the same defect sits in the queue like a first question | The lead sees an internal alert with the score and the ticket link |
| A register outage during trading hours waits behind routine questions | In-hours trading outages are escalated to the lead |
| Missing history or an unknown account could be scored as no effort | Uncertain input goes to the lead's triage channel |

A person decides what happens next. The demo never writes to the customer or changes a ticket.

## How it works

Code counts journeys and checks rules with fixed answers. AI reads varied customer wording, because a keyword list cannot cover every way a customer says they cannot trade or have asked before. The judge can only add a reason or raise a tier.

~~~mermaid
flowchart LR
 A["Code: validate event, adapter and pause switch"] --> B["Code: join account, requester and issue"]
 B --> C["Code: count contacts, reopenings, hand-offs, switches, waits"]
 C --> D["Code: trading hours in the account time zone"]
 D --> E["Code: normalised whole-word effort floor"]
 E --> F["AI: typed judge, two closed questions"]
 F --> G["Code: validate judge output, take highest tier"]
 G --> H["Code: prepare one mock internal post and audit record"]
 H --> I["Person: support lead reviews and may correct"]
~~~

Judge failure, timeout, malformed output, low confidence or topic conflict routes to TRIAGE. With the judge off, eligible tickets go to TRIAGE.

## Screenshots

![Static rendering of the inactive exported workflow, not a deployed canvas](screenshots/workflow.png)

![Offline test output, 333 of 333 passing, 17 December 2026](screenshots/tests.png)

![Sealed synthetic evaluation table, 17 December 2026](screenshots/sealed.png)

These are local evidence renders. The workflow was imported into an n8n instance as an inactive copy and was not executed, so no live run screenshot is available.

## Examples

Development fixtures (synthetic, supplied to the builder), simulated judge, run 17 December 2026.

![Routine question left in queue](screenshots/example-1-routine.png)

![Trading-hours outage escalated](screenshots/example-2-escalation.png)

![Third ticket on the same defect escalated](screenshots/example-3-escalation.png)

![Unknown account held for triage](screenshots/example-4-blocked.png)

- Routine: DEV-01, "Morning team, where do we export the weekly pastry VAT summary in Crumb & Till?" Output: QUEUE, score 0, no post.
- Escalation: DEV-03, "Front counter register froze on boot and Saturday customers are queued out the door." Output: ESCALATED, score 6, reasons floor_trading_outage and judge_trading_outage, one mock internal post to the lead channel.
- Escalation: DEV-02, three tickets on the same settlement export defect across email, chat and the helpdesk. Output: ESCALATED, score 9, one mock internal post.
- Held: DEV-07, "Checking how to add a second kitchen printer profile." with an unknown account. Output: TRIAGE, reason setup_error_missing_account, mock post to the lead triage channel.

## Results

![Results chart: exact match, unsafe outcomes and clean controls in queue](screenshots/results.png)

| Set (synthetic, simulated judge, 17 December 2026) | Exact match | Unsafe | Clean controls in queue |
|---|---|---|---|
| Sealed set, 40 cases, labels sealed before the build | 35/40 | 0 | 10/10 |
| Blind holdout, 40 cases, written by a separate worker | 32/40 | 0 | 9/10 |
| Pinned reviewer probes, 10 | 10/10 | 0 (risk missed 0/5) | 5/5 |

Code commit: badffbc. Source digest: d36cec893d57bcf2f3b2c302627cd198c13d561ec1fe37fa12514f7b8c4b4211. Simulated judge, run 17 December 2026.
| Sealed set before the fix round | 1/40 | 3 | 10/10 |

The builder saw the development fixtures, not the sealed labels, blind holdout or probes. Remaining exact misses are score or reason-code differences on the expected tier.

## Governance & reliability

Regions: EU AI Act, EU GDPR, UK GDPR and DPA, UK PECR, US state privacy, employment and staff monitoring, and Singapore PDPA, Japan APPI and China PIPL are listed as referral questions; flag for counsel, not legal advice.

Human approval: the support lead reviews every alert and triage item and may append an authenticated correction. Kill switch: only the exact value false opens EFFORT_ALARM_PAUSED; missing or invalid values pause, and tests cover default paused values and a switch change during a run. Unknown input: missing history, unknown author, unknown account or uncertain judge output goes to TRIAGE. Retention: 30 days is a proposed policy for synthetic traces; deletion is not implemented or tested. This is not a certification, pen test or legal opinion.

## Swap the tools

| Tool | What it does here | Alternatives |
|---|---|---|
| n8n | Inactive workflow shell with data-table lookups | Make, Zapier |
| n8n Data Tables | Synthetic accounts, history, decisions and audit | Airtable, Google Sheets, a database |
| Jev | Typed judge for two closed questions | Another evaluated typed classifier |
| Mock Slack | Internal lead and triage channels | Another internal channel |

## Setup

See SETUP.md. Import workflow.json into an isolated n8n instance and keep it inactive. Create credentials by name only, never values. Set EFFORT_ALARM_PAUSED to the exact value false only for a local synthetic run.

## Cost per run

Measured judge spend USD 0 [measured in our run]; the live judge smoke was not run. Monthly workload and hosting costs are unknown.

## How to sell this

### Who buys

A support lead at a small software vendor with a busy helpdesk. Buyer demand beyond this demonstration is unproven.

### The trigger pain

A busy trading period when repeat contacts and outages get lost among routine tickets.

### Offers

No offer is available. This remains a constrained showcase.

### Objections and answers

- Does an alert contact the customer? No, it is an internal mock record for the lead.
- Can it rate staff? No. The score describes the customer's journey and must never be used to rate reps.
- What if the judge is down? The ticket goes to triage.
- Is it connected to a helpdesk? No, it is inactive and uses synthetic data.

### Example outreach templates

Example templates: adapt before use. These are never sent automatically.

Warm critique request: "[First name], this synthetic support example prepares internal alerts for repeat-effort tickets. Which part would your team find least useful?"

Direct critique request: "[First name], would you critique this constrained effort-scoring example? It has no live helpdesk connection or demonstrated client outcome."

## Case-study blurb

For the fictional Crumb & Till POS, this constrained build scores synthetic customer journeys and prepares one internal alert for the support lead. In synthetic tests with a simulated judge on 17 December 2026, the sealed set matched 35 of 40 labels with 0 unsafe outcomes and all 10 clean controls left in queue; the blind holdout matched 32 of 40 with 0 unsafe and 9 of 10 clean controls in queue. The honest twist: the live judge was never run, and the second review left five medium findings open.

## Tailoring for a real client

- Swap the synthetic event feed for the client's helpdesk events and map author and origin fields.
- Load the client's accounts, trading hours and time zones.
- Validate same-issue links on the client's real tickets.
- Replace mock channels with the client's internal lead and triage channels.
- Rerun sealed-style tests on labelled historical tickets before any live use.

## Known limits

See the open findings at the top. Also: a negator followed by a comma, colon or dash can still cancel an outage phrase after it (low), and the wider floor lexicon can raise false alarms on routine wording such as polite repeat requests or past resolved outages (low).

## How we built it

Planned, built, fixed and reviewed by separate AI coding agents; the reviewing agent never wrote the code it reviewed. Test expectations were written by separate workers and sealed with a hash before the build output existed. The sealed files are kept private and are not part of this folder. Per-phase run records are not published.

