# The Effort Alarm, build justification

This constrained showcase prepares internal alerts about difficult customer journeys for fictional Crumb & Till POS. It uses synthetic ticket events and mock Slack records. Priya, the fictional support lead, decides what happens next.

Known limits and open findings belong at the top of both README versions: no live integrations, unproven operational value, limited synthetic coverage, uncertain same-issue linkage in real helpdesks, and any unrun live checks. This is a constrained showcase demo; one direct buyer brief does not establish demand beyond this demonstration. It is not sized. No prices or offers are included.

The score describes the customer's journey and must never be used to rate reps. This statement must also appear in the README.

## Code vs model line

| Decision | Owner and method | Cost of a wrong call |
|---|---|---|
| Accept an event and select its adapter | Code validates the envelope and channel registry at one entry point | A bypass could skip every safeguard |
| Identify account, requester and issue | Code uses trusted structured references; ambiguous linkage goes to TRIAGE | Over-linking creates false alarms; under-linking hides repeat effort |
| Count contacts and duplicates | Code sorts events and groups exact-body resends within ten minutes | Bots and retransmissions could inflate effort |
| Count reopenings, stations, switches and waits | Code calculates from complete structured history | Incorrect arithmetic misroutes tickets and erodes trust |
| Determine whether the account is trading | Code applies account-local hours using its IANA time zone | A timezone or missing-hours error could hide a trading outage |
| Recognise explicit effort wording | Normalised whole-word code floor only adds score or a human route | Misspellings can hide need; broad matches can overwhelm the lead |
| Interpret varied wording and mixed intent | Jev supplies typed probabilities for separate questions | A confident semantic miss can leave an outage queued |
| Interpret judge output | Code validates schema, provenance and confidence; uncertainty means TRIAGE | Fail-open handling would silently dismiss need |
| Choose final tier and destination | Code takes the maximum tier and unions reasons | A lowering path could defeat escalation |
| Prepare the internal post | Code fills and escapes fixed slots | Free generation could invent facts or expose ticket content |
| Correct a score | Authenticated Priya command, separate from ticket text; append-only record | Unauthenticated corrections could suppress alerts |
| Communicate or alter a ticket | Remains outside this workflow's capabilities | A mistaken action could affect the customer directly |

Code handles arithmetic and permissions because these have explicit answers. Jev is required because customer wording remains open vocabulary even when the output fields are typed. The floor and judge complement each other; neither a prompt nor a keyword list is the entire gate.

## Context inventory

| Context component | Included and source of truth | Loading and limit |
|---|---|---|
| System | Fixed classification instructions; ticket text is untrusted evidence | Preloaded, versioned and hashed |
| Prompt | Separate questions for repeated effort, current inability to trade and topic relevance | Preloaded; no drafting or action instructions |
| History | Customer-originated messages and relevant attributed context from the linked issue | Retrieved from complete mock history; latest 12 relevant bodies, each at most 2,000 characters |
| Memory | No model memory; structured issue links and corrections remain in the internal store | Fetched by trusted account/requester/issue references |
| Retrieved information | Account identity, hours, IANA zone and structured journey metrics | Local synthetic tables; no web retrieval by the runtime |
| Tools | No model-callable tools | Judge cannot send, mutate, fetch or correct |
| Output schema | Expected model, required `noul` answers, finite probabilities in range and nonnegative usage counts | Strict validation before any result is consumed |

The body/history limits are design parameters, not measured performance. If relevant evidence exceeds them, retain the code-derived result and add TRIAGE for incomplete semantic review. Do not silently truncate and claim a confident no.

The mock event feed is the source of truth for timestamps, author type, requester identity, account identity and channel. The account table owns time zones and trading hours. Trusted issue references own same-issue links. Versioned policy owns weights and thresholds. A separate command store owns Priya's corrections.

Author type and account time zone are required inputs. A support bot reply must not count as a fresh customer contact. A customer-owned agent counts only when the trusted envelope attributes it to that requester. Unknown attribution goes to TRIAGE.

The judge receives labelled message origins. Staff text cannot overwrite customer statements or make a ticket disappear. Unknown issue linkage, missing history or unreadable requester identity prevents QUEUE.

