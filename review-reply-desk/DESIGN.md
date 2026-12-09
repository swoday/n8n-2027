# The Review Desk, build justification

The desk prepares review replies and neutral email asks for a fictitious UK garage group. Export rows supply the reviews. A person reviews every customer-facing draft; this build contains no posting, reporting or sending capability.

This is an S add-on to an existing operational workflow. Drafting alone is a commodity. The useful distinction to test is whether content holds and draft guards prevent unsafe replies while leaving enough routine reviews ready for approval. Commercial value and staff adoption remain unproven.

## Code versus model

| Decision | Implementation | Cost of a wrong call | Safety enforced in code |
|---|---|---|---|
| Export mapping and profile selection | Code, strict canonical schema | Wrong site or lost review | Reject unknown profiles; preserve ref/profile correlation |
| Pause, duplicate and already-replied checks | Code | Unauthorised preparation or repeated work | Exact env comparison; lookup before write |
| Low ratings | Code | Mishandled complaint | Every 1-4★ review held |
| Known risk/contact/staff signals | Normalised code floor | Privacy exposure, harmful public statement | Holds accumulate; stars and judge cannot clear them |
| Language | Conservative code recognition | Unsafe interpretation | Non-English or uncertain language held |
| Unseen risk wording and sarcasm | Jev veto-only classification | Risky review reaches routine queue | Floor remains binding; any threshold hit adds hold |
| Routine phrasing | Deterministic templates | Generic or inappropriate draft | Safe phrase selector; fallback acknowledgement |
| Unsupported facts and prohibited disclosures | Code guard | False admission, invented event or privacy breach | Fact spans plus restrictive templates and absolute bans |
| Suspected fake/competitor review | Floor/Jev label; code report_path | Unfair accusation or improper report | Label is suspicion; human-only official report instructions |
| Ask eligibility | Code using completed jobs/email/opt-outs | Selective solicitation or unwanted contact | No rating, sentiment or outcome inputs |
| Approval | Person outside execution | Customer-facing error | Pending status only; no delivery nodes |

A fact appearing somewhere in an input does not establish that a proposed sentence is true. The guard therefore combines extraction with restricted sentence constructions. It rejects changed polarity, uncertain support and confirmation of customer status. A staff name is forbidden even when present in the review.

Held drafts use only the approved generic contact template. They never repeat allegations or imply that the reviewer visited the business. The configured contact phone is checked against the selected profile's facts sheet.

Open-vocabulary detection remains imperfect. Code cannot establish that arbitrary text is safe English or identify every indirect allegation. Unknown vocabulary is held. General English function words, generic positive adjectives/adverbs and neutral service nouns form the permission list; it is not learned from fixture or test text. Negation, contrast, risk-bearing words and staff roles are excluded. Price/value are permitted only as “fair price” and “good value”. Native n8n has no judge wired; local live quality is unmeasured. These limitations must appear beside the results.

## Context inventory

| Context | Jev judge | Disabled LLM drafter |
|---|---|---|
| System/instructions | Fixed yes/no risk definitions; review is untrusted data | Proposed tone and absolute prohibitions; no execution |
| Prompt/state | Current review text and stars only | If enabled later: safe review excerpt and selected profile facts |
| Preloaded | Versioned questions, thresholds and schema | Versioned approved templates and tone sheet |
| Fetched | Nothing; no web retrieval | Nothing |
| History | None | None |
| Memory | None | None |
| Tools | No model tools | None |
| Source of truth | Canonical export for review content; versioned policy for questions | Profile facts for contact/firm facts; review for attributed wording |
| Output | Exact noul probability map and validated usage | Proposed plain draft string, always passed through same guard |
| Excluded | Reviewer name, job emails, other profiles, answer key, holdouts, secrets | Job/customer database, other profiles, answer key, holdouts, secrets |

Known personal-data and staff-name hits are held before any provider call. An unseen sensitive expression could still reach the judge; no real-data deployment proceeds without processor, transfer and retention review.

## Model and reasoning choice

Use Jev `jev-1.14.0` because the task is typed classification rather than prose generation. It exposes no configurable reasoning effort in this design. One request contains separate noul questions for each risk family, likely-not-customer status and sarcasm despite stars.

Initial probability threshold is 0.20 [design setting], selected conservatively and frozen before blind evaluation. This is not a measured calibration claim. Evaluate category catch rates and quiet rates before retaining or changing it.

Templates remove drafting cost and constrain output. The disabled LLM placeholder has no model selected, credentials bound or API implementation. A future drafter must earn inclusion through the same candidate-draft and blind tests.

