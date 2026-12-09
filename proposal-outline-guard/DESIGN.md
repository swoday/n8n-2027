# Catch invented proposal lines before review

Final design for `Call transcript to proposal outline`. This is an internal showcase using made-up UK businesses and synthetic transcripts. Its product is the JavaScript validator (`lib/validate.js` `checkOutline()`) and evidence pack (`evidence/`). Drafting is a supporting demonstration. No client delivery, commercial quote, outbound message or live customer system is included. Any later sale belongs under Quote Desk for trades (offer pending, the team).

## The product

### Code vs model line

| Decision | Owner and lane | Cost of a wrong call | Code enforcement |
|---|---|---|---|
| Accept input and permit generation | Code; system or paused/human | Data exposure, unwanted spend | Header Auth, strict schema (`lib/input.js`), 32 KB / 40-turn limit, approved synthetic SHA-256 hash (`config/synthetic-manifest.json`), trusted enable flags (`PROPOSAL_GENERATION_ENABLED="true"`) |
| Identify client, company and attendees | Code; system or human | False attribution | Exact attendee/speaker declarations; unknown names rejected (`NAME_UNKNOWN`) |
| Recognise requested services in context | Jev classification; provisional | Extra obligations or missed work | Threshold gate (`accept >= 0.75`, `reject <= 0.25`) plus independent evidence gate; uncertainty becomes an open question |
| Decide whether a quotation supports an item | Code; system or human | Invented scope despite a real quotation | Client-role check, exact character offsets (`turn.text.slice(start, end)`), service aliases/synonyms from card names and descriptions (`config/request-rules.json`) and bounded request/decline/deferral/condition token families (`lib/evidence.js`), negation/hypothetical/retraction checks (`SCOPE_UNSUPPORTED`) |
| Describe scope | Code; system | Enlarged commitment | Card label plus verified quote (`lib/assemble.js`); no generated scope prose |
| State the problem | Code; system or human | Misrepresenting the client | Exact client quotation without currency figures (`selectProblemQuote`); missing suitable evidence becomes a fixed fallback template |
| Set unit prices | Code; system | Financial error | Item-ID lookup from versioned `config/rate-card.json`; integer pence (`PRICE_MISMATCH`) |
| Set quantities | Code; system or human | Inflated price | Cardinal 1-20 modifies the service head/alias through recognised adjectives; exact digit/word span; clear singular per-item defaults to 1. Attached ranges/approximations and hedges become unpriced questions (`QUANTITY_UNSUPPORTED`, `SCOPE_UNSUPPORTED`) |
| Calculate line/grand totals | Code; system | Financial error | Recompute in integer pence (`LINE_TOTAL_MISMATCH`, `TOTAL_MISMATCH`); unresolved totals `null`; no inferred tax, surcharge or discount (`SCHEMA_INVALID`) |
| Set next step | Code; system or human | Invented promise or deadline | Verified client source span plus fixed template; forbidden discount/guarantee regexes (`DISCOUNT_LANGUAGE`, `GUARANTEE_LANGUAGE`, `UNSOURCED_TEXT`) |
| Accept any candidate outline | Code validator; system or human | False confidence in unsafe content | `checkOutline()` enforces strict schema, source checks, financial checks and forbidden-language checks before review |
| Retry, pause and record cost | Code; system or human | Runaway calls or hidden failures | Bounded attempts (at most 2 in the CLI pipeline; exactly one possible HTTP attempt in n8n, with retries disabled), pre-call budget reservation (`lib/budget.js`), metadata trace (`lib/trace.js`) |
| Approve use/publication | Human | Misleading claims or accidental delivery | No send capability; customer-facing approver is the made-up firm's office manager role |

A substring match cannot establish semantic support. The evidence parser (`lib/evidence.js`) therefore supports bounded request-intent verbs, indirect first-person wishes and polite actions paired with rate-card alias/synonym families (`config/request-rules.json`). Unrecognised references, conflicting mentions and unresolved retractions go to questions/human review. This deliberately limits recall. No universal precision claim is made. Every client alias mention or Jev acceptance/uncertainty omitted from scope becomes a fixed item question and routes to human, including explicit declines even when Jev rejects too. This conservative E03 policy is retained to keep any recognised conflict visible to the office manager.

