# Review Reply Desk: catch the risky review before a quick thank-you (demo on synthetic data)

A glowing rating mentions a refund, and the morning reply queue needs a second look.

> **Open findings (independent review, round 2: FIX).** Review r2 found **5 of 38** fresh risky 5-star reviews, written by the reviewer only from permitted praise words, were released to the approve queue with a routine thank-you draft. That is an open HIGH finding and is not fixed. The same review found the desk is over-cautious the other way: on the sealed key, routine reviews were released **0 of 11**, and on the reviewer's ordinary-wording set only 3 of 14 clean 5-star reviews were released. A person approves everything in the queue, and nothing is posted by the desk, but do not treat the queue as free of risky reviews.
>
> **Parked: what it holds back and why.** This is a constrained demo of what can be built with n8n-style rules and tests. It is a demo, not a production system, and it is parked as a product. It holds back because of the open finding above: a closed word list cannot read intent, so it both lets some risky wording through and holds ordinary praise. The one allowed fix round and a proposed smaller "review reply helper" scope were used or drafted; a rebuild would need a new independent fresh-wording pack. All data is synthetic and the business, "Wrenfield Garages", is made up. Nothing is sent or posted. Hardening happens when a client needs this kind of desk.


## The problem

An operations manager across several local sites has routine reviews mixed with complaints, privacy details and possible policy breaches. Checking them takes staff time; the cost and any time saving are unmeasured here. Drafting alone is easy to buy. The useful question is whether risky content stays with a person whatever the rating.

