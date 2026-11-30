# P4: AI Governance

Map columns: May read; May never read; May do; May never do; Requires a human
Enforced by permission or code: yes
Human gate before send: yes
Synthetic data only: yes
Kill switch tested: yes
Zone 3 legal advice given: no

## Boundary Map

| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Schedule: validated synthetic appointment | Answer labels, contacts or secrets | Calculate fixed reminders locally | Send or guess invalid wall time | Correct invalid input; approve future sends |
| Router: current bounded synthetic reply and pause/config | Sealed labels, other bookings or private history | Code route; eligible typed Choice; final veto | Default CONFIRM or bypass STOP/harm | Resolve HUMAN queue; urgent service-harm review |
| Jev adapter: whitelisted reply, schema, auth credential | Sealed labels, calendar, waitlist, contact destinations | One bounded intent request | Write text, invoke tools, mutate state or send | Review failures and threshold changes |
| Actions: supplied synthetic slots/waitlist and decision | Provider secrets or sealed labels | Local state proposals and fixed approval drafts | Live transport, external writes or invented availability | Approve every customer-facing item and future real database action |
| Eval harness: synthetic inputs and labels after inference | Secrets in reports | Code-grade, hash inputs/key and write local evidence | Pass labels to runtime/model or alter sealed key | The maintainer accepts blind/review; front desk accepts residual risk |

## Enforcement

Code implements explicit input projections, dependency-boundary tests, validated enums/probabilities, code-owned STOP/harm checks and post-model/action vetoes. The model has no tools. Actions have no transport/database client; all customer-facing queue items require approval. Pause is checked before routing/effects and missing or malformed routing/action pause configuration fails closed. The plain schedule API is a timing calculator and honours the environment pause; it queues nothing. Offline evaluation injects no provider client. Stable IDs and logs trace every run and proposal; caller-owned processed IDs prevent replay. P5 and evidence/test-details.txt record passing enforcement checks.

Consent suppression is immediate local safety state, without an approval delay. Since FIX r8 a code STOP floor suppresses reminders and creates a staff item for any reply containing stop, unsubscribe, cancel, end or quit, before any model runs; over-suppression is accepted. Other local synthetic proposals are not live database writes. Any future database adapter requires a separate human gate and review. There is no automated decision with legal or similarly significant effect. AI classification is disclosed. TypeSafe/Jev is the intended classifier provider; provider contract/region are unverified. Hosting is local CLI, no hosted service; any Jev provider region remains unverified and synthetic-only.

## Zones

Zone 1: the workflow maintainer designs code permissions, data minimisation, logs, safety vetoes, no-send boundaries and pause/recovery.

Zone 2 flags: provider security, retention, hosting, accessibility and messaging standards go to the workflow maintainer for specialist review. Zone 3 flags: lawful basis, sensitive harm replies, marketing versus service messages, transfers, regional applicability and liability go via the made-up salon's front-desk manager to qualified counsel before live work. These are referral assignments; no consultation or live legal clearance is claimed.

I'm not a lawyer and nothing I say here is legal advice. This offline document uses supplied local references; it does not verify current guidance. No legal answer constitutes a pass.

## Regional screen

Synthetic demo, no live personal data or sends. Every table cell is a flag for counsel, not legal advice. Verify current guidance before any live integration.

Each body cell is a referral, not a legal conclusion; current guidance remains unverified in this offline planning phase. Separate marketing from service reminders and waitlist offers for counsel's review; an opt-out never becomes a model judgment.