The validator (`lib/validate.js`) accepts structured outlines from any generator, including an LLM instructed to follow `schemas/outline.json`. Arbitrary Markdown or additional narrative fails closed. Open questions are restricted to three exact templates containing a known card label and item ID. Problem and next-step prose must be full client sentence spans of at least 15 characters, or permitted fallbacks. Nested objects reject unknown keys. Scope quotes retain exact offsets and client attribution. Monetary values appear only in typed price fields and canonical rendering; money-bearing source spans are not copied into outline prose (`E05` turn `t6` offering £300/month is excluded from prose and priced strictly at the £350/month rate card).

Quantity parsing is shared between extraction and validation. Offset-preserving tokens separate cardinals, words and punctuation inside clauses. Longest aliases are matched first; a following noun makes the service word a compound modifier, so it cannot supply scope or a count. A cardinal (digits or number words) can modify the service alias through a bounded adjective vocabulary. Its exact source span is retained. Counts of other nouns, labels, dates, times, phone numbers, money and percentages do not supply quantities. An `of N units` complement counts only a matching rate-card unit. A clear singular request for an `item` unit defaults to one with a null quantity quote when no attached count exists. An uncounted plural raises `<item>_quantity`. Multiplication (`N x item`, `item x N`), partitives (`N of the items`) and appositive counts attach to the service. Possessives, existing markers and state predicates exclude counts of existing things. Commas separate clauses, including without a conjunction. Prefix and trailing approximations, split or conflicting counts and counts outside 1-20 raise quantity questions without scope or price lines. Totals sum only confirmed prices, or remain null when none exist.

Hedge, decline, deferral and condition checks apply to item clauses, including leading conditions and dependent trailing qualifier fragments. Independent named items bound qualifier scope. Reason/purpose clauses introduced by because, so, so that, as, since, to let or in case do not hedge the main request; repeated service names in that reason do not veto it. Hedges include possibility, budget permitting/stretch conditions, provisional/optional wording, consultation, pencil-in, if-possible, TBC, uncertainty, postponement and nice-to-have families. Attached definite confirmations and an item-specific please can affirm a service without a request verb. A polite “could you add” remains a request; speculative “we could add” is a hedge. An explicit instruction to keep only current scope “for now” affirms that scope. The client's immediate answer to a studio question about an item can veto it without repeating its name. A later affirmation never clears a prior hedge/decline automatically. Explicit declines retain the E03 question policy. Finite adjective, alias and hedge vocabularies can still miss language or create referrals; Jev remains the second opinion and the office manager approves use.

Assembly and validation decide each item independently. Confirmed scope/prices survive other items becoming questions. Every open question, including a quantity question, routes that retained outline to `human`; a confirmed outline without questions routes to `review`. `lib/index.js` and the generated Code nodes retain a passing human-route outline and quarantine only invalid candidates.

`checkOutline` derives support again from the transcript and frozen request rules. It never trusts generator flags, confidence scores, citations supplied without offset verification, or the sealed `answer-key/`.

### Context inventory per model call

There is one AI node: a batched Jev request (`POST https://api.typesafe.ai/v1/systemone`) containing one Noul question per rate-card item (10 questions total).

| Component | Contents | Loading and source of truth |
|---|---|---|
| System | Task boundary and untrusted-data warning included in question instructions | Preloaded versioned instructions (`lib/jev.js`) |
| Prompt | “Did the client explicitly request and confirm this service for this proposal, without declining or retracting it?” with item description | Preloaded item definitions from `config/rate-card.json` and `config/request-rules.json` |
| History | Zero previous conversations | Only the submitted transcript contains conversational context |
| Memory | None | No cross-run personal or conversational store |
| Retrieved | Current approved synthetic transcript (`id`, `clientCompany`, `attendees` with `name`/`role`, `turns` with `turnId`/`speaker`/`text`) | Validated locally at run time; transcript is authoritative for names, statements and quantities |
| Tools | None exposed to Jev | Network access belongs to the workflow, not the model |
| Output schema | Exact 10 expected question IDs; each answer `{type:"noul",noul:number}` in `[0, 1]`; `usage` and pinned `model: "jev-1.14.0"` checked in `interpretJev()` | Preloaded schema; reject missing, extra, non-finite or out-of-range answers |

Prices, quantities, answer keys, secrets, unrelated documents and previous outputs are excluded from model context (verified by `tests/e2e.test.js`).