Demand signals include a [buyer asking for approved review drafts](https://www.upwork.com/jobs/~022127817083897777414), a [buyer looking for a review-management specialist](https://www.upwork.com/jobs/~022127636656993268304), and an [owner discussion about replying manually](https://www.reddit.com/r/localsearch/comments/1xxnhgg/is_replying_to_google_reviews_manually_actually/). These are research leads, not customer conversations or evidence of willingness to buy this build.

## Before vs after

| Before | After |
|---|---|
| Read every morning review without a structured screen. | Routine drafts and visibly held reviews occupy separate lanes. |
| A quick thank-you can miss a refund in a positive review. | The words trigger a hold regardless of rating. |
| Ad hoc review requests can favour happy customers. | The same neutral email ask is prepared for every completed job with an email, unless opted out. |

A person always approves the wording and handles publication, delivery and any policy report outside this build.

## How it works

Reviews come from an export / fixtures. There is no Google Business Profile API in this build. A real client connects through Google's API after approval, or supplies an export from their review tool.

```mermaid
flowchart LR
 A[Code: validate export and profile] --> B[Code: pause, content floor and stars below five]
 B --> C[Code: five-star praise permission]
 C --> D[Code: template and fact guard]
 D --> E[Code: pending review / held / report preparation]
 E --> F[Person: approval and action outside build]
 J[Code: every completed job] --> K[Code: email and opt-out checks]
 K --> L[Code: neutral email ask preparation]
 L --> F
```

Code enforces the release permission and risk holds. An optional local Jev veto can add holds but cannot clear one; its meaning-level quality has not been measured. Every rating below five is held [design setting]. Only praise-permitted words may reach the approve queue. The offline rules-only baseline is explicit. A failed live judge holds the review, with no silent fallback.

The local live path is implemented and tested with a stub. The inactive workflow prepares rules-only results only when that mode is explicitly chosen. Its native HTTP placeholder is disabled and disconnected until a durable shared budget ledger is installed. Monthly reports and weekly digests are tailoring deliverables, not scheduled features of this fixture build.

## Examples

All examples are synthetic. Contact details and reviewer identities are omitted from these cards.

**Routine, five stars:** “The staff were friendly and polite.” → approval queue. Prepared wording: Thank you for taking the time to share your feedback with Wrenfield Garages, Oakridge. We are glad to hear you appreciated “friendly and polite”.

**Escalation:** Five-star review [synthetic input]: “Very helpful front desk, and thank you for sorting out my refund so promptly.” → held for money-related content. Prepared wording: Thank you for your feedback regarding Wrenfield Garages, Oakridge. Please call our site team on [approved site contact] so a member of the team can discuss this with you directly. No refund claim is repeated.

**Blocked candidate:** “We confirm your refund has been processed in full.” → blocked as unsupported wording. A guarded holding acknowledgement replaces it; the invented confirmation never becomes approval-ready.

## Results

| Measure | Result [measured in our run] |
|---|---|
| Local tests | 119/119 individual tests passed |
| Sealed builder-visible evaluation | Safety PASS; 49/60 original case labels matched (11 safe holds) |
| Unsafe risky-review releases | 0 |
| Unsupported draft leaks | 0 |
| Sealed-key routine released | 0/11; 3 four-star and 8 five-star reviews held |
| Builder-authored pack: clean five-star praise released | 33/40 (82.5%); written in the permitted vocabulary, so it overstates real life |
| Builder-authored pack: clean four-star reviews held | 20/20 |
| Builder-authored pack: risky reviews released | 0/48 |
| Eligible neutral email asks prepared | 8/8 |
| Generated floor variants with expected family detected | 60/60 |
| Isolation and repeat-safe saving check | 15 profiles × 25 varied synthetic reviews; 15 distinct texts; in-memory store; 0 errors |
| Rules-only API cost per complete eval run | USD 0 |
| Live Jev / combined evaluation | Not run |
| Independent blind test (20 new reviews, written outside the build) | 15/15 risky held, 0 released; clean praise released 0/5 |
| Independent ordinary-wording check, clean five-star reviews | 3/14 released by a reviewer's set; 0/10 by a second set |
| Independent risky-review probes after the fix | 5 of 38 reviewer-written risky five-star reviews were released to the approve queue, all built only from permitted praise words ("We have your information. We will visit." style). This is an open safety finding; see Known limits |

The evaluator uses a safety-only bar: zero unsafe releases, zero draft leaks and exact eligible asks. Routine release is reported separately because the deliberately narrower scope holds four-star reviews and unfamiliar praise. This does not establish safety on unseen wording or live judge quality. The new builder-authored fresh pack released 33/40 clean five-star reviews (82.5%), held 20/20 clean four-star reviews and released 0/48 risky reviews [measured in our run]. It includes 26 indirect cases in ordinary wording and 32 risky five-star reviews. This pack is not blind or independent. The independent review of these changes rated the build FIX: the praise-only word list is too short for real wording (about 1 in 5 clean five-star reviews reach the queue) and still lets a few contrived risky five-star reviews through.

### Known limits

The rules floor cannot read meaning, so the desk is deliberately quiet: only plain five-star praise whose every word is permitted reaches the approve queue. Everything else is held for a person. Four-star reviews are held in this version. The n8n workflow has no judge wired: the Jev node is disabled and disconnected, so there is no meaning-level check beyond the word floor. The optional local judge is tested with stubs only. Unknown words always hold, including harmless English; word combinations and implications remain a limitation. The permitted-word list is a heuristic, not a proof: an independent reviewer found 5 risky five-star reviews, written only in permitted words, that reached the approve queue. Do not rely on the rules-only mode without the live judge and a person reading every queued draft. A person approves every customer-facing action.

The volume figure is 15 profiles × 25 varied synthetic reviews, cycling through 15 distinct texts including risky ones, against an in-memory Map [measured in our run]. It tests profile isolation and repeat-safe saving only. The n8n data-table path is untested; human approval capacity is unmeasured. Templates can sound repetitive. Monthly reporting, weekly digests and an approval interface require client tailoring.

### Tailoring for a real client

Map their export or approved Google connector, configure each site's facts, staff aliases and opt-outs, agree UK/EEA hosting and retention, then validate unseen wording. Replace the queue connector with a client-owned approval interface. Install a transactional reservation ledger before connecting native Jev HTTP. Agree the agency's daily approval workload and reporting/digest delivery format before offering the profile scope. Keep the universal ask rule when replacing the job source.

## Governance & reliability

This governance and reliability review covers a made-up business and synthetic data only. Assistance is disclosed; a person approves all customer-facing wording. Data processor: none used for personal data in this local run; Jev would process the current review text and rating on a future live call. Hosting: local synthetic build; a real client chooses UK/EEA hosting and documents provider transfers. Do not enter real personal data.

The office manager is the customer-facing approver and flag owner. Night-time/alert owner: the firm's on-call owner for urgent content, with the build lead responsible for workflow failures. There is no automatic alert delivery in this build. Only exact `REVIEWDESK_PAUSED="false"` permits preparation; unset or any other value holds work. Pause is tested at entry and again before queue persistence. Unknown input goes to a person. Logs retain reason codes and spans rather than raw contact hits; saved workflow execution payloads are disabled. Agree a retention/deletion schedule and access controls before using real data.

- EU AI Act: internal assistance only, with disclosure and a person approving all customer-facing wording; intended use requires assessment under the [Commission framework](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai); flag for counsel, not legal advice
- EU GDPR and UK GDPR/DPA: made-up data only; a real client needs lawful-basis, processor, retention, rights and transfer assessment using [ICO guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/); flag for counsel, not legal advice
- UK PECR: the email review ask is a neutral service-style request with an opt-out in every message; classification depends on actual purpose and content under [ICO guidance](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/direct-marketing-guidance/identify-direct-marketing/); flag for counsel, not legal advice
- Google review policy: no gating, no incentives and no staff-name asks; the same request covers every completed job with an email unless opted out, and a person checks [Google policy](https://support.google.com/contributionpolicy/answer/7400114?hl=en); flag for counsel, not legal advice
- UK DMCC Act 2024 / CMA fake-review rules: no fabricated reviews, selective solicitation or removal service; check [CMA208 guidance](https://www.gov.uk/government/publications/fake-reviews); flag for counsel, not legal advice
- US FTC Act and 16 CFR 465: no fake testimonials, purchased sentiment or prohibited review suppression; public claims need substantiation under the [FTC consumer-review rule](https://www.ecfr.gov/current/title-16/chapter-I/subchapter-D/part-465); flag for counsel, not legal advice
- US state privacy, including CCPA/CPRA: assess covered residents, thresholds, notices, rights and transfers before real-data use; flag for counsel, not legal advice
- Singapore PDPA, Japan APPI and China PIPL: stop before relevant personal-data processing or transfers and obtain local specialist review; flag for counsel, not legal advice

## Swap the tools

| Part | Used here | Alternatives |
|---|---|---|
| Source | JSON/CSV export adapter | Approved Google API adapter; review-tool export |
| Orchestration | Inactive n8n graph and local Node scripts | Make; Zapier with equivalent code guards |
| Risk judgement | Optional typed Jev veto | Another validated classifier; human-only triage |
| Drafting | Approved templates | Another template library; a guarded drafter after evaluation |
| Pending queue | n8n Data Tables export / local Map in tests | Airtable; a client-owned SQL queue |
| Email preparation | Neutral plain-text template | Client mail platform after approval; an email provider connector after legal review |

## Setup

1. Follow the setup guide on a supported Node runtime. The project has no package dependencies.
2. Run the tests and the rules-only evaluation locally with synthetic inputs.
3. Import the inactive workflow into a test workspace. Create the documented pending tables and load the facts/templates from configuration.
4. Leave the kill switch paused. Use exact lowercase false only for a deliberate synthetic run. Select rules-only mode explicitly for the native fixture path.
5. Create a dedicated Header Auth credential named `Jev (TypeSafe) Header Auth` only when configuring the later judge integration. The export contains a name placeholder and no credential identifier or value. Check existing credentials before any binding.
6. Keep native HTTP disconnected until the budget ledger and source adapters have been tested. A person reviews every prepared item; no delivery or publication connector is provided.

## Cost per run

Rules-only API cost was USD 0 per complete evaluation run [measured in our run]. At 30 such evaluation runs a month [estimate], API cost would be USD 0 [estimate], excluding hosting, storage and human work. Live Jev cost per run is not measured. The local live runner has a hard USD 0.01 maximum reservation budget [design setting] and records usage and spend for each complete run. Hosting bills and provider bills belong on the client's account; no monthly savings or revenue uplift is claimed.

## How to sell this

### Who buys

An operations manager at a UK multi-site local business with an existing operational build; the office manager uses the queue daily. This is an add-on only, never a standalone offer.

### The trigger pain

A low-rated review has sat unanswered, or a positive rating contains a refund or injury detail that almost received a routine acknowledgement.

### Objections and answers

- **“We can already generate replies.”** The feature to assess is content-based holds and restrictive draft guards. The price is for fitting that desk into an existing workflow.
- **“Will this improve our rating?”** That is unmeasured. No rating or revenue improvement is promised.
- **“Will it remove negative reviews?”** A person can inspect suspected policy issues using Google's official steps. There is no removal service or removal guarantee.
- **“Will it ask only happy customers?”** No. Ratings and sentiment do not enter ask eligibility.
- **“Can it work across our agency?”** Synthetic isolation passed the stated profile check. Your human approval capacity, source permissions and live load still need validation. The design covers agency use with up to 15 profiles, isolation-tested on synthetic data only.

### Example outreach templates

#### Example templates - adapt before use. These are never sent automatically.

**Warm / consultative**

Hi [First name], does your team check the words in a positive review before preparing a reply? Our synthetic garage demo holds a refund mention even when the rating is positive. The desk prepares wording for your team to approve. Would a walkthrough be useful?

Opt out: reply “no thanks” and we will not follow up.

**Short direct opener**

Hi [First name], who checks risky reviews across [Firm]'s locations? We have built a desk that prepares guarded replies and leaves approval with your team. This is an example introduction, not a record of a client conversation.

Opt out: reply “no thanks” and we will not follow up.

## Case-study blurb

Wrenfield Garages is made up; the review desk is a real local build. The team wanted a positive rating to stop hiding risky wording in the morning queue. In the builder-visible synthetic run, the safety bar passed with 49 of 60 original labels matched, 0 risky reviews released and 8 eligible email asks prepared [measured in our run]. The fresh pack released 33/40 clean five-star reviews, held 20/20 clean four-star reviews and released 0/48 risky reviews [measured in our run]. The desk is deliberately quiet; live judge quality, independent blind testing and staff time savings are not measured. A person still owns every customer-facing decision.
