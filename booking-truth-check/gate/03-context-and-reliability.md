# P3: Context, Workflow and Reliability

Retries: yes
Fallbacks: yes
Logging: yes
Default unrecognised: human
Night-time owner: Fernhill salon manager

## Code vs model line
Every implemented decision in `btc-1` uses deterministic code because each rule has one closed right answer and a miss costs client trust or salon slot integrity. Rules live in code (`lib/`), never in prompts.

| Decision | Choice (code or model) | Lane |
|---|---|---|
| Kill switch (`BOOKING_CHECK_PAUSED === "false"` exact) | Code (`lib/check.js`) | Fail-closed state (`ALERT` `["PAUSED"]` + Human) |
| Input structure, prototype safety, types, IDs, ISO dates/offsets, mode fields | Code (`lib/formats.js`, `lib/validate.js`) | Fail-closed state (`ALERT` `["INPUT_INVALID"]` + Human) |
| Known service/resource, `PAST_START`, `TOLD_MISMATCH`, `URGENT_DELAYED`, `BOOKING_NOT_NEW` | Code (`lib/rules.js`) | System (`OK`) or Fail-closed state (`ALERT` + Human) |
| Confirmed booking presence, start/service/resource/duration match, `DOUBLE_BOOKED` | Code (`lib/rules.js`) | System (`OK`) or Fail-closed state (`ALERT` + Human) |
| Reschedule old-slot rules (`OLD_BOOKING_UNKNOWN`, `OLD_SLOT_NOT_RELEASED`, `OLD_SLOT_RELEASED_EARLY`) & `CANCEL` rules | Code (`lib/rules.js`) | System (`OK`) or Fail-closed state (`ALERT` + Human) |
| Collateral 8-field exact equality across other bookings | Code (`lib/rules.js`) | System (`OK`) or Fail-closed state (`ALERT` + Human) |
| Reason sorting/dedupe, non-echo redaction, `actions_taken: []` | Code (`lib/check.js`) | System |
| Transcript-vs-claim agreement & calendar/client repair | Not implemented (future optional model / human) | Always a human |

## Context inventory
**No model runs at runtime.** There is no system prompt, conversation history, memory store, retrieval index, model tool call, or model output schema.

- **One source of truth per fact:**
  - Audit rules and closed reason codes: `SPEC.md` (`btc-1`) implemented in `lib/rules.js`.
  - Pause state: `env.BOOKING_CHECK_PAUSED` (only exact `"false"` permits execution).
  - Salon services, durations, stylist resources, urgency limit: `input.business`.
  - Agent claim & customer confirmation summary: `input.claim` and `input.claim.told_customer`.
  - Calendar state: `input.calendar_before` and `input.calendar_after` snapshots.
- **Uninterpreted fields:** `transcript_excerpt` is checked for string type and `0..2000` length only; `label` is checked for `0..200` length and raw collateral equality only; `customer_ref` is checked for ASCII ID format and raw collateral equality only. None are ever interpreted or copied into output.

## Scenarios and lanes
| Scenario | Decision / output | Lane |
|---|---|---|
| Valid `BOOK`, `RESCHEDULE`, or `CANCEL` matching snapshots and rules | `OK`, `reasons: []`, `human_required: false` | System |
| Any of the 18 rule violations (missing slot, mismatch, double book, old-slot error, cancel error, collateral change, etc.) | `ALERT`, sorted closed `reasons`, `human_required: true` | Fail-closed state -> Human (`Fernhill salon manager`) |
| Malformed, missing/extra key, prototype pollution, or unrecognised enum/ID/date input | `ALERT`, `reasons: ["INPUT_INVALID"]`, `booking_id: null`, `human_required: true` | Fail-closed state -> Human |
| `BOOKING_CHECK_PAUSED` unset or anything other than exact `"false"` | `ALERT`, `reasons: ["PAUSED"]`, `booking_id: null`, `human_required: true` | Fail-closed state -> Human |
| Future live calendar-adapter read failure or timeout | Adapter refuses empty fallback; passes invalid/missing envelope -> `ALERT` `["INPUT_INVALID"]` | Fail-closed state -> Human |
| Fixing a broken booking or messaging a client | Outside `btc-1`; `actions_taken` is always `[]` | Always a human |

## Failure plan
- **Retries (`Retries: yes`):** Inside `decide()`, network/provider retries are deliberately `0` because the function makes zero external calls and is deterministic. At the system boundary, any future read-only calendar adapter must perform bounded read-only retries with snapshot provenance before failing closed to `ALERT`.
- **Fallbacks (`Fallbacks: yes`):** Any validation failure, unexpected internal exception (`try/catch` in `decide()`), CLI read/parse/case-shape failure, or non-`"false"` pause variable falls back to `ALERT` (`human_required: true`, `booking_id: null`, `actions_taken: []`) with zero error details or input strings echoed. No runtime AI provider exists; calendar API outage is handled by failing closed in the adapter.
- **Logging (`Logging: yes`):** Logging is deliberately minimal and payload-free. `lib/` logs nothing; `scripts/check.js` emits only the single SPEC JSON line; `scripts/eval.js` writes aggregate totals and per-case grades with no raw inputs, names, phones, `transcript_excerpt`, `label`, or `customer_ref`. Any live operational trace logs only an opaque run ID, timestamp, decision, and reason codes.
- **2am failure plan:** Night-time owner is **Fernhill salon manager**. Because every unhandled fault, pause state, or snapshot read failure produces a fail-closed `ALERT` (never `OK`, never silent), overnight bookings that fail verification queue in the morning `ALERT` list for reception triage before the salon's first appointment, with zero overnight automated writes or client messages.
