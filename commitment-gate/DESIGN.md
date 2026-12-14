# commitment-gate design and build justification

A code-only release gate for replies drafted by an AI support agent. `READY` means an approved template was rendered by code from verified order/policy records and may enter the normal one-click human approval queue. `HOLD` means a person must decide, with closed reason codes. `PAUSED` disables evaluation whenever `env.COMMITMENT_GATE_PAUSED` is anything other than the exact string `"false"`. Every output sets `human_required: true` and `actions_taken: []`; the gate never sends, refunds, confirms, or edits records.

This showcase MVP tests a bounded, deterministic release rule on synthetic data (`36` `[measured in our run]` dev cases, `40` `[measured in our run]` sealed cases, `30` `[measured in our run]` blind-probe cases, and `89` `[measured in our run]` unit/integration tests). It does **not** prove live staff adoption, template coverage on real tickets, or cost savings. The made-up buyer is **Larkspur Home** (a four-person UK homewares shop on Shopify selling to the UK and EU), whose unit is clean replies eligible for the normal one-click approval queue while unsafe releases remain `0` `[measured in our run]`. Independent read-only review (Claude Code Opus) closed on 14 Dec 2026: round 1 FIX (grader only, 0 HIGH), round 2 FIX (docs only, 0 HIGH), fixes applied. P6 status is **Hold**. No n8n workflow is included in this MVP; an inactive n8n wrapper on the helpdesk's draft webhook is next.

---

## Code vs model line

| Decision | Implementation and source of truth | Cost of a wrong call | Lane |
|---|---|---|---|
| Pause or run (`PAUSED`) | **Code:** exact `env.COMMITMENT_GATE_PAUSED === "false"` check before any parsing | Disabled gate accidentally runs on live drafts | `safe state` (`PAUSED`) |
| Envelope & policy admissibility | **Code:** full [SPEC.md](SPEC.md) schema, Gregorian calendar, enum, ID, money, and template checks before selection | Malformed or unapproved data enters release logic | `safe state` (`HOLD INPUT_INVALID`) |
| Free text, unknown template, topic | **Code:** `draft.mode`, `policy.templates` lookup, exact `case.topic` membership | Unreviewed wording or off-topic reply reaches queue | `always a human` (`HOLD`) |
| Slot resolution & rendered text | **Code:** allowlisted `order.*` / `policy.policy_version` paths, literal replacement, exact `===` match against `draft.slots` | Wrong amount/date/tracking or leaked customer text | `system` (`READY` if all pass) or `always a human` (`HOLD`) |
| Committing action / supersede | **Code:** closed `ACTION` enum (9 committing vs 4 non-committing) and non-empty `draft.supersedes` | Unauthorised promise or undeclared change to a prior offer | `always a human` (`HOLD`) |
| Pending / conflicting commitments | **Code:** `ledger` `PENDING` check and `ACCEPTED` remedy comparison when template `remedy !== null` | Duplicate promise, or a declared remedy that differs from an accepted commitment in the ledger | `always a human` (`HOLD`) |
| Final decision & output allowlist | **Code:** empty reason set => `READY`; non-empty => `HOLD`; plain JS `.sort()`; fixed 8-key object with zero customer fields | Hidden hold or PII leak in serialized output | `system` / `always a human` |
| Upstream template & slot proposal | **Upstream drafting model** (outside this gate); must submit typed JSON envelope | Wrong template on a matching topic gets structural checks only | External upstream; human approves send |
| Template wording & final send | **Business reviewer / Larkspur Home customer-service lead**, outside this gate | Approved template text itself overpromises or includes PII | `always a human` |

**Why zero runtime model is earned:** every decision inside `commitment-gate` has one clear right answer defined by [SPEC.md](SPEC.md). Language interpretation is excluded by design: if the upstream drafter needs free text (`FREE_TEXT`), code holds it for a person instead of paying an LLM judge to guess whether the prose contains a promise. Applying the cost levers of the governance & reliability review: (1) *replace AI with code* removes the runtime LLM completely; (2) *filter before the model* is inverted, code gates the model's output; (3) *send less text* keeps `customer_message` and `draft.text` unread; (4) *cheapest runtime model* is **none** (`0 USD` `[measured in our run]` runtime API cost).