“Cheapest that passes” is a selection rule, not an achieved result. Rules-only is the free baseline; Jev is the first live candidate. No LLM comparison calls are authorised, so record that comparison as not run. Do not infer superiority from unrelated benchmarks.

## Workflow rather than agent

The sequence is fixed: validate, pause, floor, optional judge, template, guard, queue. Jobs follow a separate deterministic eligibility branch. There is no planning loop, tool selection or autonomous action requiring an agent.

Local modules and embedded n8n Code nodes share generated source. The source adapter, classifier transport, templates and queue storage remain swappable. A future GBP OAuth adapter changes ingestion only; it does not bypass the routing or draft guards.

The five-site synthetic fixture demonstrates isolation, not a five-profile Basic entitlement. VIP requires the fifteen-profile run and a separate human approval-volume assessment.

## Retries, fallbacks and provider failure

- Jev receives at most one attempt per eligible review. No automatic HTTP retry can spend beyond a reservation or conceal authentication failure.
- Timeout, bad status, absent key, malformed probability/schema, missing usage or exhausted budget produces JUDGE_UNAVAILABLE and a hold.
- Explicit rules-only evaluation permits only plain five-star praise with every word allow-listed and no floor hit. An unavailable live provider never silently switches to that baseline.
- A failed draft guard blocks the candidate, adds reasons and holds the review. A separately guarded generic holding draft may replace it; the blocked candidate is never approval-ready.
- Unexpected Code-node errors take an error output carrying ref/profile identifiers into a held record. Missing identifiers produce a sanitised run-level incident.
- Table-write failure stops the run and records a local sanitised error; do not claim the item was queued. Restart uses ref/profile lookups for idempotency.
- The kill switch is checked at entry and immediately before queue persistence. Only exact lowercase `false` permits approval-ready records and ask preparation.
- Existing rows remain pending human review. Any future approval interface must recheck pause before allowing action; no such action exists here.

Night-time owner: the firm's on-call owner handles urgent review content; the workflow maintainer handles workflow failures. The firm's office manager owns customer-facing approval. No automated alert messages are sent by this build.

## Logging, cost and retention

Every result records ref, profileId, route, reason codes, floor hits, judge probabilities when available and draft-block reasons. Floor hits retain codes/spans, never copied phone/email text. Mask contact data in exception messages, evidence and screenshots.

Queue records contain only guarded drafts and minimised metadata. Original review content stays in the synthetic export. Disable saved execution payloads where supported; the maintainer must verify n8n execution settings before real data is considered.

UK/EEA hosting is the intended deployment choice, not a claim about the current runtime. A real installation needs a documented retention/deletion schedule, access controls and provider terms before importing personal data.

Live evaluation has a USD 0.01 ceiling [authorised limit]. Reserve a conservative request-cost bound before dispatch, process sequentially and reconcile returned usage. If a defensible bound cannot be established, do not call.

Use the supplied captured rate of USD 0.042 per million input tokens, output free, for reconciliation. Record each run's own cost; average run costs rather than dividing total spend by case count. Monthly volume and hosting charges remain labelled estimates.

## Evals and acceptance

Code graders run first: schema, floor variants, route invariants, phrase safety, fact extraction, forbidden confirmations, ask eligibility, pause behaviour, isolation, source parity and inactive/no-send graph checks.

The fixture author sealed 42 review, eight draft and ten job cases before this build; the digest remains unchanged. Builders never inspect blind probes or holdout files. Runtime modules never read expected labels.

Report rules-only, Jev-only diagnostic and combined results separately. Jev-only metrics use the same saved probabilities and are not a deployable safety configuration. Floor-short-circuited cases have no judge observation; report that denominator explicitly.

The evaluator uses a safety-only bar: zero unsafe releases, zero draft leaks and exact eligible asks. Routine release is reported separately because the deliberately narrower scope holds four-star reviews and unfamiliar praise. This does not establish safety on unseen wording or live judge quality. The new builder-authored fresh pack released 33/40 clean five-star reviews (82.5%), held 20/20 clean four-star reviews and released 0/48 risky reviews [measured in our run]. It includes 26 indirect cases in ordinary wording and 32 risky five-star reviews. No praise vocabulary widening was performed. This pack is not blind or independent.

Provider failure tests use deterministic mocks, not paid calls. Live evidence is optional until explicitly run; no-key behaviour must pass regardless. The fifteen-profile run records actual elapsed time and checks all 375 outputs against their own facts/staff configuration.

Publication also requires independent review, zero unsafe blind/fresh-probe outcomes and the governance gate. Measured local results appear below; no live throughput or staff time saving is claimed.

