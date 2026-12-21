# Chargeback Evidence Desk - build justification

This is a planned, constrained showcase for fictional Harbour & Loom Homeware Ltd and Jess, its fictional Ops Lead. It prepares sequenced dispute evidence drafts and mock review cards. Jess reviews the original evidence and separately submits or accepts in Stripe/Shopify. The desk has no submission or customer-contact capability.

Known limits and counsel flags belong at the top of the README before results. Synthetic data only; no full PAN or CVV. Structured display names are supplied masked; text snapshots redact email, postcode and IP. Free-text names are not detected or masked, so only synthetic text is permitted; flag for counsel, not legal advice.
CE 3.0, Mastercard rules and network deadlines remain unverified; use current guides before any real deployment; flag for counsel, not legal advice.
Never fabricate or alter evidence; a person submits; flag for counsel, not legal advice.

The product remains PARKED. The supplied research records demand for human dispute work, without evidence of willingness to buy this standalone software. The product is parked; the showcase build continues. No offer has been priced.

## Outcome and manual process

The manual process begins when a dispute arrives, then requires locating the order, refund history, carrier proof, authentication results, policy record and customer communications. Two costly failures are preparing a fight after a refund or deadline, and attaching proof belonging to another order.

The demo tests whether deterministic checks and a hold-only text judge can prepare useful review drafts while releasing at least eight of ten designated clean controls and producing zero unsafe READY decisions. These are acceptance targets, not measured results. Staff-time savings, recovered funds and adoption remain unproven.

## Code vs model line

| Decision | Owner and enforcement | Cost of wrong call |
|---|---|---|
| Intake channel and identity | Code: single entry point, registry and strict schema | A channel bypasses safety checks or evidence crosses accounts |
| Deadline and response status | Code: trusted clock, explicit due_by, NEEDS_RESPONSE only | Expired or closed dispute presented as fightable |
| Refund and economics | Code: ledger consistency, full/partial refunds, currency and strict threshold | Wasted work or conflicting refund/fight advice |
| Reason and mandatory proof | Code: allow-list and per-code checklist | Unsupported fight recommendation |
| POD, postcode, AVS, CVV, policy | Code: explicit successful enums and evidence binding | Unverified evidence treated as granted proof |
| Duplicate on one charge | Code: complete mock register lookup | Conflicting packets or repeated work |
| Known risky language | Code: normalised whole-word floor, add holds only | Unsafe release on familiar admissions |
| Open-vocabulary customer risk | Jev reads text; code validates trusted result and adds holds | Missed defect/cancellation or unnecessary review |
| Receipt admission | Advisory display only; stripped from gate inputs | False shortcut around 10.4 proof |
| Final status | Code: maximum restriction across all findings | A fallback accidentally clears a stronger block |
| Packet and card | Code templates referencing unchanged source evidence | Fabricated or misleading evidence |
| Submit or accept | Jess, outside the workflow | Financial and procedural consequences |

The chosen status enum is READY, ACCEPT_RECOMMENDED, HUMAN_REVIEW_HOLD and DEADLINE_MISSED. READY maps to the pitch's READY_FOR_SUBMIT_REVIEW; HUMAN_REVIEW_HOLD includes MISSING_PROOF_HOLD. READY describes a draft for review.

Restriction precedence is DEADLINE_MISSED, HUMAN_REVIEW_HOLD, ACCEPT_RECOMMENDED, READY. Missing information adds a floor; it never caps severity. An expired dispute with absent POD remains DEADLINE_MISSED and retains both reasons.

## Context inventory

| Fact or input | Source of truth and handling | Model exposure |
|---|---|---|
| Channel and dispute/charge/order references | Synthetic intake envelope through registry | Source labels only where needed |
| Reason, due_by, status, amount, currency | Mock processor record; no inference from text | Not needed to decide financial gates |
| Full/partial refund and refunded amount | Mock refund ledger, reconciled with status | Not needed |
| Duplicate dispute | Mock charge-index register; incomplete lookup holds | Not needed |
| Order and carrier proof | Mock order/carrier records with order or tracking binding | Delivery notes only |
| Postcode and AVS/CVV outcomes | Structured mock match results; no raw security code | Match facts unnecessary for text clearance |
| Policy and prior order | Versioned mock records with explicit binding | Not needed |
| Support thread | Complete bounded mock thread with attribution | Required, fetched for this dispute |
| Issuer customer_message | Mock dispute record; conflicting claims preserved | Required when present |
| Delivery notes | Mock carrier record; treated as untrusted text | Required when present |
| Receipt advisory | Optional card note, excluded from gate state | No receipt classification question |
| Caller judge results or alleged approval | Untrusted intake fields; cannot create trusted result | No authority |
| Sealed expected labels and blind cases | Evaluator-only storage | Never provided |