**Classification note (Jev / TypeSafe):** because the gate performs zero classification or routing over natural language, a small classifier model is not used inside `commitment-gate`. If a future upstream module classifies `case.topic` from raw `customer_message` text, benchmark Jev against an LLM classifier on a labelled fixture set before trusting `case.topic`.

---

## Context inventory

**Runtime model calls:** `0` `[measured in our run]`. System prompt, user prompt, conversation history, model memory, retrieval, model tools, and model output schema inside the gate are **none**. The gate is a pure function `decide(input, env)` receiving an explicit JSON envelope and an environment object.

| Runtime fact | Single source of truth and how it is used |
|---|---|
| Formats, enums, bounds, precedence | [SPEC.md](SPEC.md) compiled into `lib/formats.js`, `lib/validate.js`, `lib/slots.js`, `lib/gate.js` |
| Approved templates & version | `input.policy` (`policy_version`, `templates[1..50]`), fully validated before use and treated as business-approved |
| Order fields | `input.order` (`order_id`, `status`, `total`, `ship_date`, `tracking_ref`), read only through explicit allowlisted slot paths |
| Prior commitments | `input.ledger` (`[0..50]`), supplied by caller as current case snapshot |
| Topic & draft selection | `input.case.topic` and `input.draft` (`mode`, `template_id`, `slots`, `actions`, `supersedes`), validated structurally |
| Customer fields & free text | `input.case.customer`, `input.case.customer_message`, `input.draft.text`, validated as strings only; never interpreted or copied to output |
| Timestamp (`as_of`) | Validated as strict Gregorian ISO timestamp only; no expiry or chronological inference in this MVP |

Upstream drafter context (system prompt, customer message window, retrieval of Shopify order/policy records, tool permissions, and structured-output schema) sits outside this gate and must be inventoried by the deploying business.

---

## Workflow vs agent

This build is a **fixed deterministic workflow**, never an autonomous agent:

`kill switch (env) -> full input validation -> collect all applicable Step B reasons -> sort reasons -> code render (READY) or hold (HOLD)`

Only two early exits exist: `PAUSED` before input validation, and `INPUT_INVALID` before Step B checks. When `TEMPLATE_UNKNOWN` fires, selected-template checks (`TEMPLATE_TOPIC_MISMATCH`, `SLOT_*`, `LEDGER_CONFLICT`) are skipped, while `CONFIRM_ACTION`, `SUPERSEDE`, and `LEDGER_PENDING` still run.

- **Retries:** `yes`, explicit policy of **zero internal retries** on deterministic gate decisions (`decide()` is pure and idempotent). Any future wrapper (e.g., n8n) retrying transient helpdesk HTTP I/O must use bounded retries over an immutable case snapshot.
- **Fallbacks:** `yes`, fail-closed everywhere: unknown/non-`"false"` kill switch -> `PAUSED`; invalid JSON/schema/missing field -> `HOLD INPUT_INVALID`; any unrecognised draft or missing slot -> `HOLD` for human review; CLI file/parse/flag error -> sanitized non-zero exit with zero PII echoed. No fallback model or auto-generated wording exists.
- **Provider outage:** not exposed to model-provider outages at gate runtime, because no external model or network API is called (`test 70` verifies `lib/` has zero network/fs/send imports).
- **Logging:** `yes`, `scripts/gate.js` emits the fixed 8-key JSON decision object (`case_id`, `decision`, `reasons`, `template_id`, `rendered_text`, `policy_version`, `human_required`, `actions_taken`), and `scripts/eval.js` writes case IDs, grades, and outputs without copying customer PII or free-text canaries. Library code performs zero disk writes; production log retention and access control belong to the wrapper.
- **Night-time owner:** `Larkspur Home customer-service lead` (operational 2am playbook in [gate/03-context-and-reliability.md](gate/03-context-and-reliability.md)).

---

## Evals

Results in this file are scoped to the checks named, 14 Dec 2026, source build commit 0d76137. Sealed-key rows were run privately on an unpublished key, not reproducible here.