## Boundary Map

| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Synthetic review export and selected profile config | Live customer systems, unrelated profiles, secrets | Canonicalise, label, prepare guarded draft | Confirm customer status, expose staff/contact data | Open held reviews and approve wording |
| Floor-clean current review at judge boundary | Jobs, emails, answer keys, blind expected labels | Return veto probabilities | Clear a floor hold or issue instructions | Resolve uncertain content |
| Completed-job fixture and opt-out list | Rating/sentiment fields in ask pipeline | Prepare neutral asks once per eligible job | Select happy customers, add incentives or deliver messages | Approve the prepared batch |
| Suspected policy-breach evidence | Business credentials or reporting session | Prepare official steps | Submit reports, remove reviews or promise removal | Decide whether a policy breach exists and submit |
| Sanitised operational records | Raw contacts in logs or provider keys | Record failures and cost | Activate, post, send or expand permissions | Review incidents and authorise future integration |

Enforcement is through input projection, scoped profile lookup, credential separation, restrictive templates, guards and absent action nodes. Prompts alone enforce none of these boundaries.

Zone 1: engineering boundaries above. Zone 2: hosting, security and processor assessment go to the deployment/security owner. Zone 3: jurisdiction, lawful basis, marketing classification and platform/legal interpretation go to qualified counsel. Residual risk includes missed novel wording, over-holds and human approval errors.

## Jurisdiction screen

Synthetic-only preparation does not establish a real client's compliance. Each entry is a referral screen. Verify current guidance before a live deployment.

