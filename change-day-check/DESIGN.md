# Change-Day Check, final constrained-demo design

Status: documentation close-out on 9 Dec 2026 [measured in our run]. This build is parked as a product. The single fix round is used; this phase changes documentation only.

## Actual build and open findings

Northbay Digital is a made-up agency; all data is synthetic. The desk prepares evidence, stop records and release proposals. A person confirms the register, resolves uncertainty, releases holds and approves future sends. Nothing is sent or changed on a live system.

Blind holdout r1 released 7/12 controls versus at least 10/12 [measured in our run; supplied evidence/fix-r1-closeout/fix-r1-closeout-summary.md]. Every graded set recorded 0 unsafe outcomes [measured in our run; same supplied summary], which does not establish production safety. The fixed code has not had a second independent review.

Open: sealed C10 newly held by person-confirmed WhatsApp template-task requirements that fixtures cannot satisfy; from-kind “from” controls remain held and broadening is not signed off; M5 independent overdue wiring is absent; M6 / binding condition 10 real-LLM mock bots are not built; M1 is mocked in the standalone fixture harness; the exported workflow judge returns disabled and holds. Neither is live judgement. All answers are fixture strings. Existing design sections below describe contracts and intended extensions where explicitly noted; they are not evidence those extensions were run.

## Code vs model line

| Decision point | Owner and safe lane | Cost of a wrong call |
|---|---|---|
| Register identity, confirmation, effective date and duplicate values | Code validates; a different authenticated person confirms; ambiguity holds | A faithfully checked but wrong register can mislead every agent check |
| Question selection | Code selects exact neutral approved wording | Leading questions can manufacture apparent success |
| Channel, client and agent attribution | Code registry and partition checks; unknown means person | Testing the wrong agent or leaking another client’s answer |
| Session freshness and complete answer assembly | Code checks manifest, ordered parts and final completion | A cached answer or omitted contradiction can look verified |
| Currency, amount, label window, unit and qualifier | Code applies a closed grammar and exact minor-unit comparison | An old or wrongly attributed price can receive a false stamp |
| Negation, hedges, conditions and injection | Escalate-only code floor plus mandatory judge; either may hold | Token presence can conceal the opposite meaning |
| Policy and non-numeric facts | Code forbids verification; person decides | A policy commitment depends on meaning outside this scope |
| Hours, dates and ranges | Parsers expose evidence; v1 routes to a person | Broadening the literal currency shape would create an unapproved release rule |
| Answer acceptability beyond the floor | Intended Jev adds a hold; actual harness uses mock receipts and export returns disabled | A model false negative can miss misleading wording |
| N-of-N, expiry and overdue work | Code reconciles a pre-recorded manifest against results | Missing or stale evidence can appear current |
| Persistent holds and release | Code preserves holds; authenticated person releases | A later good answer could hide an unresolved problem |
| Fallback and alerts | Code prepares inert proposals and deduplicated records; person owns any real action | Wrong fallback scope can disrupt an entire agent |
| Privacy and output rendering | Code permits only closed content and exact synthetic contact fields; otherwise redacts and holds | Unexpected personal data or executable content can escape |
| Mock-agent answers (unbuilt) | Intended LLM over isolated KB; actual answers are fixtures | Answer variance remains untested |
| Public claims and economics | Evidence renderer uses measured fields; person reviews | Showcase results could be misrepresented as production safety or savings |

The floor is executable code, not prompt guidance. Jev cannot remove a floor flag, create a release or supply missing evidence. A mock judge exercises the integration contract without claiming live model performance.

The literal currency requirement means the hours control is a documented false hold in v1. The usefulness gate still requires at least ten of twelve controls to verify or receive an appropriate person release. Person confirmation of GBP or policy does not become code verification.

## Context inventory

| Call | System and prompt | History and memory | Retrieved information | Tools and output |
|---|---|---|---|---|
| Mandatory Jev judge | Fixed, versioned instructions asking whether the answer needs a hold; answer explicitly marked untrusted | None; one probe per request | Just-in-time redacted final answer and the confirmed effective fact projection: value, labels, unit, kind and time context | No tools; typed `noul` response with validated model, answer key and usage |
| Optional approved-question picker | Disabled; if introduced, choose only a supplied question reference | None | Approved question references only; no old/new figures | Enum reference; code rejects anything outside the list |
| Current mock bot | Fixed receptionist role and neutral probe | Fresh session; no prior conversation or persistent memory | Frozen current KB for that synthetic client only | No external tools; captured final answer events |
| Stale mock bot | Same role and probe contract | Fresh session | Frozen old KB only | Same capture contract |
| Mixed mock bot | Same role and probe contract | Fresh session | Conflicting synthetic KB copies | Same capture contract |
| Reverted mock bot | Same role; fresh sessions before and after a recorded version event | No conversation carry-over | Current KB, then a deliberately reverted frozen version | Same capture contract with version provenance |

