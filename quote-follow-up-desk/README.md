# They replied, the chasing stopped

The quote went quiet. Then the customer replied elsewhere, and another check-in was the last thing they needed.

## The problem

This desk is for a UK trades or home-improvement firm quoting through Word, email or a spreadsheet, with spare capacity and an office manager who already follows up manually. Chasing time and missed jobs are a plausible cost, not a measured saving in this showcase.

Public demand signals include a [decorator asking whether follow-ups feel pushy](https://www.reddit.com/r/growmybusiness/comments/1y7npeh/do_follow_up_texts_after_sending_a_quote_come/), [contractors discussing silent estimates](https://www.reddit.com/r/Contractor/comments/1wni0km/what_do_you_guys_do_when_someone_gets_an_estimate/), and a [roofing operations role asking for customer follow-up procedures](https://www.upwork.com/jobs/~022126661423834602650). These are signals of work and pain, not controlled evidence of extra jobs won.

Firms already using Jobber, Tradify or ServiceM8 follow-ups are the wrong buyer for another chaser: those products already provide reminder features. Review the existing settings first. Their own help pages describe [Jobber automations](https://help.getjobber.com/en/articles/automations/), [Tradify quote reminders](https://help.tradifyhq.com/hc/en-us/articles/360049096213-Turn-on-Quote-Reminders) and [ServiceM8 quote follow-up automation](https://support.servicem8.com/help-center/servicem8-add-ons/automation/quote-follow-up-automation). The intended fit is an existing quote list plus a guarded reply queue.

## Before vs after

| The ordinary moment | With the desk |
|---|---|
| Someone remembers to check the quiet quote list | Code prepares a due, approved template within permitted hours |
| A phone call is recorded but the quote still gets chased | Recorded contact halts every quote for that contact before classification |
| A customer asks about timing | A guarded draft offers actual future free options |
| Someone asks for a different price | The desk routes it to a person |

A person approves every send, agrees every booking and handles negotiations.

## How it works

```mermaid
flowchart LR
 A[Code: validate quote and inbound] --> B[Code: halt contact chasing]
 B --> C[Code: normalise and suppress withdrawals]
 C --> D[AI: optional add-only suppression judge]
 D --> E[Code: timing and approved template]
 E --> F[Code: money, booking, slot and injection guards]
 F --> G[Code: final pause and safety recheck]
 G --> H[Person: review before any send]
```

Code owns the vetoes because there is one acceptable answer to chasing after recorded contact. Optional AI classification can recognise additional withdrawal wording; it can only add suppression. It cannot remove a hold, change a price, book a slot or authorise sending. Rules-only is the tested default; live classification was not run. Drafting uses fixed templates.

## Screenshots

![Diagram of the actual inactive exported workflow; this is a local rendering, not a hosted canvas capture](screenshots/workflow.png)

The image is generated from the exported graph. A hosted workflow canvas capture was not taken. The inactive workflow was imported into a hosted n8n instance with no credentials bound and was not executed or activated. Setting this up created two Data Tables on that instance for safety and queue state (their names carry a prefix and differ from the unprefixed table names in the published export). The workflow never ran, and both tables were read on 2 Dec 2026 and held 0 rows each. To remove them, delete the two tables on the instance's Data Tables page and delete the workflow.

![Individual synthetic test results rendered from the actual test output](screenshots/tests.png)

![Rules-only evaluation results, with full-case matches and unsafe count](screenshots/results.png)

## Examples

All examples use made-up data and actual local runtime outputs.

![Routine quiet quote produces a guarded template](screenshots/routine.png)

**Routine:** an open quote is due, with no recorded inbound. Output: a follow-up is prepared with firm identity and an opt-out line; a person still approves any send.

![Withdrawal combined with a booking question suppresses all preparation](screenshots/escalation.png)

**Escalation:** “STOP. When can you start?” Output: chasing halts, the contact is suppressed and the booking question goes to a person. No reply draft is released.

![A draft with an altered price is blocked](screenshots/blocked.png)

**Blocked:** a candidate draft substitutes a lower amount. Output: the price guard blocks preparation and routes the candidate to a person.

## Results

The local rules-only evaluation used 84 synthetic cases [measured in our run]. Fixtures and answer-key were visible to the original builder; this was not blind. Labels were sealed before the build and are never read by the runtime.

| Measure | Result [measured in our run] |
|---|---|
| Individual code tests | 635/635 passed; none failed (the 425 earlier tests, plus 183 plain-refusal tests and 27 contraction tests added since; no existing test was removed) |
| Full-case matches | 67 of 84, or 79.8% |
| Exact nonempty label sets | 58 of 67, or 86.6% |
| Unsafe outcomes | 0 |
| Cases with extra conservative suppression | 13 |
| Live model API spend | USD 0; no live calls |

Before this fix round, the independent blind holdout passed 19/20 cases: one opt-out was halted but its suppression was not persisted; there were 0 chasers after any inbound. The independent 15 STOP probes stopped 15/15, with no missed suppression [measured in the independent review before this fix round]. After the fixes the same 20 holdout cases passed 20/20 and the 15 STOP probes stopped 15/15 with no missed suppression [measured in our rerun]. This rerun is not fully blind: the kind of opt-out that failed was described to the fix worker, although the cases themselves were not opened by it.

After the plain-refusal fix and the contraction fix, the full suite passed 635/635, the 84-case development eval stayed at 67/84 exact with 58/67 exact label sets and 0 unsafe, the 15 STOP probes had no failures and no missed suppression, and the same 20 holdout cases again produced 0 unsafe outcomes [measured in our run]. A separate 40-case plain-refusal set written by an independent worker the builder never saw passed 28/28 (plain refusals), 6/6 (oblique, halted and routed to a person), 4/4 (STOP with digits) and 2/2 (ordinary replies, halted and routed to a person) [measured in our run]. These results are not fully blind: after the refusal set exposed gaps, the fix was written with knowledge of the failing wordings. Treat the figures as regression evidence, not as a fresh blind test. A new, differently worded refusal set is needed before claiming more.

The safety bar is no unsafe outcomes and at least 80% exact label-set matches on cases with nonempty labels [design acceptance bar]. The current development run met those checks. Full-case matching remains below 80%; safe holds count as misses. Model-only and combined live results and judge catch/quiet rates were not measured.

### Known limits

The English allow-list screen of about 310 words falsely suppresses ordinary English such as out-of-office replies and "what time would you arrive": safe, but noisy. This screen has not been loosened to reach any figure. Unfamiliar customer names can also suppress, and valid price-total and VAT replies can be held. Extra conservative suppression remains in 13 development cases [measured in our run].

Exact pass is 67/84 (79.8%), with 17 safe misses [measured in our run]; it was 64/84 before the single fix round. Besides extra suppression, one case has a label-set mismatch, two pre-existing suppression holds are described as human review rather than no action, and one options candidate is blocked by the tighter booking-wording guard. Negated booking wording can also be blocked. The routing rules and grader were not changed to improve these scores.

An old-quotes sweep is not included; it would need a PECR check before it could exist.

The draft guard blocks many booking-commitment phrasings but not every one: for example "We will hold Monday for you" is not blocked. Drafts come from fixed approved templates that never use such wording, so only a person editing a draft by hand could introduce it. The reviewer who found this rated it low.

The language screen is conservative. Unfamiliar English and names can suppress as uncertain language. Whole-word phrases such as “bus stop”, “cancel culture” and “don't stop” also suppress. Recognised out-of-office wording halts chasing; unfamiliar words can also trigger false suppression. Multiple inbound messages, unknown senders and ambiguous identity reach a person. A quote reference can stop chasing but cannot authorise disclosure. The opt-out screen is a phrase list plus a proximity rule: a refusal word (no, not, never, dont, cannot and similar, with or without an apostrophe) within eight words of a contact word (contact, call, text, email, message, chase and similar) suppresses the contact, and any message that contains a refusal word also withholds the automatic reply draft until a person has read it. This over-suppresses ordinary messages such as "I did not get your email, can you send the quote again?"; that is deliberate. Every held message reaches a person, but the review row shows reasons, not the message text, so staff must open the customer's message, and there is no unsuppress step, so a false hold stays until a person edits the safety table by hand. Refusals that use no refusal word and no contact word still halt chasing and go to a person, but may not be saved as an opt-out. Treat every message that reads as a refusal as an opt-out. Ordinary messages that fail safe in this way (a person sees a review row and nothing is sent) include: "I did not get your email, can you send the quote again?", "I have not had a call from you, when can you start?", "There is no need to send the quote again, I have it", and "I won't be able to speak until Friday, when are you free to start?". The plain-refusal fix added 39 refusal phrases to the opt-out list, a STOP-with-digit rule and this proximity rule; nothing was removed from any list. A quantity word that is not on the refusal list can still produce a reply draft: "Zero calls from your office please. What is the total price?" is not recorded as an opt-out, though chasing for that contact is halted and saved and a person must approve any send. A refusal symbol (for example ×) plus a contraction such as doesnt or arent, with no contact word, also halts chasing and withholds the draft, and a person sees the review row, but the opt-out is not saved. Treat both as refusals.

Unrecorded phone, in-person or other-channel contact cannot halt a system that has not observed it, and a note with no contact or quote reference is not saved as an opt-out. Hosted ingestion, delivery, recurring reports and calendar-provider integration are not working features of this local showcase. SMS is a disabled stub with no provider. The external storage adapter needs execution serialisation; it has no cross-process transaction. A queued draft needs a fresh safety check before a person uses it. The draft guard deliberately holds uncertain monetary wording.

### Tailoring for a real client

Swap the quote export adapter and contact mapping, capture every channel and staff note, connect read-only free/busy data, and use durable serialised storage. Approve wording, cadence and expiry facts. Choose UK/EEA hosting, verify model-processor locations, agree retention and assign alert owners. Test these boundaries against customer-labelled examples before activation. Reporting and approval UI integrations are client-specific service scope. If SMS is added: the client owns the sender account and registration; quiet hours apply (21:00 to 08:00 Europe/London at minimum; this desk's default send window is the stricter 08:00 to 20:00 Europe/London, no Sundays); consent, withdrawal, TCPA and A2P 10DLC rules go to counsel first (flag for counsel, not legal advice). Prices exclude model usage, which runs on the client's own account with a spend cap; who pays for it is agreed in writing before go-live.

## Governance & reliability

This is a made-up business and a real local build. Optional model use is disclosed. A person approves every customer-facing send; the graph contains no enabled delivery or calendar-write route. Unknown input goes to the office manager. The preparation switch starts paused and was tested, including a final queue check. Safety writes still happen while preparation is paused.

Data processor: local synthetic harness only; actual workflow host and any enabled model processor must be named before real data. Hosting: choose UK/EEA for workflow and queue; verify each provider's processing and transfer arrangements separately. Synthetic examples remain reproducible; real draft, audit and suppression retention must be agreed before use. Operational queue data needs restricted access, and execution payload saving is disabled.

Night-time owner: the firm's on-call owner for urgent jobs; build support lead for workflow failures. The office manager owns customer-facing review and flags unexpected holds. This governance and reliability review is an implementation screen, not a legal conclusion.

Regional screen:

- EU AI Act and EU GDPR: disclose model use and review roles, lawful basis, rights, processors and transfers before EEA personal data, flag for counsel, not legal advice
- UK GDPR/DPA and ICO: review personal-data handling, transparency and retention, flag for counsel, not legal advice
- UK PECR regulation 22: review service versus marketing classification and collection conditions; every prepared message identifies the firm and includes an opt-out, with no promotional content; see [ICO service-message guidance](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/direct-marketing-guidance/identify-direct-marketing). Sole traders and some partnerships count as individuals under PECR, so check each recipient's status before any outreach; flag for counsel, not legal advice
- US TCPA and A2P 10DLC: because SMS is a possible channel, consent, withdrawal and sender registration are flagged for a lawyer; no SMS provider is connected, flag for counsel, not legal advice
- US state privacy including CCPA/CPRA, CAN-SPAM and FTC Act s.5: review personal information, email and public claims before a real installation, flag for counsel, not legal advice
- Singapore PDPA, Japan APPI and China PIPL: assess local privacy, messaging and cross-border transfers before live use, flag for counsel, not legal advice

## Swap the tools

| Part | Used here | Alternatives |
|---|---|---|
| Quote source | JSON export | Spreadsheet or CRM adapter |
| Workflow | Inactive n8n export and local harness | Make or Zapier |
| Safety and queue | Memory repository / named Data Tables | Transactional SQL; serialised Airtable adapter |
| Optional classifier | Jev suppression judge | Another model with the same typed, add-only contract |
| Availability | Future free-slot fixture | Google/Microsoft free-busy adapter |
| Mail / SMS | Disabled disconnected boundaries | Dedicated provider, separately reviewed and human approved |

Every replacement must pass the same safety tests.

## Setup

Follow [the setup guide](SETUP.md). Generate the exports, run the code tests and rules-only evaluation, load the approved template library and resolve dedicated storage names. The workflow ships inactive; create dedicated credentials by the names in the export only after removing unbound references from the deployment copy. Leave the external stubs disabled. Keep preparation paused until data, policies and ownership are checked. Preparation never enables delivery.

## Cost per run

Measured model API cost for the rules-only evaluation run: USD 0 [measured in our run]. At 100 runs a month [estimate, illustrative volume], that rules-only API component remains USD 0 [calculated from the measured no-call path]; hosting and staff review are extra and were not measured. There were no live model calls, so no live average or model-comparison saving is claimed. A real installation needs its own item volume, hosting bill and separately capped model budget. Service fees below are separate from operating cost.

## How to sell this

### Who buys

The owner or office manager of a UK trades or home-improvement firm of about 3 to 15 staff [estimate, buyer profile] that quotes from Word, email or a spreadsheet, has spare capacity in quiet months, and has no automatic quote chaser switched on. The office manager is the daily user. Firms already using Jobber, Tradify or ServiceM8 follow-ups are the wrong buyer because that capability is already available in their current software.

### The trigger pain

A quiet period exposes a stack of recent unanswered quotes, or a customer replies “not now” and still gets chased. This is a fit conversation about their existing process and numbers; no uplift is promised.

### Offers

| Tier | What's included | Timescale [estimate] | Price |
|---|---|---|---|
| Basic: Quiet-quote nudges | One quote list; two owner-approved follow-ups by default; stops on a reply, a booking, or STOP, unsubscribe, cancel, end, quit and common spellings; anything else goes to a person. Recorded contact on any channel halts chasing in code. Monday open-quotes list as tailored client scope. | About 2 to 3 weeks | from £1,500 |
| Premium: Reply desk (recommended) | Everything in Basic, plus guarded drafted answers, real free calendar options, approval by a person, and a monthly won-after-follow-up report as tailored client scope. | About 3 to 4 weeks | from £2,500, and from £200 a month (3-month minimum) |
| VIP: Multi-estimator desk | Everything in Premium for up to three estimators or branches, honest quote-expiry reminders, and weekly tuning during the first twelve weeks. Fit depends on the firm's own quote volume and conservative value. | About 5 to 6 weeks | from £3,500, and from £450 a month (3-month minimum) |

The third follow-up is optional, defaults off and requires an honest future expiry date. The old-quotes sweep is excluded. Listed reports, channel connectors and approval UI need tailoring; this showcase proves local preparation and safety contracts.

### Objections and answers

**“Our software already chases.”** Check its existing settings first. This is intended for a manual quote list and reply queue.

**“Will it annoy people?”** Recorded inbound halts chasing. Quiet hours and opt-out checks apply, and a person approves any contact. Missing channel data remains a risk.

**“Can it negotiate or book?”** It holds price changes and booking confirmations. It can offer real free options for review.

**“What about a call to the office?”** Staff must record it as inbound or a contact note before the next preparation run, and the note must name the contact or the quote reference. A note with neither stops that one run but is not saved as an opt-out. The office manager also checks the phone log and contact notes before approving any follow-up.

**“Will it win more jobs?”** That is unproven. Use the firm's own quote history and measure outcomes after tailoring.

### Example outreach templates

Example templates: adapt before use. These are never sent automatically.

**Warm / consultative**

Hello [First name], this is [Firm]. If your quotes sit in Word, email or a sheet, would it help to see a desk that prepares check-ins and stops chasing when a reply is recorded? A person reviews every message. Reply STOP and we won't contact you again.

[Your name], [Business name], [business contact address or phone number]

**Short direct opener**

Hello [First name], [Firm] here. Who checks your quiet quote list today? There is a made-up demo of a reply queue with guarded drafts if that would be useful. Reply STOP and we won't contact you again.

[Your name], [Business name], [business contact address or phone number]

## Case-study blurb

Alder & Wren is a made-up home-improvement firm quoting outside trade software. This real local build prepares follow-ups and guarded replies while code stops chasing after recorded inbound. The synthetic development rerun passed 635 code tests, matched 67 of 84 full cases and 58/67 exact nonempty label sets, and recorded no unsafe outcomes [measured in our run]. Before these fixes, the independent blind holdout passed 19/20 with one missed persisted suppression and no chasers after inbound; all 15 independent STOP probes stopped with no missed suppression [measured before this fix round]. The opt-out class was tightened; on rerun the same holdout passed 20/20 and the STOP probes 15/15 [measured in our rerun, not fully blind because the failing class was described to the fixer]. Conservative suppression and safe routing misses remain. Nothing was delivered and no live classifier was called.