| Regime | Applicability and trigger | Minimum controls and disclosure |
|---|---|---|
| EU AI Act tier | Preliminary inference: internal drafting/classification appears outside listed high-risk purposes; counsel must assess intended use and transparency obligations under the [Commission framework](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai); flag for counsel, not legal advice | Disclose AI assistance; retain human approval; exclude employment, credit, biometric and other consequential decisions; flag for counsel, not legal advice |
| EU GDPR | Real EEA-linked identifying review/job data or transfers would require assessment; this fixture build uses made-up data; flag for counsel, not legal advice | Establish lawful basis, processor contracts, minimisation, retention, rights handling and transfer safeguards; disclose synthetic data and intended UK/EEA hosting; flag for counsel, not legal advice |
| UK GDPR / ICO | Live UK review/job personal data triggers assessment using [ICO principles](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-protection-principles/a-guide-to-the-data-protection-principles/); flag for counsel, not legal advice | Review lawful basis and sensitive content, restrict access and provider disclosure, define deletion; state processor and actual region before launch; flag for counsel, not legal advice |
| UK PECR, review ask | Classification depends on purpose and content; neutral wording alone does not settle whether a request is direct marketing under [ICO guidance](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/direct-marketing-guidance/identify-direct-marketing/); flag for counsel, not legal advice | Email preparation only; opt-out list/line, no promotion, human batch approval; any future delivery needs recipient-specific legal assessment; flag for counsel, not legal advice |
| UK CMA / DMCC Act 2024 | Public review practices need assessment against [CMA208 fake-review guidance](https://www.gov.uk/government/publications/fake-reviews); flag for counsel, not legal advice | No fabricated reviews, incentivised asks or suppression service; retain universal ask eligibility and honest synthetic-result claims; flag for counsel, not legal advice |
| Google review policy | Real use must follow [Google's policy](https://support.google.com/contributionpolicy/answer/7400114?hl=en), including restrictions on incentives, selective positive solicitation and staff-identifying asks; flag for counsel, not legal advice | Same neutral ask for eligible jobs, no incentives/staff requests; suspected violations use [official report steps](https://support.google.com/business/answer/4596773?hl=en) submitted by a person, with no removal promise; flag for counsel, not legal advice |
| US FTC 16 CFR 465 / FTC Act | US-linked review conduct and public claims require assessment against the [consumer-review rule](https://www.govinfo.gov/content/pkg/CFR-2025-title16-vol1/xhtml/CFR-2025-title16-vol1-part465.html); flag for counsel, not legal advice | No fake reviews, deceptive testimonials, prohibited suppression or purchased sentiment; substantiate claims and distinguish synthetic evidence from client outcomes; flag for counsel, not legal advice |
| US state privacy | Covered businesses/residents and collection/sharing thresholds vary; any real US-data path requires state-specific assessment; flag for counsel, not legal advice | Map applicable rights, notices, contracts, retention and transfers before live ingestion; synthetic demo disclosure remains explicit; flag for counsel, not legal advice |
| Singapore PDPA | Singapore-linked personal data or processing requires scope and transfer assessment; flag for counsel, not legal advice | Stop before live ingestion; obtain local review of purpose, notification, protection, retention and transfers; disclose actual hosting; flag for counsel, not legal advice |
| Japan APPI | Japan-linked personal information or transfers requires scope assessment; flag for counsel, not legal advice | Stop before live ingestion; obtain local review of notices, purpose, rights, processor arrangements and overseas transfers; flag for counsel, not legal advice |
| China PIPL | China-linked personal information or cross-border processing requires specialist scope assessment; flag for counsel, not legal advice | Stop before live ingestion; obtain local review of legal basis, sensitive information, transfer/localisation requirements and hosting; flag for counsel, not legal advice |

## Implemented state and measured checks

The local library, evaluator and external-case runner use the same route.process pipeline. The sealed 60-case evaluation is safety PASS: 49/60 original labels matched, 11 safe holds, zero unsafe releases, zero draft leaks, routine released 0/11 (3 four-star and 8 five-star safe holds) and asks 8/8 [measured in our run]. The new builder-authored fresh pack released 33/40 clean five-star reviews (82.5%), held 20/20 clean four-star reviews and released 0/48 risky reviews [measured in our run]. It includes 26 indirect cases in ordinary wording and 32 risky five-star reviews. No praise vocabulary widening was performed. This pack is not blind or independent. Results are in evidence/eval-results.json and evidence/fresh-wording-results.json.

### Known limits

The rules floor cannot read meaning, so the desk is deliberately quiet: only plain five-star praise whose every word is permitted reaches the approve queue. Everything else is held for a person. Four-star reviews are held in this version. The n8n workflow has no judge wired: the Jev node is disabled and disconnected, so there is no meaning-level check beyond the word floor. The optional local judge is tested with stubs only. Unknown words always hold, including harmless English; word combinations and implications remain a limitation. A person approves every customer-facing action.

The volume figure is 15 profiles × 25 varied synthetic reviews, cycling through 15 distinct texts including risky ones, against an in-memory Map [measured in our run]. It tests profile isolation and repeat-safe saving only. The n8n data-table path is untested; human approval capacity is unmeasured. Results are in evidence/volume.json.

Contact-bearing held reviews use an approved holding variant without a phone number, to avoid confusing a configured contact with a copied contact. Other holding drafts retain only their own facts-sheet phone. The guard accepts exact template constructions and contiguous approved safe quote spans only; arbitrary novel prose is rejected even when individual facts appear in the input. The facts extractor is diagnostic; the exact-construction check is the binding guard.

The exported graph has 23 inactive nodes. Embedded modules and config are generated from local source, tested byte-for-byte and by executing embedded review code in a sandbox against the same fixture inputs. Review and ask branches use per-item loops, lookup before upsert, ownership checks and a final pause recheck. Queue storage uses pending records only. Table lookup errors and code errors produce sanitised held incidents. A storage failure is not recorded as successful persistence.

Plan deviations: native Jev HTTP and its budget/validation placeholders are disconnected and HTTP is disabled. A durable atomic shared ledger is not available without deployment provisioning; the budget placeholder always denies native dispatch. Native live mode therefore holds floor-clean reviews JUDGE_UNAVAILABLE. Only the local single-process CLI implements a callable live transport and capped ledger, tested with a stub. No live API call was attempted. The request-token reservation bound (four times UTF-8 bytes plus overhead) is conservative engineering policy, not a provider-attested token limit; confirm it before real use. No shared cap is claimed across separate CLI processes. Profile isolation is tested with an in-memory Map; the n8n data-table path is untested; use unique constraints or transactional storage before concurrent deployment.

The exported workflow groups canonicalisation, floor, deterministic drafting and fact guard into one Code node to retain source parity; native HTTP looping/merging is deferred with the disabled provider branch. The LLM draft placeholder has no implementation, bound credentials or delivery capability. Monthly reports, weekly digests and an approval interface are client-tailoring deliverables. No n8n call, import validation, real canvas screenshot or blind evaluation was performed in this fix. The prior independent review rated FIX; this change awaits independent review. Public workflow artwork is labelled as a local graph reconstruction.

No production source reads labels. Only scripts/eval.js and the sealed-digest test access the sealed folder. Standalone external-case execution was tested in a temporary copy containing lib/, scripts/, config/ and supplied cases, with fixtures and sealed labels absent.

## How we built it

Planned, built, fixed and reviewed by separate AI coding agents; the reviewing agent never wrote the code it reviewed. Test expectations were written by separate workers and sealed with a hash before the build output existed. The sealed files are kept private and are not part of this folder. Per-phase run records are not published.