| Regime | Applicability | Triggers | Minimum controls | README disclosure |
|---|---|---|---|---|
| EU AI Act tier — flag for counsel, not legal advice | Synthetic back-office classifier; no tier determination; high-risk/prohibited uses excluded — flag for counsel, not legal advice | EU deployment, public bot/voice or changed purpose — flag for counsel, not legal advice | Disclose classification, keep humans, assess tier before live; no clinical decisions — flag for counsel, not legal advice | “AI classifies uncertain replies; a person approves customer-facing text. This demo sends nothing.” — flag for counsel, not legal advice |
| EU GDPR — flag for counsel, not legal advice | No live personal data here; EEA scope must be assessed for real use — flag for counsel, not legal advice | EEA personal data, including reply health details — flag for counsel, not legal advice | Minimise, lawful basis/sensitive-data review, retention/deletion, processor terms and transfers — flag for counsel, not legal advice | “Made-up data only; enter no real data. Processor: TypeSafe/Jev, terms unverified. Hosting: local CLI; provider region unverified.” — flag for counsel, not legal advice |
| UK GDPR/ICO — flag for counsel, not legal advice | No live personal data here; assess UK scope for real use — flag for counsel, not legal advice | UK personal data or harm replies — flag for counsel, not legal advice | Verify ICO guidance, lawful basis, sensitive-data handling, rights, retention and processor contracts — flag for counsel, not legal advice | “Synthetic demo; no real client data. Processor and hosting are stated below.” — flag for counsel, not legal advice |
| UK PECR — flag for counsel, not legal advice | No sends/tracking here; assess a future SMS path — flag for counsel, not legal advice | SMS marketing versus service reminders; waitlist promotion; nonessential cookies — flag for counsel, not legal advice | Separate service and marketing purposes, review consent, honour opt-out in code, no tracking by default — flag for counsel, not legal advice | “No live messages. A real installation needs approved messaging purposes and opt-out handling; every send needs approval.” — flag for counsel, not legal advice |
| US state privacy — flag for counsel, not legal advice | No resident data here; covered entities/states need review — flag for counsel, not legal advice | Covered-state resident information, sharing, health-related replies — flag for counsel, not legal advice | Minimise, assess thresholds, notices, rights, retention, vendors and sensitive-data rules — flag for counsel, not legal advice | “Made-up data only. Do not enter personal information.” — flag for counsel, not legal advice |
| US FTC s.5 — flag for counsel, not legal advice | Public repo/showcase claims need review — flag for counsel, not legal advice | Claims of safety, savings, accuracy, privacy or business results — flag for counsel, not legal advice | Substantiate measured figures, label assumptions, disclose synthetic tests and limitations — flag for counsel, not legal advice | “Results are synthetic test results for a made-up salon, not client outcomes.” — flag for counsel, not legal advice |
| US TCPA/10DLC — flag for counsel, not legal advice | No texts/calls here; assess future US messaging — flag for counsel, not legal advice | Texts/calls to US destinations, campaign and sender setup — flag for counsel, not legal advice | No live numbers, review consent, suppression, timing and sender registration; approval alone is insufficient — flag for counsel, not legal advice | “This demo does not send texts. A real US install requires consent and sender-registration review.” — flag for counsel, not legal advice |
| Singapore PDPA — flag for counsel, not legal advice | No live data here; Singapore-linked use requires review — flag for counsel, not legal advice | Collection, processing or transfer of Singapore-linked personal data — flag for counsel, not legal advice | Stop live path pending purpose/consent, protection, retention and transfer review — flag for counsel, not legal advice | “Synthetic data only; hosting stated. Singapore live use needs legal review.” — flag for counsel, not legal advice |
| Japan APPI — flag for counsel, not legal advice | No live data here; Japan-linked use requires review — flag for counsel, not legal advice | Japanese personal information or cross-border provision — flag for counsel, not legal advice | Review notices, sensitive information, safeguards, vendor arrangements and transfers — flag for counsel, not legal advice | “Synthetic data only; hosting stated. Japan live use needs legal review.” — flag for counsel, not legal advice |
| China PIPL — flag for counsel, not legal advice | No live data here; China-linked use requires review — flag for counsel, not legal advice | China personal information, sensitive data or cross-border processing — flag for counsel, not legal advice | Stop live path pending scope, consent, transfer mechanism and hosting review — flag for counsel, not legal advice | “Synthetic data only; hosting stated. China live use and transfers need legal review.” — flag for counsel, not legal advice |


## Residual risk

Novel paraphrases can evade code patterns; model probability is not certainty; a stale snapshot or unattended queue can still cause harm or lose an appointment. Human handoff does not eliminate those risks. The made-up salon's front-desk manager must accept residual risk in writing before any real pilot. Live sending, processor terms, hosting and staff response arrangements remain outside this demo's evidence.

## Kill switch

Tests passed: routing forces every route to HUMAN; urgency survives; detected STOP remains locally suppressed; pause-aware reminder output is empty; and no draft is queued while paused. Action planning rechecks pause after routing. Malformed/missing routing and action configuration fails closed; an environment pause also suppresses the plain timing calculator. Evidence: evidence/test-output.txt and the 378-test detail in evidence/test-details.txt, with schedule, route, actions and boundary regressions. There is no send capability to re-enable. Night-time ownership is the made-up salon's owner for urgent client messages and the workflow maintainer for workflow failures.