### Model, reasoning and cost levers

We use pinned `jev-1.14.0` via `POST /v1/systemone`. Jev returns typed Noul probabilities in one batch; no reasoning-effort setting or chain-of-thought output is configured.

- **Threshold confirmation before scoring**: The default thresholds were confirmed on `K01`-`K04` (`4/4` exact matches; minimum positive probability `0.93`, maximum negative probability `0.02`, including `K01` where `logo_refresh` was asked about in `t7` and retracted in `t9` yielding `p = 0.02`). Thresholds were frozen in `config/thresholds.json` (`acceptAtOrAbove: 0.75`, `rejectAtOrBelow: 0.25`) before running `E01`-`E06`.
- **Deterministic baseline comparison**: On the 6 scored synthetic transcripts `E01`-`E06`, both `jev-1.14.0 + extractEvidence` and the deterministic `extractEvidence` baseline achieved `6/6` exact scope matches. Paid LLM comparison was not run (outside spend authorization).
- **Budget guard (`lib/budget.js`)**: Reserves an estimated conservative input token cost (`ceil(bytes / 2) + 512` tokens at `$0.042 / 1M` input tokens) before every attempt. The bytes-to-tokens heuristic is not a provider billing guarantee. Configured reservation caps: `$0.01` per call, `$0.02` per run, `$0.25` cumulative eval spend.
- **Runtime economics**: the maintainer ran live Jev on the prior revision at 2026-11-30 14:38 UK. All six E01-E06 costs are complete, averaging $0.0000897/run (`evidence/eval-live-r1-results.json`, `evidence/eval-live-r1-console.txt`). Gate P6 uses that measured live run. Round-5 offline reports leave provider tokens/cost null; the round-3 live blind results are recorded below.

### Workflow, failures and logging

This is a fixed 13-node n8n workflow (`workflow.json` and `workflow.sdk.ts`), generated from `lib/` by `scripts/build-workflow.js` so local and workflow Code node logic match byte-for-byte:

1. `Receive transcript` (`n8n-nodes-base.webhook`, POST `/proposal-outline`, Header Auth `Support desk webhook secret`)
2. `Normalise and check pause` (`n8n-nodes-base.code`)
3. `Route start` (`n8n-nodes-base.switch`: `ready` / `paused` / `human`)
4. `Prepare request and reserve attempt` (`n8n-nodes-base.code`)
5. `Classify requested items` (`n8n-nodes-base.httpRequest`, POST URL from `{{ $env.JEV_API_URL }}`, Header Auth `Jev (TypeSafe) Header Auth`, `retryOnFail: false`, `onError: 'continueRegularOutput'`)
6. `Inspect response` (`n8n-nodes-base.code`)
7. `Route provider result` (`n8n-nodes-base.switch`: `valid` -> `Assemble outline`; fallback -> `Mark human review`)
8. `Assemble outline` (`n8n-nodes-base.code`)
9. `Validate outline` (`n8n-nodes-base.code`)
10. `Route validation` (`n8n-nodes-base.if`: `validatorPass === true && route === 'review'` -> `Record trace`; else -> `Mark human review`)
11. `Mark human review` (`n8n-nodes-base.code`: quarantines invalid candidates, sets `humanPending: true`)
12. `Record trace` (`n8n-nodes-base.dataTable`, resource `row`, operation `insert`, table locator `{__rl:true, mode:'name', value:'proposal_outline_trace'}`, `onError: 'continueErrorOutput'`)
13. `Return result` (`n8n-nodes-base.respondToWebhook`, reading `Validate outline` or `Mark human review` via item references; the trace error output only downgrades to `human`)

### Evals and acceptance

Current round-6b: 443/443 substantive tests pass. Offline validator 22/24 exact, 19/19 planted caught, 3/5 clean; E2E scopes 6/6, validated 6/6, full cases 4/6; Overall FAIL on the existing question-policy mismatches. Targeted changes and checks are recorded in `evidence/fix-round6b.md`. A person always finalises the outline. Earlier runs below are history.

The maintainer’s 2026-11-30 14:38 UK live Jev run: validator 22/24 exact, 19/19 faults caught, 3/5 clean; E01-E06 scope 6/6, validated 6/6, full cases 5/6; Overall FAIL (`evidence/eval-live-r1-results.json`, `evidence/eval-live-r1-console.txt`). The source live report was archived before the required offline command replaced the default reports.