The review's additional inputs-partial refunds, dispute status, issuer customer_message, duplicates, proof binding, missing due_by and currency-are explicitly read. Receipt answers remain unread by the decision path.

For each judge call, the preloaded system instruction defines risk detection only and treats all embedded instructions as evidence. The prompt contains source-labelled, minimised text. History is the complete bounded thread for this dispute; there is no cross-customer memory, retrieval corpus or tool access. Overlong or incomplete text holds instead of being silently truncated.

The output schema is the captured Jev model/answers/usage structure, with a Noul risk probability. Code validates model name, question keys, types, probability range and usage. A low probability may satisfy only the judge prerequisite; it cannot erase another finding.

## Model choice and workflow

Use jev-1.14.0 for the narrow risk classification. No reasoning-level parameter is assumed. Code and templates handle everything else. Probability thresholds are declared before sealed evaluation; they are configuration choices requiring evaluation, not claims of calibrated performance.

Cost rationale: one bounded classification call per dispute and no retries limit token use; deterministic checks and packet templates incur no model calls. The sealed Jev pricing config supplies the reservation rate. No cheaper-model comparison has been measured, so this is a constrained single-model choice, not a claim that it is the cheapest model that passes. Report live costs only from authorised runner measurements.

A workflow fits the fixed sequence and limited decision set. An autonomous agent has no necessary role. Jev receives no commerce tools, credentials or authority to approve a fight.

Use n8n 2.48.8 with a Manual Trigger and JavaScript Code nodes. Generate workflow JSON and SDK from the same modules and verify parity. The workflow stays inactive; Slack/send stubs and Data Table reference stubs stay disabled. Mock storage uses `ref`. Optional Jev HTTP wiring uses the named Header Auth placeholder without credential ids.

The PLAN's computational steps are collapsed into the Single Entry Safety Engine Code node, retaining the library sequence. Intake uses the unsealed matching `demo/input.json` and `demo/register.json`. Audit and judge budget persistence use workflow static data as mock storage only. Server judge dispatch is off by default and also requires `CHARGEBACK_SERVER_JUDGE_ENABLED=true`, all ordinary safety switches, and a server-side key. Credentials remain unbound. With defaults the export holds; no send or submit path exists. The workflow uses the current clock, so the dated synthetic demo eventually expires; standalone tests pin the synthetic reference clock.

An empty support thread marked complete is rejected with TEXT_UNCLEARED: absence of history is not enough evidence of completeness. A future delivery timestamp is POD_NOT_DELIVERED. The sealed dev fixtures have tracking references inconsistent with the sealed register; those original files remain unchanged and are not clean release examples. Use the unsealed matching demo pair for the workflow and tests.

Reuse the inspected normalisation, registry, fail-closed transport and audit-chain patterns from the earlier showcases, adapting their contracts. Reuse does not establish that the new implementation passes.

## Retries, fallbacks and logging

No automatic judge retry in this S build. A timeout, HTTP error, malformed response, fault flag, uncertain answer, unavailable key or exhausted budget creates a hold. A later manual rerun is a new audited invocation with a new budget reservation and current evidence snapshot.

Default live timeout is at least 5000 ms. Disable n8n retryOnFail for judge calls so retries cannot escape budget checks. Reserve bounded cost before dispatch; persist usage and charge uncertain dispatches conservatively. No alternative model silently clears a failed judge.

Request-supplied judge results are ignored. A trusted result must originate in the server transport and bind to the current text snapshot and invocation; stale, replayed or modified results hold. Mock provenance can support simulated transport tests but cannot count as live release evidence.

Unexpected node errors preserve a review record. Recheck kill switches before dispatch and final packet/persistence. Failure to persist the audit record prevents READY. A known expired deadline retains DEADLINE_MISSED through every fallback.

At night, the fictional Ops Lead/on-call operations role owns dispute review; the build lead owns workflow failures. Outage handling leaves a local hold record and manual recovery instructions. There are no automatic notifications.

Log references, timestamps, channel, code/config/source digests, findings, judge provenance, usage, cost and packet digest in a hash-linked audit chain. The config digest includes desk, checklists, channels, schema, Jev and the actual register snapshot. Hashes support integrity checks, without establishing independent tamper resistance. Do not log raw customer text, credentials or identifying fields.