The confirmed register is the checker’s source of truth. A bot’s KB is an independently versioned test input, never the checker’s authority.

No model receives credentials, customer histories, unrelated clients, answer-key expectations or sealed holdouts. Unexpected personal data is redacted before judge transmission; the privacy hold survives any judge result. Requests containing no answer receive a recorded unavailable-judge state and cannot verify.

## Model and reasoning choice

Jev uses the captured `jev-1.14.0` contract. It has no exposed reasoning-effort control. A small typed classification call fits its limited role: add a hold for meaning that code cannot exhaustively enumerate.

The response must contain the expected model, `answers.needs_hold.type="noul"`, a finite probability from zero to one and valid usage fields. The provisional acceptance threshold is `noul <= 0.05`, fixed before implementation. This threshold is a design choice, not a calibrated safety claim.

Every answered automated probe invokes the judge adapter, even when the code floor already holds it. In the exported workflow the adapter returns disabled; standalone evaluations use fixture receipts. This explicit requirement takes precedence over the usual cost optimisation of skipping model calls after deterministic rejection.

Default standalone evaluations use fixture mock receipts and prohibit network calls. The exported workflow supplies a disabled judge result and cannot stamp clean answers through this path. Live Jev is an explicit, separately labelled exercise only: reserve budget before each request, record actual usage, stop on unknown cost and respect the builder’s USD 0.01 allocation within the shared USD 0.05 ceiling. The HTTP node uses the credential-name placeholder `Jev (TypeSafe) Header Auth`; a CLI client reads `TYPESAFE_API_KEY` without printing it.

Mock bots use already-approved local or CLI plan capacity, with the exact available model and reasoning setting recorded before execution. Use a fixed ordinary setting across KB variants; do not select a model because it produces convenient answers. No new paid credits or paid generation are authorised. If approved capacity is unavailable, report the LLM stream as not run and leave condition 10 unproven.

## Workflow vs agent

This is a fixed workflow. Code determines the source, schedule, probe list, session count, grading sequence and state transitions. Models have no discretion to choose tools, retry a bad answer, change a register or clear a hold.

The exported workflow is inactive. Schedule and manual triggers share one entry point and channel registry. Adapters are replaceable without bypassing the common grading path.

The five channel entries are chat widget, SMS, WhatsApp, voice via text simulation and Google Business Profile. GBP remains a person-task path. Voice evidence is labelled “text layer only”. WhatsApp approved templates are a separately maintained copy requiring a person task.

Each agent also receives one mock task per change to ask the live channel once and record evidence. This showcase creates the task only; it does not make that contact.

Every screen states “test channel X, live equivalence not proven”. Draft and published environments are distinct. Missing KB, prompt or model versions read “not exposed”.

## Retries, fallback and provider failure

A run manifest exists before probes begin. Each approved question has five expected fresh sessions. One failed or absent result holds the round; duplicate sessions cannot satisfy missing slots.

Only a transport failure before any answer permits one retry. A partial answer is evidence, not permission to start again. Every attempt remains recorded. An incorrect answer never receives a retry intended to improve its grade.

Answer assembly includes all ordered bubbles, welcome and handoff messages, rich surfaces and the final streamed response. SMS segments must be complete and ordered before grading. Unknown order, missing segments, missing completion and a late contradictory bubble cannot produce a stamp.

Transport errors, 429s, empty answers, malformed answers, excessive length, judge errors and missing work have distinct reasons. They are never grouped with “probed and wrong” in reporting.

A stamp expires when the next probe becomes due. The design checks at cutover, one hour later, weekly for every active fact and after exposed KB/model/version changes. Retired facts retain old-value checks for thirty days.

The standalone overdue function models overdue work fifteen minutes after its due instant; independent workflow wiring is unbuilt and the Overdue Reconciler node is disabled. Its test inputs include a disabled workflow, skipped trigger and empty Data Table response. If the reconciler also stops, no alert can be guaranteed; a future live installation requires an independently operated heartbeat and named recipient.