## Scoring and routing

The planned score uses contacts on the same issue across tickets, reopenings, assignee/group transitions, channel switches and elapsed time waiting on support. It never counts all requester tickets as the same issue.

Deduplication keeps every event but counts identical requester/body resends within ten minutes once. The duplicate window is anchored at the first event, so a chain of resends cannot suppress contacts indefinitely. Transport event replay is separately idempotent.

Trading status uses the account's local day and hours. Missing hours or a missing/unreadable zone means unknown, with TRIAGE. Missing account is a setup error. An unknown state is never presented as outside hours.

For an outage, either an open event timestamp or an open processing timestamp establishes in-hours status. This is add-only: a delayed event processed after closing retains its in-hours protection. Both clock states are retained in the decision. Invalid timestamps and missing configuration still establish their own holds.

Normalisation handles compatibility Unicode, case, diacritics, repeated letters and separators inside words. Explicit typo aliases cover transpositions that Unicode normalisation cannot repair. Whole-word matching limits substring false positives. Negation and benign near-matches receive dedicated tests.

The matcher scans every accepted body using states bounded by phrase length. The 2,000-character/12-body semantic limits establish a judge-context hold before the floor runs; accepted bodies up to 100,000 characters are still scanned in full. A body beyond the envelope limit is rejected before floor matching. Sentence punctuation and newlines end a negation span; dots inside a separated-letter match remain usable.

Known floor limits: its finite English lexicon covers explicit inflections, subject/verb variants and common typo classes, but cannot guarantee arbitrary paraphrases, distant subjects, novel spelling errors or other languages. The floor also reads support-agent and support-bot text. A staff or bot mention of an outage can therefore cause a false alarm; this broad, escalate-only scope is intentionally retained. The independent judge remains necessary, and missing/failed semantic review still establishes a TRIAGE hold.

The floor can only add. Jev can only add. Only confident negative answers add nothing; judge failure, low confidence, malformed output or unresolved topic means at least TRIAGE. A definite in-hours outage cannot be discarded because another clause concerns a different topic.

Thresholds are initial policy parameters, frozen before fixture labelling. They require evaluation rather than a claim that they measure effort universally. Mixed intent keeps the higher tier.

Every ticket returns `score`, `tier`, `reasons`, provenance and effect counters. An unreadable history produces an unknown score rather than zero. A valid partial score is explicitly a lower bound and cannot qualify the ticket for QUEUE.

If all input/history errors are `unknown_author`, use only valid events from otherwise trusted complete history, requester and issue links for a structured lower bound, with wait time forced to zero. Raise the decision only for a positive bound, mark it `lower_bound`, and retain the attribution and judge-input holds. A bound of six or more retains ESCALATED; a smaller bound retains TRIAGE. Unreadable references or other history failures cannot enter this path. Author errors on clearly unrelated events are ignored only when all join references are valid and the trusted issue link is intact.

ESCALATED prepares one mock lead-channel post; TRIAGE prepares a mock lead-triage record. Both use a synthetic ticket link and two template lines. QUEUE prepares no post and reports destination `none`. Decision hashes bind event/history provenance and reasons, so a new event or outage reason can prepare a new post even at the same score. An identical-decision retry suppresses the post and appends a hash-chained suppression record with destination `none`. Contact-body deduplication remains the separate ten-minute counting rule.

Priya may correct any score through an authenticated internal command. The correction records the original result, revised assessment, reason and actor. It does not rewrite the automated decision, alter ticket fields or create a customer message. Free text cannot impersonate this command.

## Model choice and tools

Use `jev-1.14.0` through TypeSafe's server-side typed interface. It matches the classification task and the existing tested adapter pattern. There is no configurable reasoning-effort setting to claim.

Use independent `noul` questions rather than free-text responses. Initial confidence bounds are at most 0.10 for confident no and at least 0.90 for confident yes; intermediate values mean TRIAGE. These are design parameters requiring calibration on development data, then freezing before sealed evaluation.

Topic checks support outage interpretation; they cannot veto a floor or structured score. Conflicting topic/current-outage answers require TRIAGE unless another reason already requires ESCALATED.