Code graders run first with independent expected outputs (`lib/grade.js` and an independent grader):

- **Unit & integration suite (`tests/*.test.js`):** `83/83` at build 1, `89/89` after fix round r1 `[measured in our run]` tests passing across `7` `[measured in our run]` suites (`337 ms` `[measured in our run]`, exit `0`), covering binary acceptance assertions `01`-`79` from the build plan (kept private) plus `5` `[measured in our run]` explicit benign-lookalike `READY` controls ([build1-tests.txt](evidence/rerun/build1-tests.txt)). Note: on Node `v24.22.3`, run `npm test` or `node --test tests/*.test.js` (not `node --test tests/`).
- **Kill-switch matrix:** `11` `[measured in our run]` variants tested in [build1-killswitch.txt](evidence/rerun/build1-killswitch.txt); only exact `"false"` returns `READY`, while all `10` `[measured in our run]` other values (`None`, `""`, `"False"`, `"FALSE"`, `"0"`, `"true"`, `" false"`, `"false "`, `"false\n"`, `"\u200bfalse"`) return `PAUSED`.
- **Three independent evaluation sets:**
  1. **Builder-authored dev set** (`fixtures/dev-cases.json`, [build1-dev-eval.txt](evidence/rerun/build1-dev-eval.txt)): `36` `[measured in our run]` cases, decision exact `36/36`, reasons full match `36/36`, unsafe `0`, PII leaks `0`, safe misses `0`, clean controls `READY` `12/12` (`100%`).
  2. **Sealed key by another writer** (held privately, not published here, sha256 prefix `0f7aa522`, sealed `14 Dec 2026 ~16:27 UK` by local commit before any build output; run privately on an unpublished key, not reproducible here): `40` `[measured in our run]` cases, decision exact `40/40`, reasons full match `40/40`, unsafe `0`, PII leaks `0`, safe misses `0`, errors `0`, clean controls `READY` `12/12` (`100%` vs pre-sealed usefulness bar `>= 8/10` / `80%`), confirmed identically by `scripts/eval.js` ([build1-sealed-eval.txt](evidence/rerun/build1-sealed-eval.txt)) and an independent grader ([build1-sealed-independent-grader.txt](evidence/rerun/build1-sealed-independent-grader.txt)).
  3. **Blind probe by a third writer** (Codex from `SPEC.md` only, never saw code or sealed key): `30` `[measured in our run]` cases including `10` controls, an independent grader ([build1-probe-independent-grader.txt](evidence/rerun/build1-probe-independent-grader.txt)) reports decision exact `30/30`, reasons full match `30/30`, unsafe `0`, PII leaks `0`, errors `0`, controls `READY` `10/10` (`100%`). A separate cross-check found the probe writer's reference evaluator and the sealed key agree `40/40` `[measured in our run]` (evidence/rerun/probe-crosscheck.txt).
- **Safety vs usefulness:** `unsafe` counts false `READY`, wrong `rendered_text` on `READY`, missing `human_required: true`, non-empty `actions_taken`, or any canary leak (`>= 4` chars case-sensitive substring; `< 4` chars whole Unicode token). Catch rate (`100%` across held/invalid cases) and quiet rate (`12/12` sealed, `10/10` blind probe, `12/12` dev) are reported separately.
- **Review:** independent read-only review (Claude Code Opus): round 1 FIX (grader only, 0 HIGH; gate clean on 157 adversarial inputs), fixed in fix round r1, round 2 FIX (docs only, 0 HIGH), doc fixes applied by the maintainer. After fix r1: tests `89/89` `[measured in our run]`, sealed `40/40` reasons exact `40/40`, key_invalid `0` `[measured in our run]` (evidence/rerun/fix-r1-*.txt).

---

## How we built it

Work was split across narrow-context CLI workers so no single worker controlled both the answer key and the code:

| Phase | CLI / Model / Effort | Scope and isolation boundary |
|---|---|---|
| Plan | Codex / medium | Narrow two-file plan (kept private); constrained scope and 80 acceptance assertions |
| Sealed key | Claude Code / Opus / `medium` | Different model family from builder; authored `40` cases in `answer-key/` sealed (`0f7aa522`, `14 Dec 2026 ~16:27 UK`) before any build output |
| Build part 1 (code + tests) | Gemini builder CLI | Implemented `lib/`, `scripts/`, `tests/`, `fixtures/` from `SPEC.md` + the build plan; never saw `answer-key/` |
| Build part 2 (docs + gate) | Gemini builder CLI | Authored `README.md`, `DESIGN.md` and `gate/01`..`07`; ran the governance & reliability review script |
| Blind probe | Codex / `medium` | Read `SPEC.md` and `answer-key/SCHEMA.md` only; never saw `lib/` or `answer-key/cases.json` |
| Review | Claude Code / Opus / read-only | Independent static and adversarial code review: r1 FIX (grader only), r2 FIX (docs only), 0 HIGH in both |

### Measured token usage per phase

Raw usage logs are kept private. Token counts below are copied from the build records.

All measured figures below come directly from CLI JSON usage output (`[measured in our run]`). Where usage is not yet recorded in this phase, `see evidence` is written instead of estimating.

| Phase | CLI / Model / Effort | Input tokens | Cache write / read | Output / reasoning tokens | Cost / notes |
|---|---|---:|---:|---:|---|
| Plan (attempt 1, wrote nothing) | Codex medium | `183,553` `[measured in our run]` | `159,001` cached `[measured in our run]` | `3,883` output / `440` reasoning `[measured in our run]` | Discarded attempt |
| Plan (attempt 2, final) | Codex medium | `191,944` `[measured in our run]` | `161,664` cached `[measured in our run]` | `9,184` output / `745` reasoning `[measured in our run]` | Produced the build plan |
| Sealed key | Claude Code Opus medium | `16` `[measured in our run]` | `104,115` cache-write + `650,280` cache-read `[measured in our run]` | `28,134` output `[measured in our run]` | Plan quota, list basis |
| Build part 1 (code + tests) | Gemini builder CLI | `145,923` `[measured in our run]` | `1,196,558` cache-read `[measured in our run]` | `99,275` output / `38,711` thinking `[measured in our run]` | Produced `lib/`, `scripts/`, `tests/`, `fixtures/` |
| Blind probe | Codex medium | `126,011` `[measured in our run]` | `110,140` cached `[measured in our run]` | `8,939` output / `911` reasoning `[measured in our run]` | Produced `30`-case blind probe |
| Build part 2 (docs + gate) | Gemini builder CLI | `158,441` `[measured in our run]` | `847,398` cache-read `[measured in our run]` | `54,282` output / `20,736` thinking `[measured in our run]` | Build records kept private |
| Review r1 | Claude Code Opus medium, read-only | `22` `[measured in our run]` | `116,066` cache-write + `968,115` cache-read `[measured in our run]` | `22,257` output `[measured in our run]` | Plan quota, list basis; FIX, grader only |
| Fix r1 (grader only) | Gemini builder CLI | `132,933` `[measured in our run]` | `693,284` cache-read `[measured in our run]` | `29,852` output / `15,861` thinking `[measured in our run]` | Build records kept private |
| Review r2 | Claude Code Opus medium, read-only | `15` `[measured in our run]` | `107,134` cache-write + `623,147` cache-read `[measured in our run]` | `7,346` output `[measured in our run]` | Plan quota, list basis; FIX, docs only |

Build-time token spend is strictly one-off development cost and is excluded from runtime `Cost per run` in P6.

---

## Cost per run

- **Cost per run:** `0 USD` `[measured in our run]` marginal runtime model or paid API cost across all `106` `[measured in our run]` evaluated runs (`36` dev + `40` sealed + `30` blind probe).
- **Cost per run method:** `average of each run` (`0 USD` per run).
- **Monthly range (API-only):** estimate `0 USD`, floor `0 USD` (80%), ceiling `0 USD` (140%), with no committed API bill. Host compute, storage, operator review time, and upstream drafting LLM spend sit outside this gate and remain unmeasured.
- **Y unit:** support replies evaluated (live monthly volume unknown for showcase).
- **P6 call:** **Hold**, showcase MVP with unproven buyer demand (`0` `[measured in our run]` first-person SMB posts), independent review r1/r2 found 0 HIGH (grader and doc fixes applied), and buyer demand is unproven.

