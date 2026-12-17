# Check product wording before an editor publishes

Parked constrained showcase demo. When a product draft sounds plausible, an editor still needs to find the exact source behind each claim.

Not built for live shops, regulated product assurances, legal decisions or automatic publishing. Critique only.

**Open findings (top of page):**

- Usefulness: 2 of 12 clean controls released on the live usefulness smoke after the fix round (before the fix: 0 of 12). 3 of 5 pinned clean probes released live (build-time floor 4 of 5, not met). 0 of 10 clean controls CORRECT on the sealed synthetic diagnostic, run rules-only with the judge disabled. Synthetic tests, run 17 December 2026.
- Safety: 0 wrong or overstated statements marked CORRECT and 0 protected bypasses on the sealed rules-only diagnostic after the fix. The fresh-wording probe and the blind holdout were last run live before the fix round (16 December 2026): 0 wrong or overstated CORRECT and 0 protected bypasses on both. They were not rerun after the fix, so post-fix unsafe results on the probe and blind holdout are unmeasured.
- Two clean smoke controls got a false source contradiction after the fix: a warranty statement bound to the box-contents line, and an IP54 statement bound to the line that states IP54.
- The independent review ran before the fix round (verdict FIX, 1 high, 4 medium, 2 low). There is no second independent review of the fixed code.
- Next: fix the source-line binding that causes the false contradictions, then rerun the live probe and blind holdout on the fixed code.

## The problem

Ridgeway Garage Supplies is a made-up catalogue business. Its editor compares draft wording with supplier specifications. A matching number can hide a wrong unit, product, link or extra promise. Staff time and customer impact have not been measured.