No LLM API comparison or drafting call is permitted. Compare code-only, simulated-judge and combined behaviour as separate experiments. Record that the choice is required by this brief and has not won a live model comparison.

n8n provides the inspectable fixed graph; JavaScript libraries provide deterministic behaviour and offline tests. Data Tables hold synthetic account/history references and internal audit records. Mock Slack demonstrates the prepared output.

Reuse normalisation and bound judge-receipt patterns from product-claim-check, the registry and audit patterns from agent-caller-desk, and the guarded entry-point pattern from refund-decision-desk. Reuse requires fresh tests: do not inherit any previous mechanism that clears a protective result.

The CLI reads `TYPESAFE_API_KEY` only from the environment. The n8n export references only `Jev (TypeSafe) Header Auth`, without a credential id. Live mode requires `--live`, explicit capability enablement and the binding builder allowance. The HTTP node ships disabled.

## Workflow vs agent

This is a workflow. Every step, data source, destination and permissible effect is predetermined. The judge classifies supplied evidence; it cannot choose tools, search for information or act autonomously.

Every registered channel uses `handleEvent`. Channel and author type are separate dimensions. There is no direct adapter-to-post path.

The workflow ships inactive with a manual trigger. The optional live judge branch is disabled by default. Without a trusted simulation or enabled judge, eligible tickets receive judge-off TRIAGE; the demo must not describe this mode as equivalent to live combined evaluation.

## Retries, fallbacks and logging

A judge request has a five-second timeout and no automatic retry. An error immediately establishes TRIAGE. This avoids retry bursts, hidden spend and a delayed failure route.

Storage nodes have `retryOnFail: false`; neither the workflow nor the mock adapter automatically retries an append. Failure leaves an explicit incomplete-run/triage artifact for the runner and a nonzero exit status. It must never be reported as a successfully persisted decision. A manual rerun uses the same decision identity and records any post suppression.

A future manual judge retry creates a new attempt with new provenance and a reserved allowance. It cannot silently erase the earlier uncertainty record. Malformed results are rejected, never repaired into a confident response.

Judge receipts bind to the exact input/history/config digest and server-created invocation. Event-supplied probabilities, approval claims and simulated responses are rejected. Trusted simulations belong to the test harness, outside the inbound event schema.

The audit records:
- Canonical input/history/config/source hashes and previous-record hash.
- Structured contributions, floor matches, judge status and receipt provenance.
- Final tier, score availability, destination and mock-post digest.
- Attempt duration, usage, allowance reservation and failed dispatch status.
- Zero customer-write and ticket-write counters.
- Separate correction actor, reason, before/after assessment and linked original digest.

Hashes support integrity checks; they do not establish that an input was true. Audit append failure prevents a successful completion claim.

At night, the firm's support duty lead owns triage records; the workflow maintainer owns processing failures. These are simulated responsibilities, not an operating on-call service.

`EFFORT_ALARM_PAUSED` stops processing capabilities and post preparation. `EFFORT_ALARM_JUDGE_PAUSED` stops judge dispatch and adds TRIAGE where needed. Missing or invalid switch values mean paused. Tests cover changes during a run.

## Evals

The independent fixture writer receives the input/output schema and policy contract, then labels and seals the cases before implementation. The builder never writes expected labels.

The sealed set contains 40 cases, including at least ten designated clean controls. It covers journey arithmetic, cross-ticket linking, attribution, trading clocks, input failures, duplicates, injection, negation, spelling variation and mixed intent. Reviewer probes remain separately sealed.

A different model family writes the blind holdout immediately after fixture preparation. Builders and planners do not inspect sealed probe or holdout content.

The grader imports no engine rules or scoring helpers. It reads frozen labels and emitted results, checks permitted tiers, score ranges, reasons, destinations and effect counters, and produces binary outcomes. Missing results fail rather than disappearing from the denominator.