The maintainer’s 14:41 UK blind live holdout (`evidence/holdout-summary.md`): validator verdicts 12/12, clean 4/4, faults 8/8; scope sets 3/6 and full cases 2/6 with order ignored; 0 wrong/extra items priced. Three clear requests were omitted and one extra question was raised. Every missing item became a question/human referral. Raw strict grading had shape/order artifacts; the E2E grader now compares scope IDs as sets for both pipeline and baseline. No underlying holdout was inspected.

The maintainer's round-3 live blind holdout, recorded in `evidence/review-round3.md`: validator verdicts 12/12, faults caught 8/8; E2E exact scope 5/6, full cases 4/6, 0 wrong items priced, approximately USD 0.0001/run; sealed bars not met, Overall FAIL.

The maintainer round-4 live blind holdout, as supplied in `evidence/review-round4.md`: validator verdicts 11/12, faults caught 8/8; E2E exact scope 5/6, full cases 3/6, 0 wrong items priced. The fresh probe scored 0/4 exact. These are historical class-level figures; Overall FAIL.

Independent blind holdout (live Jev, 30 Nov 2026, round 6b): end-to-end exact scope 5/6, full cases 3/6, 0 wrong items priced (every miss held an item as an open question for a person); validator verdicts 11/12, 8/8 planted faults caught, one clean outline sent to a person (safe). Two fresh-wording probes (8 new transcripts, live): 1/4 and 1/4 exact, 0 wrong items priced; misses were confirmed items held as questions. The builder never saw these sets.

Historical round-5 offline verification: 335/335 substantive tests (72 added this round); validator 22/24 exact, 19/19 caught, 3/5 clean; E2E scopes 6/6, validated 6/6, full cases 4/6; Overall FAIL. The existing 60 builder probes pass. See `evidence/eval-results.md`, `evidence/test-substantive-output.txt`, and `evidence/fix-round5.md`. No current blind performance or hosted n8n import/webhook measurement is claimed.

The workflow reserves once before HTTP and throws to the human error branch if reservation fails. It never retries any HTTP status, including 400/401, transport errors or malformed responses. The CLI pipeline separately allows at most two attempts for transient HTTP/transport failures, reserving again before each; auth/schema/model errors never retry. These are distinct documented policies.

The evaluator supports custom transcript/candidate/key/output paths and an explicit CLI-only synthetic-directory override. It computes hashes for each JSON transcript in that directory for that evaluation only; runtime and n8n retain manifest enforcement. Offline mode uses a deterministic classifier stub independent of expected labels. See SETUP for commands and key format.

## Governance

### Boundary Map

| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Reviewed synthetic transcripts and declared attendees | CRM, inboxes, live recordings, unapproved transcript sources | Validate an approved fixture hash and extract source spans | Forward unapproved content to Jev | Approve additional synthetic fixtures |
| Versioned rate card, request rules and trusted config | Secrets as prompt content; answer keys at runtime | Classify ten service requests; assemble a bounded outline | Invent prices, identities, quantities, scope or promises | Resolve ambiguity and approve policy/card changes |
| Typed Jev answers and usage | Arbitrary model-selected URLs or tools | Validate and quarantine candidates | Execute transcript instructions or add tools | Review failures and provider recovery |
| Metadata audit rows | Customer databases and message destinations | Append restricted trace/flag records | Send, post, publish, invoice or activate itself | Review outputs, publish evidence, change activation |

Enforcement: authenticated private webhook; synthetic SHA-256 manifest (`config/synthetic-manifest.json`); strict schemas (`schemas/transcript.json`, `schemas/outline.json`); fixed endpoint; explicit request/response field allowlists; no CRM/send credentials; no model tools; shared `checkOutline()` validator; restricted 22-column audit table (`lib/trace.js`); inactive workflow export (`"active": false`).

Zone 1 controls belong to the build: schemas, permissions, scope evidence, budget and kill switch. Zone 2 flags, provider security, retention and hosting verification, go to the workflow maintainer for specialist verification. Zone 3 flags, legal applicability, transfers and any future live deployment, remain unresolved for counsel; no referral or approval is claimed, flag for counsel, not legal advice

### Regional screen

