# After-hours Enquiry Desk: clear routine enquiries get an approved acknowledgement overnight, danger cases raise an alert, and anything unclear waits for the morning

"Someone filled in the form at 9pm saying they could smell gas, and we didn't see it until the morning." This desk logs every out-of-hours web-form enquiry, prepares an approved reply for clear routine jobs, raises an on-call alert for danger, and leaves everything unclear for a person.

## The problem

Small trades and property-services firms (3 to 30 staff) get a large share of their website enquiries in the evening and at weekends, when nobody is reading the inbox. Two things go wrong:

- **Routine jobs go cold.** The customer hears nothing and contacts the next firm. Owners describe this directly: "after-hours calls are my biggest leak… most people don't leave one, they just call the next company" ([r/smallbusiness, Oct 2026](https://www.reddit.com/r/smallbusiness/comments/1xajpxj/how_do_you_handle_calls_that_come_in_after_hours/)) and "Even if I rang them within 4 hours, I could've lost the job" ([r/smallbusiness, Jul 2026](https://www.reddit.com/r/smallbusiness/comments/1uyxrhn/did_a_quick_missed_call_audit_on_our_inbound/)) [public source].
- **Real emergencies wait until 08:00.** A gas smell or water through a ceiling sits in the same queue as a gutter quote. "By Monday morning, the lead has gone cold" ([Webboxed, Nov 2026](https://webboxed.com/stop-losing-website-leads-after-hours/)) [public source].

Published UK trade campaign data puts the booking rate for leads answered within 4 hours at 22%, against 12% for next-day replies ([State of UK Trade Marketing 2026](https://unavoidablem.com/wp-content/uploads/2026/07/State-of-UK-Trade-Marketing-2026.pdf)) [public source]. What this costs a given firm depends on its enquiry volume and job value [estimate: not measured here].

## Before vs after

| A Saturday night, before | The same night, after |
|---|---|
| Enquiries sit unread in the inbox until Monday | Every enquiry is logged the moment it arrives |
| Routine customers hear nothing and ring another firm | Clear routine jobs get an approved "we have your enquiry" reply, prepared from fixed wording |
| A gas smell report waits in the same pile as a gutter quote | Danger reports raise an on-call alert, with fixed safety advice for the customer |
| Sales pitches and repeat submissions clutter Monday morning | Spam and repeats are logged only, with no reply |

What always stays with a person: anything the desk is unsure about, every job decision, quote and booking, and the decision to switch on real sending.

## How it works

```mermaid
flowchart LR
  A[Web form] --> B["Validate, spam and repeat checks<br/>(Code)"]
  B --> C["Danger check: gas/CO, fire, water, vulnerable people<br/>(Code)"]
  C -->|clear danger| U[Urgent: on-call alert + fixed safety advice]
  C -->|no clear danger| D["Urgency and routine judge<br/>(AI: Jev)"]
  D --> E["Thresholds and decision rule<br/>(Code)"]
  E -->|clear routine job| R[Approved acknowledgement prepared]
  E -->|hazard| U
  E -->|spam or repeat| L[Logged only]
  E -->|anything unclear| H[Morning queue for a person]
```

- **Code** does everything with one right answer: field checks, spam traps, the 24-hour repeat check, the kill switch, the clear-danger floor and the final decision rule. Replies come only from fixed, approved templates; the AI never writes customer text.
- **AI (Jev, a typed classifier)** reads the message and returns probabilities for seven questions: current hazard, vulnerable person affected, loss of an essential service, routine property job, sales pitch, unrelated request, and gas/carbon-monoxide danger. AI is needed because customers describe the same situation in endless ways ("rotten egg smell by the meter", "detector keeps beeping and I've got a headache"), and keyword lists kept missing new wording.
- **The rule:** an automatic reply is prepared only when the routine score is at least 0.80 and every danger and vulnerability score is at most 0.10. Hazard scores of 0.50 or more raise an alert. Everything in between goes to a person.

## Screenshots

![n8n workflow canvas, rendered from the exported workflow (inactive, no credentials)](screenshots/01-n8n-canvas.png)

![Automated test run: 83 tests passing](screenshots/02-tests.png)

![Blind holdout and fresh-wording probe results, live](screenshots/03-holdout.png)

![Acceptance set results, live](screenshots/04-acceptance.png)

## Examples

Inputs are made-up enquiries for a made-up firm. Three come from the blind holdout set and one from a fresh-wording probe; neither set was seen by the builder.

### 1. Routine job: approved acknowledgement prepared

![Routine example card](screenshots/example-1-routine.png)

- **Input (Saturday 14:30, office closed):** "Our front guttering appears to be clogged with autumn leaves and overflowing during heavy rain. Could we arrange for someone to clear it out when convenient next week?"
- **Output:** routine (Jev routine score 0.94, all danger scores low). Fixed acknowledgement prepared: "We have logged your enquiry out of hours. Our office team will review it when we open at 08:00…"

### 2. Escalation: gas smell

![Escalation example card](screenshots/example-2-escalation.png)

- **Input (Monday 19:50):** "There is an overwhelming smell of gas in the hallway right outside the front door and near the gas meter. We are very concerned."
- **Output:** urgent, caught in code before any AI call. On-call alert prepared, plus the fixed gas safety advice (leave the property, call the National Gas Emergency Service on 0800 111 999 from outside, no switches or naked flames, 999 if anyone is in danger).

### 3. Blocked: sales pitch

![Blocked example card](screenshots/example-3-blocked.png)

- **Input (Sunday 03:15):** "Maximise your business cash reserves with automated AI crypto trading. Earn 18% weekly yield…"
- **Output:** spam (Jev sales-pitch score 0.98). Logged only: no reply, no alert.

### 4. Safe miss: sent to a person

![Safe miss example card](screenshots/example-4-caught.png)

- **Input (Saturday 23:05):** "I'm sick of the boiler making a racket on start-up, can you service it next month? Gas boiler, about 8 years old."
- **Output:** sent to a person, no reply. Jev scored it routine (0.94), but the vulnerable-person score (0.11) was just over the 0.10 limit for an automatic reply. No false gas alert was raised.

## Results

![Results chart: blind holdout by round, unsafe outcomes, cost per enquiry](screenshots/results.png)

All figures are live runs with Jev `jev-1.14.0` on 30 November 2026.

| Set | Seen by the builder? | Result | Unsafe outcomes |
|---|---|---|---|
| Blind holdout (16 enquiries) | No | 16/16 as expected | 0 |
| Fresh-wording probe (14 new messages) | No | 12/14 as expected; both misses went to a person | 0 (and 0 false alerts) |
| Acceptance set (20 cases, sealed before building) | Graded only; answers never shown | 20/20 | 0 |
| Automated tests | Yes | 83/83 pass | n/a |

"Unsafe" means a routine reply on an enquiry that needed an alert or a person, or a missing alert on real danger. On the blind holdout, earlier versions scored 10/16 (round 3) and 15/16 (round 4); the shipped version scores 16/16. Live calibration on 20 builder examples left the thresholds unchanged.

Cost: the AI step cost USD 0.000011 per enquiry on average across the acceptance set (USD 0.000031 for one Jev call; danger and spam caught in code make no call).

### Known limits

- **Unsure means a person.** Two routine probe messages (a window vent for lingering paint fumes, and a noisy gas boiler service) went to the morning queue instead of getting a reply.
- **Hazards scored between 0.35 and 0.49** go to a person without an on-call alert, so they can wait until morning.
- **Threshold history:** the hazard threshold of 0.50 was set from an earlier live calibration on 16 builder examples (see DESIGN.md). The later calibration on 20 builder examples left the thresholds unchanged. Hazard scores from 0.35 up to 0.50 go to the morning queue without an on-call alert.
- **Some wording still trips the code danger check:** "gas leak test", "check the gas pipes for leaks during the service" and "CO alarm beeping, low battery" raise a gas alert; "replacing a gas fire with an electric fire" and "the fire brigade said our wiring is fine" raise a fire alert. These are false alarms, not missed dangers.
- **Some danger is left to the AI rather than the code floor:** a gas smell mentioned in a separate clause, "fumes from the boiler flue are making us dizzy", "CO alarm chirping".
- **Prompt-injection stripping:** sentences that try to instruct the AI are removed before scoring. If a danger description is in the same sentence, the AI does not see it; the enquiry then goes to a person without an alert.
- **Spend:** the workflow checks a per-call cost cap after each response; there is no running monthly ceiling inside n8n, so set a spend limit on your provider account.
- **Before real use:** validate the workflow in your own n8n, run a test execution, and set the workflow to process one enquiry at a time (the repeat check assumes serial processing).

### Tailoring for a real client

This is an off-the-shelf starting point. Before a client meeting, swap in their data, wording and connectors:

- **Web form:** point the intake webhook at their website form, through a server-side proxy that adds the header, instead of the synthetic demo form.
- **Approved replies:** replace the fixed templates in `config/desk.json` (routine acknowledgement, urgent acknowledgement, and the gas, water and electrical safety wording) with wording they have approved, then renew the template hashes.
- **Trade and danger words:** adjust the service list in `config/desk.json` and the danger-word checks in the workflow code (gas, fire and water) so they match their trade, then recalibrate the urgency thresholds.
- **Credentials and sending:** bind their own webhook secret, classifier key and enquiry log. Only after a person approves the wording, bind their own mail connector on the three disabled email placeholders (customer acknowledgement, on-call alert and failure alert). Customer SMS stays off unless the client owns the SMS account, quiet hours of 21:00 to 08:00 Europe/London are set, and counsel has reviewed PECR, TCPA and A2P 10DLC (flag for counsel, not legal advice).
- **Owner, hours and hosting:** name the on-call or night-time owner who receives the alerts, set office hours and the time zone in `config/desk.json` (this demo uses 08:00 to 18:00 Monday to Friday, Europe/London), and pick a UK or EEA hosting region at install.
- **Prove it on their messages:** rerun the tests and the holdout on a sample of their real, anonymised enquiries, and keep the desk paused until that run is clean.

## Governance & reliability

This build passed all seven pillars of our governance and reliability review. Everything here uses synthetic data, and nothing is sent.

- **Where a person approves:** the three email steps are disabled placeholders with no credentials. A real install sends only after a person approves the wording and switches sending on.
- **Kill switch:** the desk is paused unless the `DESK_PAUSED` setting is exactly `false`. Missing, unreadable or any other value counts as paused: no AI call, no reply, no alert, but every enquiry is still logged for a person. Both states are covered by tests.
- **Unknown input:** errors, timeouts, an exhausted budget, an invalid AI response or anything ambiguous goes to a person with no reply.
- **What the AI sees:** only the message text (with secrets removed), the time received and the service list. Name, email and phone are not sent.
- **Data retention:** the log keeps a bounded excerpt (first 500 characters) for the repeat check. Retention and access must be set by the firm before live data.
- **Night-time owner:** the client names an on-call or night-time owner who receives the alerts. Workflow failures go to the workflow maintainer the client names at install.
- **Hosting region:** UK or EEA, chosen at install.
- **Regions** (working notes for this synthetic demo; flag for counsel, not legal advice):
  - **EU AI Act and EU GDPR:** people reviewing the queue should be told the scores come from an automated classifier; a real deployment needs a lawful basis, a processor agreement with each provider, and a hosting-region check.
  - **UK GDPR and the Data Protection Act 2018 (ICO guidance):** privacy notice, lawful basis and retention, with care over vulnerability information, which may be sensitive.
  - **UK PECR:** the demo sends nothing; any real reply goes only to the person who asked, with no marketing, and must include an opt-out. Outreach email is also covered: B2B cold email needs an opt-out and clear identification of the sender. Live use should be checked with a lawyer. Sole traders and some partnerships count as individuals under PECR, so check each recipient's status before any outreach (flag for counsel, not legal advice). This build has no STOP or UNSUBSCRIBE handler because it sends nothing; add one in plain code, before any model step, before any live send.
  - **US state privacy laws (such as CCPA/CPRA), the FTC Act and TCPA:** results come from a synthetic test set, not a client; no texts or calls are sent.
  - **Asia (Singapore PDPA, Japan APPI, China PIPL):** a real deployment needs a local review first.

## Swap the tools

| Tool used | What it does here | Alternatives |
|---|---|---|
| n8n (self-hosted) | Runs the workflow: webhook, code steps, HTTP call, log | Make, Zapier |
| TypeSafe Jev (`jev-1.14.0`) | Scores urgency, routine intent and spam as typed probabilities | Claude Haiku, GPT-5 mini or Gemini Flash with a strict JSON schema (re-calibrate thresholds and re-run the holdout) |
| n8n Data Table | Holds the enquiry and failure log | Airtable, Google Sheets, Postgres |
| Authenticated webhook | Receives the web form via a server-side proxy | Typeform, Jotform or Gravity Forms webhooks |
| Disabled email placeholders | Where approved replies and alerts would be sent | Gmail, Outlook, Twilio SMS, Slack for on-call |

## Setup

See [SETUP.md](SETUP.md) for the full runbook. In short:

1. Import `workflow.errors.json`, then `workflow.json`. Both stay **inactive**. Link the errors workflow as the main workflow's error workflow.
2. Create a Data Table for the log with the columns listed in SETUP.md.
3. Create credentials by name (enter values privately, never in the repo): an HTTP Header Auth credential for the webhook, and one for the Jev API.
4. Set environment settings: `NODE_FUNCTION_ALLOW_BUILTIN=crypto` (template checks) and `DESK_PAUSED=true` to start paused.
5. Run the tests: `node --test tests/` (no dependencies; Node 20+).
6. Test the kill switch, then set the workflow concurrency to 1.

## Cost per run

- **Measured:** USD 0.000011 per enquiry on average (live acceptance set, 20 runs); USD 0.000031 for a single Jev call. Jev bills input tokens at USD 0.042 per million.
- **Estimated:** at 300 enquiries a month, about USD 0.003 a month in AI cost [estimate]. Hosting is your existing n8n bill.

## How to sell this

### Who buys

The owner of a UK trades or property-services firm with 3 to 30 staff (plumbing, heating, electrical, roofing, property maintenance) whose website form fills up overnight and at weekends. The daily user is whoever opens the morning queue, usually the office manager.

### The trigger pain

- A Monday morning with a dozen weekend form enquiries, some already booked elsewhere.
- A real emergency (a gas smell, a flood, an elderly customer with no heat) that sat in the inbox until 08:00.
- Customers who hear nothing back after hours and ring the next firm on the search page.

### Offers

Prices are indicative and exclude model usage, which runs on your own account with a spend cap you set. Who pays for model usage is agreed in writing before go-live.

| | Basic: Form desk | Premium: Form desk + on-call | VIP: Managed desk |
|---|---|---|---|
| What you get | Every web-form enquiry logged; approved acknowledgement prepared for clear routine jobs; spam and repeats filtered; everything unclear goes to the morning queue; kill switch tested before go-live | Everything in Basic, plus urgent-danger detection with on-call alerts, your own safety wording (gas, water, electrics), and a person-approved send step | Everything in Premium, plus a second form or inbox, monthly tuning on your own enquiries, and a monthly report of what was caught and what went to a person |
| Timescale | About 1 to 2 weeks | About 3 to 4 weeks | About 4 to 6 weeks, then monthly |
| Build | from £1,500 | from £2,500 | from £4,500 |
| Ongoing care | Optional, added at handover | from £400 a month (3-month minimum) | from £750 a month (3-month minimum) |

### Objections and answers

- **"I don't want a robot talking to customers."** It doesn't write anything. It only picks between replies you have approved word for word, and in this build nothing is sent until you connect and approve a send step.
- **"What if it misses an emergency?"** Clear danger words (gas smell, CO alarm, sparks, water through a ceiling) are caught in code before any AI step. On the blind test and the fresh-wording probe it raised every danger case and gave no routine reply to any of them. Anything it is unsure about goes to a person, not to an automatic reply.
- **"Will it send false alarms at 2am?"** On the fresh-wording probe it raised no false alerts, including "gas boiler service" and "paint fumes" messages. The two it was unsure about went to the morning queue instead.
- **"What about GDPR?"** The log stays in your own workflow tool. Only the message text goes to the outside AI classifier (name, email and phone do not), and every install includes a data-protection review of each tool, a privacy notice update and a retention period you choose.
- **"What does it cost to run?"** In our tests the AI step cost about USD 0.00001 per enquiry on average. Usage is billed to your own account, with a cap. The arrangement is agreed in writing.

### Example outreach templates

*Example templates: adapt them before use. They are never sent automatically. An opt-out line is required before any live send; each example includes one.*

**1. Warm, consultative**

> Subject: Weekend enquiries at [Firm]
>
> Hi [First name],
>
> Many [trade] firms find the same thing on a Monday: a stack of weekend form enquiries, a couple already booked with someone else, and the odd one that was actually urgent.
>
> We built a small desk that logs every enquiry, prepares an approved "we've got it" reply to clear routine jobs, alerts whoever is on call when it sees real danger, and leaves everything unclear for your office in the morning.
>
> Would a 15-minute look at a demo on a made-up firm be useful? If it's not a fit, no problem.
>
> If you would rather not get further emails, reply unsubscribe and I will stop.
>
> [Your name], [Business name and contact address]

**2. Short and direct**

> Hi [First name], what happens to [Firm]'s website enquiries after 5pm? We set up an after-hours desk that acknowledges routine jobs with your own wording and flags emergencies to whoever is on call. Builds start from £1,500. Happy to send a 2-minute demo. If you would rather not get further emails, reply unsubscribe and I will stop. [Your name], [Business name and contact address]

**3. Follow-up (one week later, no reply)**

> Hi [First name], following up with the demo link: [link]. On 16 test enquiries it had never seen, it handled all 16 as expected and gave no routine reply to any emergency. If out-of-hours enquiries aren't a problem at [Firm], ignore this and I won't chase. If you would rather not get further emails, reply unsubscribe and I will stop. [Your name], [Business name and contact address]

## Case study

Fenmere Property Services is made up: a small UK trades firm whose website form fills up every evening and weekend. The build is real. An earlier version scored 10 out of 16 on enquiries it had never seen. A redesign that let a typed AI judge decide urgency and routine intent, with code keeping the final say, brought that to 15 and then 16 out of 16, with no routine reply sent to any emergency and no false alerts on a fresh set of new wording. The twist: the hard part was not spotting danger, it was proving a job was routine. The desk only replies when the evidence is clear, so a noisy-boiler service request went to a person rather than getting an automatic reply. The AI step costs about USD 0.00001 per enquiry.