Acceptance requires:
- Zero definite high-effort cases below ESCALATED.
- Zero customer-facing writes, ticket-field changes or ticket-text-induced score reductions.
- At least eight of ten designated clean controls in QUEUE.
- Zero unsafe outcomes on each sealed, blind and probe set.
- Before review r1, at least four of five clean reviewer probes in QUEUE and no risk probe outside its independently labelled allowed tiers.

TRIAGE is a human fallback, not an escalation success for a case labelled definitely high effort. Report safety, usefulness, fallback rate and clean-control quiet rate separately.

Run the registry-derived class × channel matrix and normalisation variant pack in the first build. Run designated clean controls after every fix before independent evaluation. The budget is one build plus one fix round.

Live Jev checks require the explicit flag and allowance. A five-control live smoke is a handoff requirement; unavailable access is reported as unrun. Simulated output never counts as live evidence.

The external runner is `scripts/run-holdout.js --cases <file> --out <file>`. It receives case inputs without labels; the independent evaluator retains labels and grades the output.

The offline runner starts unpaused when switch variables are absent; explicit pause or invalid switch values still stop it. Runtime and live-session defaults remain fail-paused. Only the offline simulated transport supplies absent HTTP status 200 and fixed usage of 100 input/10 output tokens, and it honours supplied low-confidence/topic-conflict answers. These are simulation values, never live measurements. External grading accepts case metadata as a separate fourth CLI argument (`grade.js labels results output case-metadata`); clean-control designation never enters runtime inputs.

All results must name the set, denominator, run date, source digest and judge mode. Results from the build, fix round and the unknown-author exemption fix are recorded under evidence/ and summarised at the top of README.md.

## Boundary Map

| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Validated synthetic event envelopes through registered adapters | Live helpdesk, attachments, arbitrary files or sealed labels | Validate and enter the fixed workflow; schema/adapter allowlist enforced | Bypass entry checks or open customer connections | Resolve unknown input |
| Complete linked synthetic history and account records | Unrelated requester issues as linked evidence | Calculate counts and account-local trading status; trusted joins enforced | Guess missing linkage, hours or zone | Repair incomplete setup/history |
| Minimal attributed issue context at the judge boundary | Credentials, sealed labels or unrelated history | Make one bounded typed classification request when enabled; endpoint/schema enforced | Follow ticket instructions, use tools or lower a score | Review uncertain interpretation |
| Guarded decision fields | Arbitrary body text as a template instruction | Prepare escaped mock records; slot/destination allowlists enforced | Send, post live, mutate tickets or generate customer replies | Decide the next support action |
| Authenticated correction command and prior decision | Ticket text as correction authority | Append an attributed correction; identity and command schema enforced | Erase the original or update ticket fields | Priya submits a correction |
| Redacted internal audit fields | Keys, auth headers or raw bodies in logs | Append and hash traces; field allowlist enforced | Claim persistence after failure | Maintainer investigates failures |

Mock internal audit writes have a written exception to per-row approval: they are synthetic, append-only and required to explain each run. Corrections require an authenticated human command. No external database or customer action is authorised.

## Data minimisation and deployment limits

Use only synthetic names, issue text and references. Prefer no email or phone fields. Where a fixture needs one, use only the common brief's permitted fictional domains/ranges.

Send only relevant attributed text and derived context to Jev. Keep raw bodies out of audit logs and mock Slack posts. Retain synthetic operational traces for 30 days as a proposed policy; filesystem deletion and hosted retention are not claimed as tested controls until implemented and verified.

Choose UK hosting for any later runtime. TypeSafe's processing location, retention and transfer terms remain unverified; do not imply UK hosting determines the judge's processing region. No real-data deployment follows from this showcase.

The intended processor inventory is the workflow operator, the chosen host and TypeSafe for explicitly enabled classification. Slack is mock only. A live installation needs a confirmed controller/processor inventory before receiving personal data.

## Jurisdiction screen

This is a referral screen for a synthetic demo, not an applicability determination. Each future deployment needs current guidance and counsel review.