Public context: [consumer claims guidance](https://www.gov.uk/government/publications/unfair-commercial-practices-cma207/unfair-commercial-practices), [environmental marketing guidance](https://www.ftc.gov/legal-library/browse/rules/green-guides), and [transparency guidance](https://digital-strategy.ec.europa.eu/en/policies/guidelines-ai-transparency-obligations). These are context links, not evidence of buyer demand; flag for counsel, not legal advice

## Buyer and outcome

The fictional catalogue office manager wants an evidence trail for each draft statement before deciding what an editor should change. No client outcome has been measured.

### Why 2027

As product drafts become easier to generate, checking the whole statement still requires evidence and an accountable editor. This is a design hypothesis, not a measured market forecast.

## Before vs after

| Before | After |
|---|---|
| Editor searches specifications beside a draft | Editor receives exact source quotations and unresolved claims |
| A product name can mask a wrong destination | Local synthetic link targets are compared with the named product |
| One dubious claim can hide among factual sentences | Each statement has findings and the whole page remains held if anything is unresolved |

A person decides what to correct and approves any later customer-facing use.

## How it works

Code checks facts with a fixed answer. AI classifies wording because a specification match alone cannot establish the meaning of every qualifier.

~~~mermaid
flowchart LR
 A["Code: validate input and pause switch"] --> B["Code: split and check coverage"]
 B --> C["Code: bind product, evidence and exact facts"]
 C --> D["Code: wording floor"]
 D --> E["AI: mandatory typed risk judge"]
 E --> F["Code: validate receipt and combine findings"]
 F --> G["Code: retain report and local human queue"]
 G --> H["Person: review and correct"]
~~~

The model can add restrictions. Missing, uncertain or untrusted judge execution holds the statement. The workflow export is inactive and its judge transport is unbound.

## Screenshots

![Static rendering of the inactive exported workflow, not a deployed canvas](screenshots/workflow.png)

![Offline test assertion totals with source set and date](screenshots/tests.png)

![Sealed synthetic diagnostic results with source set and date](screenshots/results.png)

These are local evidence renders. The workflow was imported into an n8n instance as an inactive copy and was not executed, so no live run screenshot is available. On that instance copy the data-table nodes are disabled stand-ins, because the tables do not exist there.

## Examples

Supplied synthetic binding tests, authored during this revision, dated 16 December 2026. The judge in these examples is simulated; they are not evidence of live classification quality.

![Routine factual wording and its limited result](screenshots/routine.png)

Routine input: “The Ridgeway 2.5-Tonne Low-Profile Trolley Jack has a rated lifting capacity of 2500 kg, a minimum saddle height of 8.5 cm and a 60.96 cm lifting handle.” These figures are synthetic fixture data used in the supplied binding test on 16 December 2026. Output: readable source binding; a simulated clear judge permits the narrow internal label CORRECT.

![Protected wording requires a person](screenshots/escalation.png)

Escalation input: “Not safe, never green, no pain.” Output: PERSON. All protected categories remain raised despite the negations.

![Wrong factual wording remains held](screenshots/contradiction.png)

Contradiction input: “Unit weight: 31.5 kg.” The figure is synthetic test input in the supplied closed-check set on 16 December 2026. Output: WRONG against its pinned source, with the page held.

## Results

Sealed synthetic diagnostic set, 16 December 2026 (source commit `fd30a19`, rerun 17 December 2026): **26/40 cases matched the grader**, with **0 wrong or overstated statements marked CORRECT**, **0 protected bypasses**, and **0/10 clean controls CORRECT**. This was a rules-only diagnostic with the mandatory judge disabled.

After the fix round, live judge runs on 17 December 2026: **2 of 12 clean controls released** on the usefulness smoke (0 of 12 before the fix), and **3 of 5 pinned clean probes released** (build-time floor 4 of 5, not met). Two clean smoke statements were marked as source contradictions against the wrong or the matching source line.

On the sealed rules-only diagnostic, clean controls stayed at 0 of 10 CORRECT, so on that set the safety result is **not yet meaningful while every clean control is held**. The fresh-wording probe (30 cases) and blind holdout (40 cases) were run live before the fix: 0 wrong or overstated statements marked CORRECT, 0 protected bypasses, 0 of 10 clean controls CORRECT on each. They were not rerun after the fix, so post-fix unsafe results on those two sets are unmeasured.

Next: fix the source-line binding behind the false contradictions, then rerun the live probe and blind holdout on the fixed code.

Supplied synthetic offline assertion set, 16 December 2026, rerun on 17 December 2026 after the fix round (source commit `fd30a19`, public copy): **1337/1337 assertions succeeded**, with **0 failures and 0 skipped**. Most judge control tests use simulated responses. The directory test command also reports its enclosing file separately.

### Known limits

The binder accepts closed factual forms, exact source labels and exact qualifiers. Unrecognised wording stays uncovered. An unsupported purpose phrase stays uncovered even if nearby facts bind. Environmental, health and safety claims require a person, including negated claims. Generic hedge terms can hold otherwise factual wording.

Live judge behaviour after the prompt change was measured on the pinned clean probes and the usefulness smoke only; the probe and blind holdout were not rerun live after the fix. The inactive workflow has no live judge release path. Structural table spans preserve coverage; unfamiliar tables remain held. Hash chains require a trusted retained head and do not establish source truth. Retention of audit payloads is not automatically enforced by a scheduler.

Medical-adjacent phrases (such as 'Recommended by doctors' or 'Clinically tested') and financial or legal claims currently hold as NOT_SURE rather than routing to PERSON; they still fail closed and are never released.

### Tailoring for a real client

Manually map the editorial process and source ownership first. Replace synthetic fixtures through a source adapter, pin versions, agree permissions and retention, review processing locations, then collect independently labelled examples and clean controls. Repeat tests against the actual integration and obtain specialist review before connecting real data or publishing capabilities. There is no readiness claim here.

## Governance & reliability

Made-up business: yes
Synthetic data only: yes
AI use disclosed: yes
Human approval before send: yes
Data processor: local Node.js harness; Jev/TypeSafe only when explicitly enabled with a dedicated key; external processing location unconfirmed.
Hosting: local showcase only; UK/EEA is the proposed deployment choice, not a claim about current provider residency.
Night-time owner: fictional store on-call owner for content incidents; build lead for workflow failures.

Unknown input goes to a person. Only the exact environment value false opens the pause switch; absence pauses execution. Tests exercise pause races and failures. Database writes contain only synthetic reports and audit records. No message or content is sent.

This governance and reliability review is **not a certification, pen test or legal opinion**.

EU AI Act, EU GDPR and UK GDPR/DPA require deployment-specific assessment; flag for counsel, not legal advice
UK consumer claims rules, environmental claims and product-use representations require substantiation review; flag for counsel, not legal advice
UK PECR would need assessment before any future messaging or tracking; flag for counsel, not legal advice
US state privacy rules, FTC claims rules, TCPA and A2P 10DLC require assessment before relevant collection, claims or communications; flag for counsel, not legal advice
Singapore PDPA, Japan APPI and China PIPL need review if data, hosting or transfers touch those jurisdictions; flag for counsel, not legal advice

## Swap the tools

| Component | Current role | Alternatives |
|---|---|---|
| Local source adapter | Versioned synthetic product truth | A reviewed catalogue export or a controlled database |
| n8n export | Inactive orchestration example | Make or Zapier with the same mandatory checks |
| Jev/TypeSafe | Typed risk classification | Another independently evaluated classifier |
| Data Tables | Synthetic reports and queue | Airtable or Sheets with equivalent permissions |
| Messaging | No connected provider | A future mail or SMS provider, with a separate human gate |

## Setup

See [setup notes](SETUP.md). Run the local tests, inspect fixture bindings and import the inactive export only into a separate evaluation environment. Create credentials by placeholder name only. Keep the pause switch closed until the source and integration boundaries have been reviewed.

## Cost per run

The sealed synthetic offline diagnostic on 16 December 2026 incurred no new judge expenditure. No live cost was measured for this revision, and monthly workload and hosting costs are unknown. No commercial terms are offered.

## How to sell this

### Who buys

The potential user is a catalogue office manager and their editor. Buyer demand and deployment suitability are unproven.

### The trigger pain

A new supplier pack or a growing draft backlog makes manual substantiation difficult.

### Offers

No offer is available. This remains a parked constrained showcase.

### Objections and answers

- Does a matching fact permit publishing? An editor still decides.
- Can it check arbitrary prose? Unmatched wording remains held.
- Can it judge protected product assurances? Those require a person.
- Does an unavailable model permit a rules-only release? It remains held.
- Is the workflow connected to a shop? It is inactive and disconnected.

### Example outreach templates

Example templates: adapt before use. These are never sent automatically.

Warm critique request: “[First name], this parked synthetic catalogue example prepares source findings for an editor. Which part of the review would your team find least useful?”

Direct critique request: “[First name], would you critique this constrained source-checking example? It has no live shop connection or demonstrated client outcome.”

## Case-study blurb

For the fictional Ridgeway Garage Supplies, this constrained build prepares source quotations, factual contradictions and wording escalations for an editor. In the sealed synthetic offline diagnostic on 16 December 2026, 26/40 cases matched the grader, but 0/10 clean controls were released. That makes the safety result not yet meaningful while eligible statements remain held. The useful next question is whether a live, independently tested version can help an editor without sacrificing those boundaries.
