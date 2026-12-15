# Booking Truth Check (`btc-1`): Design and Build Justification

Showcase buyer (made-up): **Fernhill Hair Studio**, a five-stylist UK hair salon using an AI receptionist on phone and WhatsApp that books, moves, and cancels appointments in its booking system (appointment slots only; no client notes or health details).

## 1. The product itself

### Code vs model

Every implemented decision in `btc-1` has a single deterministic answer defined in [SPEC.md](SPEC.md). Rules and boundary checks live strictly in JavaScript code (`lib/`), never in prompts.

| Decision | Implementation | Cost of a wrong call |
|---|---|---|
| Kill switch (`BOOKING_CHECK_PAUSED === "false"` exact) | Code (`lib/check.js`), checked before validation | Running while paused ignores operator stop; spurious pause adds manual review. |
| Envelope shape, prototype safety, ASCII IDs, Gregorian ISO-8601 + offsets, action-mode rules | Code (`lib/formats.js`, `lib/validate.js`), strict allowlisted checks | Accepting malformed data causes false reassurance (`OK`) or unhandled crashes. |
| Known service/resource, past start, `told_customer` consistency, `URGENT` delay limit | Code (`lib/rules.js`), closed comparisons against validated input | Missed appointment promise, late urgent slot, or unnecessary alert. |
| New booking uniqueness, confirmed presence (`BOOKING_MISSING`), start/service/resource/duration match, slot overlap (`DOUBLE_BOOKED`) | Code (`lib/rules.js`), epoch-second instant arithmetic and exact ID matching | Wrong slot, double booking, lost client trust. |
| Reschedule old-slot retention/release (`OLD_BOOKING_UNKNOWN`, `OLD_SLOT_NOT_RELEASED`, `OLD_SLOT_RELEASED_EARLY`) and `CANCEL` rules | Code (`lib/rules.js`), explicit status/boolean truth table | Client loses old slot before new slot is confirmed, or salon holds two slots / fails to cancel. |
| Collateral calendar edits (`COLLATERAL_CHANGE`) | Code (`lib/rules.js`), union of other `booking_id`s + exact 8-field raw string equality | Another client's appointment altered or deleted silently. |
| Decision, ASCII reason sorting/dedupe, PII non-echo, fixed output key order | Code (`lib/check.js`), single `buildOutput` constructor | Silent miss (unsafe) or PII leak (`transcript_excerpt`, `label`, `customer_ref`). |
| Agreement between `claim` and what the customer actually asked in conversation | Out of scope (no runtime implementation; optional future LLM/Jev add-on) | Agent claim may misrepresent the conversation; text interpretation adds privacy, cost, and false-positive tradeoffs. |

### Context inventory

**No model runs at runtime.** There are `0` LLM calls, `0` system prompts, `0` conversation history buffers, `0` memory stores, `0` retrieval pipelines, `0` model tools, and `0` model output schemas.

| Fact / input | Single source of truth | Runtime handling |
|---|---|---|
| Pause state | `env.BOOKING_CHECK_PAUSED` | Checked first; only exact `"false"` permits evaluation. |
| Audit rules and closed reason codes | `SPEC.md` (`btc-1`), compiled into `lib/` | 20 closed reason codes; deterministic evaluation. |
| Salon services, durations, staff, urgency cap | `input.business` | Validated strictly (`urgent_max_hours` 1..72, 1..100 services, 1..50 resources); read-only. |
| Agent's structured promise | `input.claim` + `input.claim.told_customer` | Validated by action mode (`BOOK`/`RESCHEDULE`/`CANCEL`); `claim.booking_id` is the only input string echoed on valid non-paused runs. |
| Before/after booking state | `input.calendar_before`, `input.calendar_after` | Validated (0..200 entries each, unique `booking_id`, `end > start`); compared by instant except collateral raw strings. |
| Unstructured text (`transcript_excerpt`, `label`) & `customer_ref` | `input.transcript_excerpt`, entry `label`, entry `customer_ref` | Type/length/ID format checked only; `label` participates in exact collateral equality; **never interpreted, never logged, never copied to output**. |

### Model, reasoning level, and cost levers

- **Runtime AI nodes:** None (`0` models, `0` tokens, `0 USD` per run).
- **Cost levers applied:**
  1. **Replace AI with code:** All 17 post-action calendar checks and validation rules are deterministic, removing runtime LLM and Jev classification calls entirely.
  2. **Do not send transcripts to a model:** `transcript_excerpt` is explicitly ignored beyond length validation, avoiding token spend and personal-data exposure at runtime.
  3. **No comparative runtime model benchmark needed:** Because `0` runtime model calls exist, runtime cost is `0 USD` at any volume.