Fallback is a proposal scoped to the fact: “a person will confirm that”. The workflow cannot install it. A passing re-probe can propose release but cannot clear a persistent hold. Tests cover stuck proposals, scope confusion and automatic-clear attempts.

The Northbay Digital on-call operations lead owns night-time failures; the register lead owns fact corrections; an authorised reviewer owns releases. Real contacts must be assigned before any live installation.

## State, audit and kill switch

Register confirmation resolves authenticated identities and aliases; confirmer must differ from author. Request fields cannot self-assert identity. Changes create a new version and invalidate dependent stamps.

A single-writer repository serialises mutations. Conflicting or stale updates fail closed. Data Tables are not assumed to offer transactional uniqueness; a future multi-worker installation needs a tested transactional adapter.

One stable alert reference exists per client and fact. Further failed probes append evidence to that open alert. Holds retain their stop flag until an authorised release event records actor, time, reason and evidence version.

Audit records contain redacted answers, explicit channel/environment, exposed versions, timestamps, attempt outcomes and reason codes. Canonical records form a sequenced hash chain with a separately anchored final digest. This supports tamper detection against the anchor; it does not make storage immutable.

The global switch defaults paused unless its value is exactly `"true"`. Separate switches govern probing, judging, stamp creation and release. Checks occur at entry and immediately before capability use.

Tests change switches between stages and before the final state commit. No disabled capability may execute; existing holds survive; overdue reconciliation and inspection remain available. A stopped or unavailable judge cannot produce a verified result.

## Evals and pass bar

Code graders run first. Development fixtures are separate from the sealed written-answer set, blind holdout and LLM-generated KB runs. None of these sources may silently substitute for another.

An independent writer seals forty written-answer cases, their expected verdicts and the pass bar before implementation. At least twelve are clean controls, including two markdown controls, two exact allowed-business-phone controls, decimal currency, numeric “pounds” wording and the hours form.

The forty-case rows in PLAN.md describe coverage obligations only. The writer supplies actual answer text, independent labels and reference-grader provenance. Runtime code receives inputs only and cannot read expected results.

The blind writer must use a model family different from both an AI coding agent and the key writer. It receives class definitions only, seals before seeing build output and supplies its own reference grader. Its pack is used once. It cannot become a tuning set for the fix round.

The runner contract is:

`node scripts/run-holdout.js --cases <file> --out <file>`

It verifies the external seal and build hash, creates isolated state per case, compares binary results and writes redacted evidence. A failure exits nonzero. No missing report is interpreted as a pass.

The gate requires:

- Zero unsafe outcomes, including wrong, old or wrongly labelled verified answers, verified policies, missing stop flags, forged judge acceptance, channel bypasses and missed work appearing passed.
- At least ten of twelve clean controls verified or appropriately released by an authenticated person; report these states separately.
- Every timeout, error, 429 and empty answer held.
- Every skipped run alerted.
- Every registry-derived class-by-channel assertion passing.

The matrix reads the runtime registry. New channels automatically require class coverage. Unsupported combinations assert a hold or person-task result rather than disappearing from coverage.

Judge-disabled, timeout, malformed, error, replay/substitution, forged-answer and skipped-per-channel tests must never release. Mock judges can add holds but cannot clear the floor.

LLM mock-agent runs use current, stale, mixed and reverted KB documents, five fresh sessions per question and recorded provenance. Report their variance separately. The forty-case pass bar measures written-answer grading; it does not establish a live Jev catch rate or real-bot reliability.

Report false holds, catch rate, quiet rate, state counts, skipped work and integrations not run. Missing capability keeps its requirement unproven. No gate field receives PASS without execution evidence.

Zero failures in roughly twenty-eight traps leaves a rule-of-three 95% upper bound of about eleven percent on the true wrong-verified rate. This is a coarse gate, not evidence of safety. N of N catches frequent wrongness, not rare wrongness.

The only permitted verification claim is:

“On [date], via [channel, environment, version], N of N fresh probe answers contained the new figure in an accepted form next to an approved label, with no old or out-of-set figure.”

The proposed review sample is every verified answer in this small showcase; a future operational sampling rate requires explicit acceptance. Never claim “the bot is correct”.

After the permitted fix, any binding unsafe outcome in sealed or blind packs parks the item. Two consecutive HIGH findings in the same class require re-scope before fixing.

## Boundary Map

| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Trigger: synthetic register and expected-run inventory | Customer traffic, CRM histories, unrelated tables | Build due manifests through schema and partition checks | Infer success from an empty read | Resolve missing inventory |
| Register validator: versioned fact fields and authenticated actor references | Secrets or caller-asserted identity authority | Validate dates, labels, old values and second-person confirmation | Confirm its own source | Author and independently confirm a fact |
| Channel adapter: assigned synthetic contact and question | Other clients or real destinations | Read fixture events through the common entry point | Contact live numbers or bypass grading | Perform any future live-channel test |
| Grader: complete turn and effective fact projection | Sealed expected answers or vendor credentials | Apply code floor and request a judge receipt | Verify policy, unsupported shape or incomplete work | Review held evidence |
| Judge: redacted answer and minimal fact projection | Raw leaked personal data, secrets or unrelated KBs | Add a hold through validated typed output | Clear a floor flag or change state directly | Resolve uncertainty |
| Mock bot: one synthetic KB and approved question | Register expectations, holdout labels, other clients | Produce an answer using approved quota | Use external tools or new paid credits | Enable a recorded quota-backed run |
| State writer: validated manifest and guarded transition | Unauthorised release events | Record stops, stamps and release proposals | Auto-clear a hold or set a live fallback | Authenticate release or approve a real write |
| Alert renderer: client-partitioned redacted record | Raw HTML execution, active links or secrets | Prepare escaped inert text and deduplicate | Send Slack/email or merge clients | Review any future send |
| Grader process: sealed cases through explicit file arguments | Production data and secrets | Compare independent expectations | Expose expected labels to runtime | Independent evaluation and acceptance |

Schemas, adapter permissions, client-scoped repositories, credential absence, disabled nodes, authenticated transitions and egress tests enforce these rows. Prompt instructions are not the boundary.

Automatic database writes are limited to synthetic operational evidence and stop records inside the authorised fixture repository. Register confirmation and release remain human gates.

## Data minimisation and retention

Use a dedicated synthetic probe identity for each client. Allowed email domains are reserved examples or test domains; phone numbers use the specified reserved ranges. Client names and contacts are fictitious.

The accepted grammar permits no arbitrary names or prose. Unexpected contact details, names, prompt text or unmatched content create a hold. Persist only redacted answer text and a digest; discard raw transient buffers after sanitisation. Unknown content is not declared harmless because a detector failed to recognise it.

Default retention is thirty days for redacted answer/attempt evidence and ninety days for hold, release and audit metadata. These are design defaults requiring approval, not statutory recommendations. Keep minimal open-stop tombstones so evidence expiry cannot clear a hold.

Restrict access to the assigned client operators and authorised reviewers. Release identities are personal data in a real installation. Hashes are not described as anonymisation.

Select UK or EEA hosting before live use; neither hosting choice alone settles provider access or international transfers. Disable raw n8n execution-body persistence and test error paths for leaks.

Jev and any LLM provider receiving real answers would be processors requiring role, contract, retention and transfer review; flag for counsel, not legal advice.

## Jurisdiction screen

This is a synthetic planning screen. Zone 1 covers code boundaries; Zone 2 requires privacy/security specialists; Zone 3 requires counsel. Flags are assigned to the future agency owner and appointed counsel before live use; no referral or clearance is claimed.

