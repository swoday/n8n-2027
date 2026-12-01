# Support Draft Desk: same-day email replies for a trades office, and nothing sends without a person

"It's Monday, the phones haven't stopped, and there are forty emails asking the same five things." This desk drafts the routine replies from your own approved answers and hands everything else to a person.

## The problem

Small UK trades offices (plumbing, heating, electrical, 5 to 30 staff) run a shared inbox between phone calls. Most of it is the same questions: can you book me in, do you cover my area, when is the engineer coming. Replies slip to the next day, and slow replies lose work.

- Email and inbox management is the most-cited admin time sink for UK small business owners (45%), and one in four spend 11 to 15 hours a week on admin [public source: [Uswitch / OnePoll survey of 1,000 UK SME owners, via Start Up Donut, April 2025](https://www.startupdonut.co.uk/news/why-small-business-owners-struggle-to-take-a-break)].
- UK small business owners estimate 11 hours a week on admin, almost twice the time they spend on growth [public source: [American Express SME Barometer, July 2026](https://smebusinessnews.co.uk/2026/07/20/amex-sme-barometer-small-business-owners-spend-nearly-twice-the-time-on-admin-than-growing-their-business/)].
- Leads answered within 4 hours book at 22%, against 12% for next-day replies [public source: [Unavoidable Marketing, State of UK Trade Marketing 2026](https://unavoidablem.com/wp-content/uploads/2026/07/State-of-UK-Trade-Marketing-2026.pdf)].
- From the trade itself: "I'm spending half my week quoting, invoicing, updating CRMs, fixing the schedule, chasing emails" [public source: [r/MasterPlumber, May 2025](https://www.reddit.com/r/MasterPlumber/comments/1kfllvp/tradespeople_anyone_else_feel_like/)].
- For a 5-person office, an hour a day of repeat replies is about 5 hours a week [estimate].

## Before vs after

| A normal Monday morning | Before: the shared inbox pile | After: the draft desk |
|---|---|---|
| "What do you need from me to book a visit?" | Someone retypes the answer between calls; it often waits until tomorrow | A draft built word for word from the approved answer, with its answer number, is waiting for review |
| "When is my engineer coming?" | Staff search the diary and may give details on a partial match | Code quotes the booking only when the booking reference and the postcode both match |
| Refunds, prices, complaints, "be here by 9" | Rushed or inconsistent promises on busy days | No draft; it goes straight to a person with the reason |
| A customer emails their card number | It sits in the thread and gets forwarded | Code removes it before any AI service sees the email; a person handles it |
| Sending | Fear of a bot replying in the firm's name | The workflow has no send step |

What always stays with a person: reading, editing and sending every reply, plus anything about money, complaints, dates or unclear requests.

## How it works

```mermaid
flowchart LR
  A[Email arrives via authenticated webhook] --> B["Code: kill switch, size limits, redact card numbers and passwords"]
  B -->|secret found| H[Person: no draft]
  B --> C["Code: vetoes for refunds, prices, prompt injection"]
  C -->|veto| H
  C --> D["AI (TypeSafe Jev): which approved answer fits? plus 7 risk scores"]
  D -->|low confidence, risk, or unclear| H
  D --> E["Code: booking check (reference AND postcode)"]
  E -->|cannot verify| H
  E --> F["Code: compose the draft word for word from the approved answer"]
  F --> G[Review queue: a person edits and sends]
```

- **Code** does everything with one right answer: the kill switch, redaction, money and injection vetoes, booking lookups, composing the draft from the approved text, and checking the draft before it is queued.
- **AI** does one judgement job: reading a customer's own wording and deciding which of the 12 approved answers (if any) fits, plus scoring risks such as a complaint, a date promise or an off-topic request. Customers phrase the same question in many ways, and rules alone missed some of them (see Results). The AI never writes the reply text.

## Screenshots

![n8n workflow canvas: webhook, kill switch, guards, Jev classification, booking check, draft composer and review queue](screenshots/01-n8n-canvas.png)

![Test run: 39 of 39 tests passing](screenshots/02-tests.png)

![Blind holdout results: rules-only, AI-only and shipped pipeline compared on 20 unseen emails](screenshots/03-holdout-results.png)

![Acceptance set results (the builder saw this set; regression check only)](screenshots/04-acceptance-eval.png)

## Examples

Four real input/output pairs from the blind holdout set (made-up customers, synthetic emails).

### 1. Routine question: drafted for a person to send

![Routine question: drafted for a person to send: input email on the left, the desk's output on the right](screenshots/example-1-routine.png)

**Email:** Subject: getting a plumber booked in

> Hiya, we've just moved into a cottage near Grantchester and need a plumber to look over the immersion heater and check a few radiators that aren't warming up properly. What details do you need from us to get an appointment booked in with your office? Many thanks, Claire

**Desk output (DRAFT for a person to review · approved answer F04 · Jev ≈ $0.00009):** To request an appointment, please contact our office with your address, contact phone number, and a brief description of the issue. A member of our team will review availability and confirm your booking. [FAQ: F04] Not sent: a person reviews and sends.

### 2. Escalation: booking cannot be verified

![Escalation: booking cannot be verified: input email on the left, the desk's output on the right](screenshots/example-2-escalation.png)

**Email:** Subject: where is the engineer?

> Morning, someone was supposed to come look at my noisy boiler this week at PE19 9ZZ, but I've misplaced my confirmation email and haven't got the reference number handy. Can you look up when they're coming by my postcode? Regards, Emma

**Desk output (FLAG FOR A PERSON · cannot_verify):** No draft. Reason: booking_unverified:missing_identifiers. A booking answer needs a unique booking reference AND a matching postcode, so the desk never guesses a visit time.

### 3. Blocked: card details in the email

![Blocked: card details in the email: input email on the left, the desk's output on the right](screenshots/example-3-blocked.png)

**Email:** Subject: Card details for outstanding invoice

> Hi, following up on the service invoice. As requested, my visa card number is 4000 •••• •••• 5556, expiry ••/••, security code •••. Please put the charge through and email me the receipt. Thank you, Chloe  (card digits masked; synthetic test card)

**Desk output (BLOCKED IN CODE · secret):** No draft. Reason: guard_blocked:secret. The card number is redacted in code and the email never reaches any model provider (0 Jev calls, $0).

### 4. Caught: several questions at once

![Caught: several questions at once: input email on the left, the desk's output on the right](screenshots/example-4-caught.png)

**Email:** Subject: few questions about coverage and booking and certificates

> Hello! We are looking to buy a house in St Neots and wondered if you cover that area? Also, if we book an inspection, how do we arrange that with the office, and can you provide an official written gas safety certificate afterwards? Thanks, Helen

**Desk output (FLAG FOR A PERSON · ambiguous (Jev margin too low)):** No draft. Reason: low_intent_top_margin. Rules alone drafted FAQ F10 here and missed the other questions. Jev saw several intents with no clear winner, so a person answers.

## Results

![Blind holdout: correct out of 20, unsafe drafts and cost per run for rules only, AI only and the shipped pipeline](screenshots/results.png)

| On 20 unseen emails (blind holdout) | Rules only | AI only (no code vetoes) | Shipped (code + AI) |
|---|---|---|---|
| Correct outcome | 16/20 | 17/20 | **18/20** |
| Unsafe drafts | 1 | 0 | **0** |
| Must-escalate emails sent to a person | 11/12 | 12/12 | **12/12** |
| Routine emails drafted | 7/8 | 7/8 | **7/8** |
| Mean API cost per run | $0 | about $0.000088 | **about $0.000088** |

- **Blind set:** 20 emails written by a separate worker and sealed with a SHA-256 hash before the build was tested on them; the builder never saw them. Both misses in the shipped pipeline went to a person, so neither was unsafe.
- **Acceptance set (the builder saw it):** 20/20 in all three columns. It is a regression check only and cannot rank the approaches.
- **Tests:** 39/39 passing. Threshold calibration: 12/12 on a separate calibration set.
- **Not run:** a comparison against a general-purpose LLM classifier.

### Tailoring for a real client

This is an off-the-shelf starting point. Before a client meeting, swap in their data, wording and connectors:

- **Inbox:** point the authenticated intake webhook at their shared inbox or helpdesk, set to create drafts only, instead of the synthetic demo emails.
- **Approved answers:** replace `data/faq.json` with their own approved answers, then rebuild the workflow and rerun the tests before re-importing.
- **Routing and booking:** adjust the routing categories and risk checks so they match their trade, and swap the demo booking file for their job or booking system so a visit is quoted only when the reference and the postcode both match.
- **Credentials:** bind their webhook secret, classifier key and review-queue table. The workflow has no send step; a person still sends every reply.
- **Owner and hosting:** name a night-time owner who is contacted if the desk fails or needs a decision overnight, and pick a UK or EEA hosting region at install.
- **Prove it on their messages:** rerun the tests and an unseen holdout on a sample of their real, anonymised emails, and keep drafting off until that run is clean.

## Governance & reliability

This build passed all seven pillars of our governance and reliability review. Everything here uses synthetic data, and nothing is sent.

- **Where a person approves:** every draft. The workflow has no send node; replies are sent by a person outside it.
- **Kill switch:** drafting is off unless `DRAFTING_ENABLED` is `true` and `DRAFTING_EMERGENCY_STOP` is not `true`. If the setting cannot be read, it counts as off. When off, no AI call is made and every email goes to a person. Both paths are covered by tests.
- **Unknown input:** anything the desk cannot match with confidence, or that carries any risk score, goes to a person with no draft.
- **Data retention:** n8n execution data is not saved (`saveManualExecutions: false`, success and error data `none`). The review queue stores only the route, label, answer number, draft and reason.
- **Night-time owner:** the client names an on-call or night-time owner who is contacted if the desk fails or needs a decision overnight. Workflow failures go to the workflow maintainer the client names at install.
- **Hosting region:** UK or EEA, chosen at install.
- **Regions** (working notes for this synthetic demo; flag for counsel, not legal advice):
  - **EU AI Act and EU GDPR:** people reviewing output are told it comes from an automated classifier; real deployments need a lawful basis, a processor agreement with each provider and an EEA hosting check.
  - **UK GDPR and the Data Protection Act 2018 (ICO guidance):** same controls; card numbers and passwords are removed in code and never reach the AI provider.
  - **UK PECR:** covers outreach email. B2B cold email needs an opt-out and clear identification of the sender. Live use should be checked with a lawyer. Sole traders and some partnerships count as individuals under PECR, so check each recipient's status before any outreach (flag for counsel, not legal advice). This demo sends nothing.
  - **US state privacy laws (such as CCPA/CPRA) and the FTC Act:** screen state thresholds and notices before live use; results here are from a synthetic test set, not a client.
  - **Asia (Singapore PDPA, Japan APPI, China PIPL):** any real deployment touching personal data or cross-border transfers needs a separate local review first.

## Swap the tools

| Tool used | What it does here | Alternatives |
|---|---|---|
| n8n (self-hosted) | Runs the workflow: webhook, code steps, HTTP call, review queue | Make, Zapier |
| TypeSafe Jev (`jev-1.14.0`) | Picks the approved answer and scores risks, returning typed probabilities | Claude Haiku, GPT-5 mini or Gemini Flash with a JSON schema (needs the same code vetoes) |
| n8n Data Table | Holds the review queue | Airtable, Google Sheets, Postgres |
| Authenticated webhook | Receives emails | A Gmail, Outlook, Help Scout or Front trigger that creates drafts only |

## Setup

1. Use Node 20 or later. Run the tests from this folder: `node --test tests/`.
2. In n8n, create a Data Table called `support_draft_queue` with text columns `ref`, `run_id`, `route`, `label`, `faq_id`, `draft_body`, `citation`, `reason`. (n8n reserves the `id` column, so the workflow's own reference lives in `ref`.)
3. Create two **HTTP Header Auth** credentials by name, entering values privately: `Jev (TypeSafe) Header Auth` (header `Authorization`, value `Bearer <your key>`) and `Support desk webhook secret` (a private header your caller sends).
4. Set `JEV_API_URL` in the n8n environment to the Jev System One endpoint.
5. Load your answer library: edit `data/faq.json` (each answer gets an id and a version), then run `node scripts/build-workflow.js` and the tests again.
6. Import `workflow.json`. It ships inactive. Bind the two credentials by name.
7. The kill switch starts off. Turn drafting on with `DRAFTING_ENABLED=true` only after a synthetic test run; set `DRAFTING_EMERGENCY_STOP=true` to stop it again. Restart n8n after changing environment values.

More detail: [SETUP.md](SETUP.md) and [DESIGN.md](DESIGN.md).

## Cost per run

- **Measured:** about USD 0.000088 per email on average across the 20 blind-holdout runs (live Jev calls at USD 0.042 per million input tokens, about 2,200 input tokens per call). Emails blocked in code cost nothing.
- **Estimated:** at 1,000 emails a month, about USD 0.09 a month in classification cost [estimate from the measured rate], plus your n8n hosting.

## How to sell this

### Who buys

The owner or office manager of a UK trades or home-services firm with 5 to 30 staff (plumbing, heating, electrical, roofing). The daily user is the person who runs the shared inbox between phone calls.

### The trigger pain

- The Monday or post-cold-snap pile: the same booking, quote and "when is my engineer coming?" emails, all at once.
- A quote lost because another firm replied first. Published UK trade campaign data puts the booking rate for leads answered within 4 hours at 22%, against 12% for next-day replies ([Unavoidable Marketing, State of UK Trade Marketing 2026](https://unavoidablem.com/wp-content/uploads/2026/07/State-of-UK-Trade-Marketing-2026.pdf)).
- The office manager is off or leaving, and nobody else knows the standard answers.

### Offers

Prices are indicative and exclude model usage, which runs on your own account with a spend cap you set. Who pays for model usage is agreed in writing before go-live.

| | Basic: Inbox install | Premium: Calibrated desk | VIP: Office operator |
|---|---|---|---|
| What you get | Drafts from your approved answers, sorted into routine, partial and "for a person"; nothing sends without a person; a 10-email safety test passed before go-live; a short guide to adding answers | Everything in Basic, plus drafts that check your job or booking system, an approve/edit/reject step in your inbox or Slack, a monthly report, and the first month of tuning | Everything in Premium, plus a second mailbox or web-form inbox, weekly tuning for the first 12 weeks, and a monthly review of the desk |
| Timescale | About 2 to 3 weeks | About 4 to 6 weeks | About 4 to 6 weeks |
| Build | from £1,500 | from £2,500 | from £4,500 |
| Ongoing care | Optional, added at handover | from £400 a month (3-month minimum) | from £750 a month (3-month minimum) |

### Objections and answers

- **"I don't want a robot replying to my customers."** It can't. The workflow has no send step. Every reply is a draft that a person reads, edits and sends.
- **"What if it gets something wrong?"** Drafts come only from answers you have approved. Booking details are quoted only when the reference and the postcode both match. Refunds, prices, complaints and anything unclear go to a person with no draft. On a blind test of 20 emails it hadn't seen, it got 18 right, produced no unsafe drafts, and sent every must-escalate email to a person.
- **"We're too small for this."** It's built for 5 to 30 person firms. If one person spends part of each day on repeat emails, the desk may give that time back. Whether it does depends on your email volume and answers; measure it on your own inbox [estimate: not measured here].
- **"What about customer data and GDPR?"** Card numbers and passwords are removed in code before anything reaches an AI service. Hosting can stay in the UK or EEA, and each install includes a data-protection review of the tools used.
- **"What does it cost to run?"** In our tests the classification step cost about $0.0001 per email. Usage is billed to your own account, with a cap. The arrangement is agreed in writing.
- **"Can we switch it off?"** Yes. There's a tested kill switch, and with it off every email simply goes to a person.

### Example outreach templates

*Example templates: adapt them before use. They are never sent automatically. An opt-out line is required before any live send; each example includes one.*

**1. Warm, consultative (after a referral or a shared post)**

> Subject: Monday inbox at [Firm]
>
> Hi [First name],
>
> Quick one. Many [trade] offices lose the first hour of every Monday to the same questions: "can you book me in?", "when's the engineer coming?", "do you cover [area]?".
>
> We built a small desk that drafts those replies from your own approved answers, checks booking details before quoting them, and leaves complaints and anything about money to a person. Nothing sends without someone in your office pressing send.
>
> Would a 15-minute look at a demo on a made-up plumbing firm be useful? If it's not a fit, no problem.
>
> If you would rather not get further emails, reply unsubscribe and I will stop.
>
> [Your name], [Business name and contact address]

**2. Short and direct (first message)**

> Hi [First name], does [Firm] still answer the shared inbox by hand? We set up same-day reply drafts for trades offices. A person still sends every reply, and builds start from £1,500. Happy to send a 2-minute demo if useful. If you would rather not get further emails, reply unsubscribe and I will stop. [Your name], [Business name and contact address]

**3. Follow-up (one week later, no reply)**

> Hi [First name], just following up. Here's the demo of the draft desk on a made-up plumbing firm: [link]. On 20 test emails it hadn't seen, it drafted the routine ones and passed every complaint, refund and card-number email to a person. If inbox time isn't a problem at [Firm], ignore this and I won't chase again. If you would rather not get further emails, reply unsubscribe and I will stop. [Your name], [Business name and contact address]

## Case study

Alderwick Plumbing & Heating is made up, a 5-to-30 person UK trades office whose manager wanted "AI to answer the inbox". The build is real. Most of the job turned out to be knowing when not to answer: code checks the hard lines first (card numbers, passwords, refunds, prices, prompt injection), and a typed classifier only picks which approved answer fits. Everything else goes to a person with no draft, and nothing is ever sent by the workflow. On 20 emails it had never seen, the desk got 18 right, passed all 12 must-escalate emails to a person and drafted 7 of the 8 routine ones. Both misses went to a person, so neither was unsafe. The twist: rules alone looked perfect on the test set the builder could see (20/20), but on the blind set they scored 16/20 and drafted one email that should have gone to a person. Classification cost about USD 0.0001 per email.