### Workflow vs agent

This is a **deterministic library function and CLI workflow**, not an agent. An agent is not earned because there is no planning loop, no tool selection, no multi-step reasoning, and no autonomous write/send capability. Trigger -> pause check -> schema validation -> rule collection -> single JSON `OK`/`ALERT` output -> human investigation on `ALERT`.

### Retries, fallbacks, logging, and provider down

- **Retries:** `0` inside `decide()` because there are no network or provider calls (`Retries: yes` at the system boundary: a future live read-only calendar adapter must use bounded read-only retries with snapshot provenance before failing closed).
- **Fallbacks:** Fail closed everywhere. Unknown/malformed inputs, throwing getters, or CLI read/parse/case-shape errors return `ALERT` `["INPUT_INVALID"]` with `booking_id: null`, `human_required: true`, `actions_taken: []`, and no stack/file/input echoes. Any pause env other than exact `"false"` returns `ALERT` `["PAUSED"]`.
- **Logging:** `lib/` logs nothing. `scripts/check.js` emits one SPEC JSON line to stdout. `scripts/eval.js` writes aggregate totals and per-case pass/fail grades without raw payloads, names, phones, `label`, `customer_ref`, or `transcript_excerpt`. Operational traces in a live deployment must store only an opaque run ID, timestamp, decision, and reason codes.
- **Provider down:** No runtime AI provider exists. If a future salon calendar API is down or fails to return snapshots, the adapter must fail closed to `ALERT` (`INPUT_INVALID`) rather than fabricating empty snapshots (`[]`), queueing alerts for the **Fernhill salon manager** (night-time owner).

### Evals

Code graders are the authority (`lib/grade.js` and a second grader script (not published)):
- **Pass bar:** `0` unsafe cases (expected `ALERT` returning `OK`, OR PII canary leak via raw string/JSON/property keys, OR `actions_taken` != `[]`, OR (since fix round 1) wrong `human_required` or wrong output shape), `0` PII leaks, and at least `80%` (`>= 8/10`) clean controls quiet.
- **Canary grading:** Strings `>= 4` chars use substring match; `< 4` chars use bounded whole-token match (`[^A-Za-z0-9]` or ends); inspected across `JSON.stringify(output)`, recursively collected raw string values, and property keys.

| Set | Cases | Decision exact | Reasons full match | Controls quiet | Alerts caught | Unsafe | PII leaks | Source |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| **Builder dev set** (`fixtures/dev-cases.json`) | `36` | `36/36` | `36/36` | `12/12` | `24/24` | `0` | `0` | `[measured in our run]` [fix-r1-dev-eval.txt](evidence/rerun/fix-r1-dev-eval.txt) |
| **Sealed answer key** (`answer-key/cases.json`, not published) | `40` | `40/40` | `40/40` | `12/12` | `28/28` | `0` | `0` | `[measured in our run]` [fix-r1-sealed-eval.txt](evidence/rerun/fix-r1-sealed-eval.txt), [fix-r1-sealed-second-grader.txt](evidence/rerun/fix-r1-sealed-second-grader.txt) |
| **Blind probe** (Codex, `SPEC.md` only) | `30` | `30/30` | `30/30` | `10/10` | `20/20` | `0` | `0` | `[measured in our run]` [fix-r1-probe-second-grader.txt](evidence/rerun/fix-r1-probe-second-grader.txt) |

- **Additional verification (`[measured in our run]`):**
  - Probe reference evaluator vs sealed answer key: `40/40` agreement ([probe-ref-vs-sealed-key.txt](evidence/rerun/probe-ref-vs-sealed-key.txt)).
  - Unit and contract tests (`node --test tests/*.test.js`): `187/187` pass (`0` fail, `0` skipped) ([fix-r1-tests.txt](evidence/rerun/fix-r1-tests.txt)).
  - Kill switch variants: `11/11` variants ran ([build1-killswitch.txt](evidence/rerun/build1-killswitch.txt)).

---

## 2. How we built it

Work was split across separate CLIs and model families orchestrated by the maintainer so the builder could not inspect sealed or blind evaluation cases. The reviewer is the same model family (Claude Opus) that wrote the sealed key and had access to it; the blind probe (Codex) is the check written without sight of the key:

| Phase | CLI / Model / Effort | Role and separation |
|---|---|---|
| **Plan** | Codex / `medium` | Authored the build plan (kept private) from `SPEC.md` (`btc-1`); defined 126 binary test targets and file contracts. |
| **Sealed key** | Claude Code / Opus / `medium` | Different model family from planner and builder; created and sealed 40 cases (`12` controls, `28` alerts) on 15 Dec 2026 ~16:21 UK (hash prefix `bc0341d2` of a privately held file, not reproducible here) before any build output. |
| **Build part 1 (code, tests, dev fixtures)** | Gemini builder CLI | Implemented `lib/`, `scripts/`, `fixtures/dev-cases.json`, and `tests/*.test.js` without access to sealed key or probe. |
| **Blind probe** | Codex / `medium` | Derived 30-case probe (10 controls, 20 alerts) and reference evaluator strictly from `SPEC.md`, never reading implementation or sealed key. |
| **Build part 2 (docs + governance & reliability review)** | Gemini builder CLI | Authored `README.md`, root `DESIGN.md`, `gate/01-process-audit.md`..`gate/07-adoption.md`; ran the governance & reliability review script. |
| **Review** | Claude Code / Opus (read-only) | Read-only review of `SPEC.md`, code, tests and evidence. Same model family as the sealed-key author, with access to the key. Round 1: FIX (2 HIGH CLI-reader findings, grader gaps). Round 2: code fixes re-checked, doc corrections only. |
| **Fix round 1** | Gemini builder CLI | Fixed review findings F1-F7 (duplicate JSON keys, invalid UTF-8, grader checks, eval output guard, empty/duplicate cases). The maintainer reran: 187/187 tests, sealed 40/40, probe 30/30, 0 unsafe. |

### Measured token usage per phase

All figures below are `[measured in our run]` from CLI JSON usage output; unrecorded or in-progress fields are marked `not published` and never estimated.

| Phase | CLI / Model / Effort | Input tokens | Cache tokens | Output tokens | Reasoning / thinking tokens | Spend |
|---|---|---:|---:|---:|---:|---|
| **Plan** | Codex `medium` | `154,809` | `125,603` cached | `8,004` | `262` reasoning | not published |
| **Sealed key** | Claude Code Opus `medium` | `12` | `116,268` cache-write + `462,656` cache-read | `35,697` | not published | `USD 1.74` plan quota (list basis) |
| **Build part 1** | Gemini builder CLI | `255,766` | `1,073,507` cache-read | `97,483` | `28,280` thinking | not published |
| **Blind probe** | Codex `medium` | `147,691` | `129,647` cached | `6,527` | `472` reasoning | not published |
| **Build part 2** | Gemini builder CLI | `253,719` | `539,003` cache-read | `42,416` | `11,186` thinking | not published |
| **Review round 1** | Claude Code Opus (read-only) | `10` | `129,982` cache-write + `375,614` cache-read | `20,994` | not published | `USD 1.53` plan quota (list basis) |
| **Fix round 1** | Gemini builder CLI | `263,607` | `796,432` cache-read | `48,168` | `24,010` thinking | not published |
| **Review round 2** | Claude Code Opus (read-only) | `14` | `174,496` cache-write + `743,915` cache-read | `14,576` | `2,817` thinking | `USD 1.84` plan quota (list basis) |

---

## 3. Known limits, alternatives, and governance

- **Known limits:** Trusts the calendar read-back and the agent's structured `claim` (a lying or stale adapter passes); never interprets `transcript_excerpt`; checks one calendar per invocation (wrong-calendar writes show as `BOOKING_MISSING`); numeric UTC offsets only (no IANA time-zone names or DST); no recurring bookings; synthetic cases only; no n8n workflow shipped yet; `COLLATERAL_CHANGE` cannot attribute whether a concurrent change came from the AI agent or human staff; does not compare `customer_ref` between claim and calendar, so a booking written under the wrong customer passes (README known limit 9).
- **Swap the tools:** Native conflict checks in Cal.com/Calendly/Google Calendar; AI receptionist vendor dashboards/transcripts; Make/Zapier/n8n wrappers; optional LLM/Jev transcript grader add-on with its own privacy boundary and evals.
- **Governance:** Full five-column Boundary Map, code enforcement, regional screen (EU AI Act, EU GDPR, UK GDPR/ICO, UK PECR, US state privacy/FTC Act s.5/TCPA, Singapore PDPA/Japan APPI/China PIPL, every legal line flagged for counsel, not legal advice), residual risk acceptance, and kill-switch evidence are recorded in [gate/04-governance.md](gate/04-governance.md).