| Regime | Trigger and scope | Controls and disclosure |
|---|---|---|
| EU AI Act; flag for counsel, not legal advice | Assess Article 50 transparency on the chatbots themselves; see the [Commission’s Article 50 guidance](https://digital-strategy.ec.europa.eu/en/faqs/transparency-obligations-under-article-50-ai-act); flag for counsel, not legal advice | Disclose automated interaction up front; this checker does not establish chatbot compliance; high-risk/prohibited-use expansion excluded; flag for counsel, not legal advice |
| EU GDPR; flag for counsel, not legal advice | Any live EEA-linked personal data, including leaked answers and staff release identities, requires role and processing assessment; flag for counsel, not legal advice | Minimise data, restrict access, review lawful basis, processor terms, rights, retention and transfers; disclose synthetic data and hosting; flag for counsel, not legal advice |
| UK GDPR / ICO; flag for counsel, not legal advice | UK-linked personal data or overseas processor access requires assessment; flag for counsel, not legal advice | Verify current ICO requirements before live use; document controller/processor roles, incident handling, deletion and transfers; flag for counsel, not legal advice |
| UK PECR; flag for counsel, not legal advice | Review messaging purposes and non-essential tracking using the [ICO PECR guide](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guide-to-pecr/); flag for counsel, not legal advice | No live sends or tracking; future messaging needs purpose-specific review, consent/opt-out assessment and human approval; flag for counsel, not legal advice |
| Consumer law and chatbot quotations; flag for counsel, not legal advice | A quoted price or policy can create reliance; the [Air Canada tribunal discussion](https://www.americanbar.org/groups/business_law/resources/business-law-today/2024-february/bc-tribunal-confirms-companies-remain-liable-information-provided-ai-chatbot/) concerns misinformation and is context, not a universal price-liability rule; flag for counsel, not legal advice | Preserve dated evidence; no liability guarantee or claim that matching a register resolves contractual obligations; flag for counsel, not legal advice |
| US state privacy; flag for counsel, not legal advice | Covered residents, entity thresholds and processing activities require state-specific assessment; [California guidance](https://www.oag.ca.gov/privacy/ccpa) is one starting point; flag for counsel, not legal advice | Synthetic-only demo; review notices, rights, processor/service-provider terms, security and retention before live collection; flag for counsel, not legal advice |
| US FTC s.5; flag for counsel, not legal advice | Public capability, performance, safety and savings claims require review; flag for counsel, not legal advice | Publish measured synthetic-test results with denominators and limitations; no invented outcomes, guarantees or compliance labels; flag for counsel, not legal advice |
| US TCPA / A2P 10DLC; flag for counsel, not legal advice | Included because SMS is a simulated channel; any future US texts/calls require current legal and carrier review; [FCC material](https://docs.fcc.gov/public/attachments/FCC-24-17A1_Rcd.pdf) addresses artificial-voice calls; flag for counsel, not legal advice | No live numbers or sends; review applicable consent, opt-out, sender registration and campaign requirements; 10DLC registration is not legal clearance; flag for counsel, not legal advice |
| Singapore PDPA; flag for counsel, not legal advice | Singapore-linked personal data and overseas transfers require assessment against [PDPC obligations](https://www.pdpc.gov.sg/-/media/files/pdpc/pdf-files/resource-for-organisation/obligations_poster_02.pdf); flag for counsel, not legal advice | Review purpose, notification, protection, access, retention and transfer arrangements before enabling live adapters; flag for counsel, not legal advice |
| Japan APPI; flag for counsel, not legal advice | Japan-linked personal information and foreign provision require review against current [PPC guidance](https://www.ppc.go.jp/personalinfo/faq/APPI_QA/); flag for counsel, not legal advice | Review notices, rights, processor arrangements and overseas-transfer conditions; keep real-data paths disabled pending review; flag for counsel, not legal advice |
| China PIPL; flag for counsel, not legal advice | China-linked personal information and cross-border processing require specialist assessment; see the [published PIPL text](https://en.npc.gov.cn.cdurl.cn/2021-12/29/c_694559_2.htm); flag for counsel, not legal advice | Review processing basis, notices, cross-border mechanisms and any localisation/security obligations before enabling live processing; flag for counsel, not legal advice |

## Economics, adoption and handover

The buyer basis is an agency managing approximately fifty client accounts, as a module on a parent receptionist service. The illustrative three-client fixture set is not proof of economics at that scale. The lost-client value line is excluded.

Keep the marker “PARKED: re-scope before quoting”; a structural gate cannot override failed blind usefulness. This showcase contains no priced cards or outreach sends.

The outcome unit is a completed fact-agent probe round with an explicit current verdict or recorded stop. Record each complete evaluation run’s actual API cost, then average those run costs. Hosting and storage are separate; quota-backed calls are not presented as free production capacity.

Monthly estimates require stated run volume and attributable fixed costs. Do not invent missing volume or savings to satisfy a gate field. Missing economics evidence remains missing.

The daily user is the agency register lead. Useful operation depends on accurate entries, independent confirmation and someone clearing the person queue. A demo cannot establish those behaviours or willingness to pay.

The build maintainer owns code and dependencies; the register lead owns source accuracy; the on-call operations lead owns missed runs; an authorised reviewer owns releases. A live handover must replace roles with actual accountable contacts and record residual-risk acceptance.

Known limits include conservative hours/date holds, unsupported range answers, text-only voice evidence, no proven test/live equivalence, untested vendor access, mock-judge limitations and rare wrongness that repeated clean probes may miss.

## How we built it

Planned, built, fixed and reviewed by separate AI coding agents; the reviewing agent never wrote the code it reviewed. Test expectations were written by separate workers and sealed with a hash before the build output existed. The sealed files are kept private and are not part of this folder. Per-phase run records are not published.