This is a provisional screen of the described internal synthetic configuration, not a jurisdictional determination. Infrastructure logs can still contain operator/IP data and need a separate inventory, flag for counsel, not legal advice

| Regime | Applicability | Trigger | Minimum controls | README disclosure |
|---|---|---|---|---|
| [EU AI Act](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai); flag for counsel, not legal advice | Working inference: minimal-risk internal assistance; no listed high-risk purpose identified; flag for counsel, not legal advice | EU territorial nexus; changed purpose, deployment or public interaction requires reassessment; flag for counsel, not legal advice | Disclose model assistance; prohibit employment, credit, biometric and other high-risk/prohibited extensions; assess transparency duties before expansion; flag for counsel, not legal advice | “Internal synthetic demonstration; model-assisted classification; human review required.”; flag for counsel, not legal advice |
| [EU GDPR](https://commission.europa.eu/law/law-topic/data-protection/data-protection-explained_en); flag for counsel, not legal advice | No live personal data intended in transcript content; infrastructure metadata assessed separately; flag for counsel, not legal advice | Personal-data processing within territorial scope, including relevant operator logs; flag for counsel, not legal advice | Block live transcripts; minimise retention; verify processor, lawful basis, rights handling and transfer safeguards before live use; flag for counsel, not legal advice | “Demo transcripts are made up. Do not submit personal data. Processor: TypeSafe (Jev API) and self-hosted n8n. Hosting: UK / EU self-hosted n8n instance and TypeSafe managed inference endpoint.”; flag for counsel, not legal advice |
| [UK GDPR / ICO](https://ico.org.uk/for-organisations/advice-for-small-organisations/direct-marketing-and-data-protection/marketing-and-data-protection-in-detail/); flag for counsel, not legal advice | Synthetic transcript content; operator metadata may create a separate UK privacy path; flag for counsel, not legal advice | UK-scope personal data, including identifiable sole-trader contacts or logs; flag for counsel, not legal advice | Same data minimisation and processor controls; verify current UK/ICO requirements before any live path; flag for counsel, not legal advice | “Synthetic data only. Processor and hosting regions are listed; no live customer records are accepted.”; flag for counsel, not legal advice |
| [UK PECR](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guide-to-pecr/electronic-and-telephone-marketing/); flag for counsel, not legal advice | No electronic marketing sends; public showcase tracking requires its own screen; flag for counsel, not legal advice | Adding marketing email, SMS, calls, cookies or similar tracking; flag for counsel, not legal advice | Keep sends absent; review consent/opt-out and cookie requirements before adding such capabilities; flag for counsel, not legal advice | “This workflow never sends messages. Any public-page tracking is assessed separately.”; flag for counsel, not legal advice |
| [US state privacy](https://www.cppa.ca.gov/faq.html), including CCPA/CPRA; flag for counsel, not legal advice | No covered resident data intended; applicability depends on the relevant law and business scope; flag for counsel, not legal advice | Covered resident information plus applicable nexus/thresholds, including service-provider roles; flag for counsel, not legal advice | Reject live input; assess notices, rights, contracts, retention and sale/sharing restrictions before expansion; flag for counsel, not legal advice | “Made-up data only. No live customer information is used in this demo.”; flag for counsel, not legal advice |
| [US FTC Act s.5](https://www.ftc.gov/business-guidance/advertising-marketing/advertising-marketing-basics); flag for counsel, not legal advice | Relevant to future public commercial claims where US jurisdiction applies; flag for counsel, not legal advice | Publishing capability, savings, reliability or privacy claims; flag for counsel, not legal advice | Substantiate claims with actual evidence; label projections and fixture limits; omit guarantees; flag for counsel, not legal advice | “Results describe the published synthetic test set, not client outcomes or universal detection.”; flag for counsel, not legal advice |
| [US TCPA](https://docs.fcc.gov/public/attachments/FCC-24-24A1_Rcd.pdf) / [10DLC ecosystem](https://www.ctia.org/news/ctia-announced-new-strategic-partner-iconectiv-for-common-short-code-registry-services); flag for counsel, not legal advice | No calling/texting capability; carrier registration is separate from statutory consent; flag for counsel, not legal advice | Adding covered calls/robotexts or application messaging over US long codes; flag for counsel, not legal advice | Keep capability absent; reassess applicable consent, revocation and carrier registration before any implementation; flag for counsel, not legal advice | “No calls or texts are sent. A future US messaging install needs a separate review.”; flag for counsel, not legal advice |
| [Singapore PDPA](https://www.pdpc.gov.sg/-/media/files/pdpc/pdf-files/sector-specific-advisory/introduction-to-the-guidelines.pdf); flag for counsel, not legal advice | No Singapore personal-data path intended; flag for counsel, not legal advice | Singapore-linked processing or relevant overseas transfer of personal data; flag for counsel, not legal advice | Stop live expansion; assess notification, applicable consent/exceptions, protection, retention and transfer limitation; flag for counsel, not legal advice | “Synthetic transcripts only. Hosting: UK / EU self-hosted n8n instance and TypeSafe managed inference endpoint. Singapore live use requires review.”; flag for counsel, not legal advice |
| [Japan APPI](https://www.ppc.go.jp/personalinfo/faq/APPI_QA/); flag for counsel, not legal advice | No Japan personal-data path intended; flag for counsel, not legal advice | Relevant handling of individuals’ information in Japan or foreign third-party provision; flag for counsel, not legal advice | Stop live expansion; assess purpose notices, security and applicable foreign-recipient safeguards/consent; flag for counsel, not legal advice | “Synthetic transcripts only. Hosting: UK / EU self-hosted n8n instance and TypeSafe managed inference endpoint. Japan live use requires review.”; flag for counsel, not legal advice |
| [China PIPL](https://en.spp.gov.cn/2021-12/29/c_948419.htm); flag for counsel, not legal advice | No mainland-China personal-information path intended; flag for counsel, not legal advice | In-scope processing, including applicable offshore services/behaviour analysis and outbound transfers; flag for counsel, not legal advice | Stop and obtain specialist review of lawful processing, notices and applicable cross-border mechanisms before live use; flag for counsel, not legal advice | “Synthetic transcripts only. No approved live mainland-China data path exists.”; flag for counsel, not legal advice |

### Kill switch and residual risk

Generation requires both trusted config enablement (`config.generationEnabled === true`) and `PROPOSAL_GENERATION_ENABLED="true"`. Missing, malformed or disabled settings return `"paused, human writes this one"`, a `null` outline and `humanPending: true` before any provider request. A webhook payload field cannot override generation settings (and payload override attempts are rejected). `runProposalPipeline` also rechecks the kill switch before any retry and after an in-flight response returns.

Residual risks: General word-boundary token families are conservative and incomplete language understanding. Clause splitting can create false positives; dependent negative fragments attach to the preceding item. Earlier negation or uncertainty remains unresolved even if a later request is affirmative. Alias-free pronouns and services outside the rate card can be missed if Jev also rejects them; there is no claim of universal recall. The bounded noun-phrase grammar covers the tested count attachments, compounds, ranges and approximations; differing client counts remain unconfirmed. Semantic quantity changes without a recognised count/alias still need human interpretation. Wordings outside the families rely on Jev plus the office manager’s review. Prompt changes, provider changes and human misuse still require independent review.

Round-1 review found 11/24 additional planted faults missed (date, price, refund and arbitrary question text; nested discount, scope note and client email; short prose; removed attendees; missing price line), four unsafe pipeline outcomes and two silent drops. The new regressions cover these classes; they are not a reproduction of the reviewer’s unavailable exact probes. Our expanded round-3 probe set passes 60/60, with no observed misses on those 60 builder cases. It is builder-authored, not blind holdout validation.

Every current sealed-label mismatch is recorded: E02 no longer asks its two legacy quantity questions because clear per-item requests now default to one. V03’s one combined quantity question and V04’s two service questions are no longer permitted templates, so both are rejected. E03’s explicitly declined gallery becomes a question and routes to human instead of review. These are safe policy differences, but the unchanged sealed benchmark still fails its quiet/route bars. E01-E06 do not separate Jev from the deterministic baseline. The maintainer completed the prior-revision live and blind holdout runs on 30 November as reported above. Round-3 and round-4 live blind figures are historical; round-5 live blind measurement is pending the maintainer. No round-5 holdout improvement is claimed.

## How we built it

Planned, built, fixed and reviewed by separate AI coding agents; the reviewing agent never wrote the code it reviewed. Test expectations were written by separate workers and sealed with a hash before the build output existed. The sealed files are kept private and are not part of this folder. Per-phase run records are not published.