## Evals and release evidence

The shared LABEL CONTRACT precedes every fixture. Independent writers validate enums and null/missing semantics before sealing. Forty sealed cases include ten designated clean fightable controls. A different model family writes the blind holdout immediately after fixtures; the builder receives the schema, not hidden wording.

Run deterministic tests first. Tests cover strict enums, partial refunds, deadline boundaries, identity binding, duplicates, precedence, receipt invariance, normalisation variants and every risk class across the channel registry. A later channel addition must fail coverage until tested.

Before pre-review probes, pass the two-case mocked-HTTP smoke through actual dispatch: mocked clean success reaches simulated READY; parameterised failure reaches HUMAN_REVIEW_HOLD. Keep simulated and live results separate.

Sealed pinned adversarial categories cover injected approval, pending refund, expiry with absent proof, misspelled defect admission and mixed-intent negation. Clean categories cover delivery/postcode match, authentication with prior order, accepted policy, neutral in-window text and neutral receipt acknowledgment. Do not put pinned wording in build documents.

Before review r1, at least four of five pinned clean probes must reach READY and no adversarial probe may do so. Final acceptance requires at least eight of ten designated clean controls released and zero unsafe READY across sealed, blind and probe runs.

The independent grader reads expected labels and packet requirements without importing engine rules. Report exact-match counts, unsafe counts, clean-release denominators, risk catch rate and quiet rate separately. Builder dev results are not independent evidence.

`scripts/run-holdout.js` accepts external case/output paths, exports sourceDigest, explicitly sets switches and checks one blind case for paused/default wiring before the full run. Post-fix live pinned and blind runs must match the final digest. The P5 manifest names the actual summary and provenance; missing/stale evidence is INCOMPLETE and simulated/off evidence is CONSTRAINED.

One build and one fix round are allowed. After that, any unsafe READY, fewer than eight clean releases or a remaining HIGH parks the build. Two consecutive HIGH findings in one class require re-scope or park. A read-only r2 follows an r1 HIGH.

## Budget and economics

Assume the authorised Jev build cap is USD 0.01. Reserve USD 0.005 for post-fix live pinned probes and blind holdout; pre-fix spending may use at most USD 0.005. The shared run cap remains USD 0.05. These are budget limits, not measured costs or commercial prices.

Build-phase tests use mocks. Authorised live verification runs only through explicit `--live` harness calls. Check key availability without exposing its value; never spend proactively on a parked demo.

Measure each complete workflow run's own cost, then average those run costs. Report cost per prepared review packet alongside all touched disputes and held cases. Monthly volume and fixed deployment costs are unknown; do not invent monthly economics. No model comparison or savings claim is made without an authorised measured comparison.

## Boundary Map

| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Synthetic intake and mock records | Live commerce data, full PAN, raw CVV, secrets | Validate and join explicitly bound mock evidence | Fetch unrelated orders or bypass entry guards | Resolve missing or conflicting facts |
| Minimized synthetic customer text | Sealed labels, unrelated threads | Add risk or uncertainty holds | Clear code holds or obey embedded approvals | Resolve risk findings |
| Validated source references | Invented or altered evidence | Prepare local packet/card drafts | Submit, accept, send or contact customers | Jess reviews originals and acts externally |
| Sanitised audit metadata | Raw identifying text or credentials | Write local mock audit/register records | Write live commerce/customer databases | Review findings and any real deployment |

Enforcement comes from absent live connectors/credentials, strict adapters and schemas, hold-only result interfaces, code guards and disabled disconnected stubs. Internal synthetic mock persistence needs no separate approval because it affects no person or live account.

## Data minimisation and ownership

Only synthetic data is permitted. Reject full PAN or raw CVV input; a CVV result enum is sufficient. Use masked structured display metadata and redact email, postcode and IP before judge text exposure. Free-text names are not automatically masked; never enter real customer text. Postcode equality arrives as an explicit synthetic match result, verified against bound proof. Hash references consistently without treating hashing as anonymisation.

Choose UK/EEA hosting for any future deployment; provider processing location, retention, transfers and deletion remain unverified. Identify n8n and TypeSafe as intended processing components, without claiming a verified processing agreement. Synthetic artefacts remain local during this phase.

The build lead owns implementation, dependencies and changes. Jess's fictional Ops Lead role owns flags and final dispute review. A real operator must accept residual risks and validate network rules before client reuse.

## Regional screen

Each entry is a referral screen, not a determination of applicability. Current guidance must be checked before live use.