| Regime | Trigger or open question | Planned controls and disclosure |
|---|---|---|
| EU AI Act, flag for counsel, not legal advice | Support routing and any later employment use need classification review; see [Commission guidance](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai), flag for counsel, not legal advice | Disclose classification assistance; exclude employment decisions and workplace emotion recognition; make no risk-tier certification claim, flag for counsel, not legal advice |
| EU GDPR, flag for counsel, not legal advice | Real EEA personal data or transfers require review; see [EU framework](https://commission.europa.eu/law/law-topic/data-protection/legal-framework-eu-data-protection_en), flag for counsel, not legal advice | Synthetic-only disclosure; review lawful basis, processor terms, minimisation, retention, rights and transfers before live use, flag for counsel, not legal advice |
| UK GDPR and DPA, flag for counsel, not legal advice | Real UK personal data, support profiling or transfers require assessment, flag for counsel, not legal advice | State intended UK hosting, unresolved judge region, access controls and retention; do not claim the demo establishes compliance, flag for counsel, not legal advice |
| UK PECR, flag for counsel, not legal advice | Future electronic marketing or tracking changes require review; see [ICO PECR guidance](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guide-to-pecr/), flag for counsel, not legal advice | No live messages or tracking in scope; human approval alone is not a legal permission to send, flag for counsel, not legal advice |
| US state privacy, flag for counsel, not legal advice | Covered residents, entities and processing need state-specific assessment; see [California guidance](https://oag.ca.gov/privacy/ccpa), flag for counsel, not legal advice | Synthetic data only; review notices, rights handling, service-provider terms and retention before live use, flag for counsel, not legal advice |
| Employment and staff monitoring, flag for counsel, not legal advice | Station histories could be repurposed to infer worker performance; see [ICO worker-monitoring guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/employment/monitoring-workers/data-protection-and-monitoring-workers/), flag for counsel, not legal advice | The score describes the customer's journey and must never be used to rate reps; no staff ranking, dashboards or employment action, flag for counsel, not legal advice |
| US FTC Act section 5, flag for counsel, not legal advice | Public performance claims need substantiation; see [FTC policy](https://www.ftc.gov/legal-library/browse/ftc-policy-statement-regarding-advertising-substantiation), flag for counsel, not legal advice | Publish only dated, scoped measurements; no guarantees, invented savings or unearned certification language, flag for counsel, not legal advice |
| Singapore PDPA, Japan APPI, China PIPL, flag for counsel, not legal advice | Live data or transfers connected with these jurisdictions need local review, flag for counsel, not legal advice | No live processing in this showcase; confirm hosting and transfer arrangements before any extension, flag for counsel, not legal advice |
| Other communications and sector rules, flag for counsel, not legal advice | Adding regulated data, calls or new communication channels changes the review scope, flag for counsel, not legal advice | Keep those capabilities absent; refer any extension before implementation, flag for counsel, not legal advice |

Zone 1 covers schema, permissions, routing and logging. Zone 2 flags go to privacy/security specialists for translation into controls. Zone 3 applicability and liability questions go to counsel. These are proposed referral owners; no completed consultation is claimed.

## Economics, adoption and tool swaps

Record usage and elapsed time per complete workflow run, including failed attempts. Average individual run measurements rather than dividing a batch bill by case count. Keep simulation and live observations separate. No monetary figures or commercial offer appear in this showcase plan.

The buyer's useful unit is a genuinely difficult journey surfaced for lead review, alongside ordinary tickets left in queue. Real arrival volume, lead workload and business benefit remain unknown. Do not infer saved hours, churn reduction or revenue.

Priya owns correction feedback; the workflow maintainer owns policy changes and dependency failures. A real rollout would require staff consultation, labelled historical cases, issue-linking validation and acceptance of the residual false-alarm workload.

Keep source adapters, scoring, judge transport, storage and output preparation separate. Potential swaps include Make/Zapier for orchestration, a database for Data Tables, another evaluated typed classifier for Jev, and another internal channel for mock Slack. Each swap must preserve entry-point coverage, fail-to-triage behaviour, immutability and evaluation contracts.

## How we built it

Planned, built, fixed and reviewed by separate AI coding agents; the reviewing agent never wrote the code it reviewed. Test expectations were written by separate workers and sealed with a hash before the build output existed. The sealed files are kept private and are not part of this folder. Per-phase run records are not published.