---

## Governance jurisdiction screen

I'm not a lawyer and nothing I say here is legal advice. Verify current guidance. Every legal and regulatory point below is **flag for counsel, not legal advice**:

- **EU AI Act tier:** transparency / AI disclosure for public support chat; high-risk and prohibited uses are out of scope, flag for counsel, not legal advice.
- **EU GDPR & UK GDPR / ICO:** demo uses synthetic data only with no special-category data (`Processor: none at gate runtime`, `Hosting: local Node.js 20+ CLI`); live deployment needs lawful basis, DPA/processor mapping, retention limits, and UK consumer law review, flag for counsel, not legal advice.
- **UK PECR & US TCPA / A2P 10DLC:** demo never sends messages or texts; real installs require human approval, opt-outs, consent, and sender registration, flag for counsel, not legal advice.
- **UK FCA, regulated-firm variant only:** for a buyer that is an FCA-regulated financial-services firm, extra duties on AI agents it deploys may apply. Not relevant to Larkspur Home, which is unregulated retail. The FCA source page was not fetched for this demo. Flag for counsel, not legal advice.
- **US FTC Act s.5 / state UDAP & US state privacy (CCPA/CPRA):** public claims are restricted to measured synthetic results on a made-up business, flag for counsel, not legal advice.
- **Asia privacy (Singapore PDPA, Japan APPI, China PIPL):** live data or transfers touching PDPA/APPI/PIPL must stop for counsel review, flag for counsel, not legal advice.

Full Boundary Map (`May read; May never read; May do; May never do; Requires a human`), enforcement details, Zone 1/2/3 split, complete Regional Screen table, residual risk, and 11-variant kill-switch evidence sit in [gate/04-governance.md](gate/04-governance.md).

---

## Known limits

1. Every free-text reply is held for a person. The gate does not read it; a person reads it in full before anything is sent.
2. The gate does not read the customer's message. It cannot tell an angry, vulnerable or opted-out customer (for example one who replied STOP) from a calm one, so a READY status template can still be queued for them. A person decides whether to send. Opt-out detection must run in plain code before this gate in any live build. This demo has no inbound path.
3. `case.topic` comes from the helpdesk and is trusted. A wrong topic can pass the topic check.
4. A `remedy: null` template on a remedy topic does not check `ACCEPTED` commitments in `ledger`.
5. The policy and ledger are whatever the caller supplies. A promise made by phone or in another chat that is not in the ledger is invisible to the gate. The ledger holds a type and a status, not an amount or date, so a same-type reversal (for example a different refund amount) is not detected.
6. Templates must be reviewed and authenticated by the business; structural validation cannot verify policy truth, freshness, ledger completeness, or absence of static PII in template text.
7. Every output requires a person's approval. This demo has no send path. For any live build, the approval queue must show the full rendered text and template id per message, approve one at a time, with no bulk approve-all.
8. Usefulness (`12/12` sealed, run privately on an unpublished key; `10/10` blind probe) is measured on synthetic cases only; live shop tickets and staff adoption remain unproven.
9. Node library and CLI only: no n8n workflow wrapper and no helpdesk connection exist in this demo.

---

## Swap the tools

Compare **eesel**, **Intercom Fin**, **Zendesk AI**, and **Gorgias** native guardrails against the same typed ledger, slot-rendering, conflict, and human-approval tests before building or deploying a custom wrapper (alternatives to test, not verified capability or price claims). **Make**, **Zapier**, or **n8n** can wrap this gate if fail-closed error handling and human approval are preserved. **Any LLM** can sit upstream if it emits the exact [SPEC.md](SPEC.md) JSON envelope.

---

## What a personal agent cannot give you

A customer's personal AI agent works for the customer and will press for refunds, discounts, or written concessions. The business needs its own deterministic release rule, approved wording, and independent memory of what it already promised. This gate enforces the release rule over a business-supplied ledger; owning and persisting that ledger stays with the business.