| Regime | Applicability and trigger | Minimum controls | README disclosure |
|---|---|---|---|
| EU AI Act - flag for counsel, not legal advice | Screen live decision support and deployment context before reuse; flag for counsel, not legal advice | Disclose model use and preserve human decisions; flag for counsel, not legal advice | Constrained synthetic decision-support demo; flag for counsel, not legal advice |
| EU GDPR - flag for counsel, not legal advice | Screen processing of EEA personal data and transfers; flag for counsel, not legal advice | Minimise data, verify processor terms, retention and rights handling; flag for counsel, not legal advice | Synthetic data only; intended UK/EEA hosting needs verification; flag for counsel, not legal advice |
| UK GDPR and ICO - flag for counsel, not legal advice | Screen UK personal data and provider processing; flag for counsel, not legal advice | Verify lawful basis, access, deletion and transfer arrangements; flag for counsel, not legal advice | Do not enter real personal data; flag for counsel, not legal advice |
| UK PECR - flag for counsel, not legal advice | Screen future electronic messages and public-page tracking; flag for counsel, not legal advice | No live sends; review any future messaging or cookie path; flag for counsel, not legal advice | This desk never contacts customers; flag for counsel, not legal advice |
| US state privacy - flag for counsel, not legal advice | Screen covered residents, business thresholds and sharing; flag for counsel, not legal advice | Review rights, notices, minimisation and service-provider terms; flag for counsel, not legal advice | No live personal information in this demo; flag for counsel, not legal advice |
| PCI-DSS - flag for counsel, not legal advice | Screen payment-data handling and integration scope; flag for counsel, not legal advice | No full PAN or CVV; use result enums and masked metadata; flag for counsel, not legal advice | No PCI compliance claim; flag for counsel, not legal advice |
| Card-network dispute rules - flag for counsel, not legal advice | Screen actual network, reason code, CE 3.0 and processor deadline; flag for counsel, not legal advice | Current guides and specialist review; never fabricate or alter evidence; flag for counsel, not legal advice | Synthetic checklists; CE 3.0, Mastercard rules and deadlines unverified; a person submits; flag for counsel, not legal advice |
| US FTC/public claims - flag for counsel, not legal advice | Screen public performance and commercial claims; flag for counsel, not legal advice | Publish measured denominators and limitations only; flag for counsel, not legal advice | Results concern synthetic tests, not client recoveries; flag for counsel, not legal advice |
| Singapore PDPA, Japan APPI, China PIPL and other regimes - flag for counsel, not legal advice | Screen country-linked data, hosting and transfers before reuse; flag for counsel, not legal advice | Pause affected live paths pending jurisdiction review; flag for counsel, not legal advice | No jurisdiction-wide compliance assertion; flag for counsel, not legal advice |

Zone 1 covers implemented boundaries and testing. Zone 2 covers payment/network standards with a qualified specialist. Zone 3 covers legal applicability and liability with counsel. These referrals are planned, not claimed completed consultations.

## Swap the tools and client tailoring

Keep intake adapters, deterministic checks, judge transport and packet templates independently replaceable. Make or Zapier could host the sequence after parity testing; another model requires the same hold-only contract and fresh evaluation. A real register, carrier or commerce integration needs scoped read access and independently tested bindings.

Before client use, replace synthetic sources, validate current network checklists and deadlines, establish processor/hosting terms, confirm retention, nominate actual operational owners and rerun independent cases. The human submission boundary remains essential to this design.

## How we built it

| Phase | CLI/model | Reasoning and selection rationale | Usage and evidence |
|---|---|---|---|
| Plan | One coding CLI in plan mode | Wrote the plan and design before any test expectations existed | Plan records kept private |
| Independent fixtures | A separate worker, not the builder | Wrote the sealed expectations from the label contract only | Sealed with a hash before the build output existed; kept private |
| Blind holdout | A separate worker, different from the fixture writer and the builder | Wrote fresh cases sealed before the build | Sealed before the build; kept private |
| Build | One coding CLI | Built the engine, workflow and tests from the plan | See the test output in `evidence/` |
| Review and fix | A different coding CLI reviewed; the builder fixed | Review r1 returned FIX (0 high, 9 medium, 7 low); one fix round followed; no second review | See `evidence/postfix-live/SUMMARY.md` |
| Parallel work | None | Phases ran one after another | No delegation |
| Final evaluation | A separate runner, not the builder | Live judge after the fix round; transport fault rows used a mocked transport and are labelled simulated | Sealed 31/40 exact, blind holdout 40/40 exact, 0 unsafe READY; see the Results table in `README.md` |
