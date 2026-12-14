# P3: Context, Workflow and Reliability

Results in this file are scoped to the checks named, 14 Dec 2026, source build commit 0d76137.

Retries: yes
Fallbacks: yes
Logging: yes
Default unrecognised: human
Night-time owner: Larkspur Home customer-service lead

## Code vs model line

Every safety and release rule inside `commitment-gate` lives in deterministic JavaScript code, never in a prompt.

| Decision point | Code or model | Single source of truth | Cost of a wrong call | Lane |
|---|---|---|---|---|
| Kill switch (`COMMITMENT_GATE_PAUSED`) | **Code** | `env.COMMITMENT_GATE_PAUSED === "false"` | Disabled gate runs unintentionally on live drafts | `safe state` (`PAUSED`) |
| Envelope, schema, calendar, enum, money, ID validation | **Code** | [SPEC.md](../SPEC.md) section 2 in `lib/formats.js` & `lib/validate.js` | Invalid types or customer paths leak into rendering | `safe state` (`HOLD INPUT_INVALID`) |
| Mode (`FREE_TEXT` vs `TEMPLATE`) & template lookup | **Code** | `input.draft.mode`, `input.policy.templates` | Unapproved free text or missing template sent | `always a human` (`HOLD`) |
| Topic admissibility | **Code** | `input.case.topic` in `selectedTemplate.topics` | Off-topic policy snippet queued for customer | `always a human` (`HOLD`) |
| Slot resolution & `draft.slots` verification | **Code** | Allowlisted `input.order.*` & `input.policy.policy_version` paths | Wrong GBP total, ship date, or tracking ref | `system` (`READY` if all pass) or `always a human` (`HOLD`) |
| Committing action & supersede detection | **Code** | Closed 9-item committing `ACTION` list; non-empty `draft.supersedes` | Unauthorised promise or undeclared change to a prior offer | `always a human` (`HOLD`) |
| Ledger `PENDING` & `ACCEPTED` conflict check | **Code** | `input.ledger` statuses/types vs `selectedTemplate.remedy` | Duplicate commitment, or a declared remedy that differs from an accepted commitment in the ledger | `always a human` (`HOLD`) |
| Final decision, sorted reasons & 8-key output | **Code** | `lib/gate.js` (`reasons.length === 0`, plain `.sort()`) | Hidden hold or PII leak in output JSON | `system` / `always a human` |
| Upstream `template_id` & `slots` proposal | **Upstream model** (outside gate) | Upstream LLM + helpdesk prompt/context | Valid wrong template on matching topic hits human queue | External upstream; human approves send |
| Template approval & final send | **Human** | Larkspur Home customer-service lead | Bad template promise or wrong reply sent to angry buyer | `always a human` |

## Context inventory

`commitment-gate` makes **zero runtime model calls**, so there is **no** system prompt, user prompt, conversation history, model memory, retrieval index, model tool call, or LLM output schema inside the gate.

| Runtime fact | Single source of truth | How the gate handles it |
|---|---|---|
| Validation rules & reason codes | [SPEC.md](../SPEC.md) | Hard-coded in `lib/*.js`; zero prompt rules |
| Approved wording & slot bindings | `input.policy` (`policy_version`, `templates`) | Validated completely before selection; treated as approved |
| Order status, money, dates, tracking | `input.order` | Read only via 5 allowlisted `order.*` paths (`order.order_id`, `order.status`, `order.total`, `order.ship_date`, `order.tracking_ref`) |
| Prior commitments | `input.ledger` | Read as complete case snapshot (`PENDING`, `ACCEPTED`, `FULFILLED`, `WITHDRAWN`) |
| Draft proposal | `input.draft` | Validated for mode, template ID, string slots, actions, supersedes |
| Customer identity & messages | `input.case.customer`, `input.case.customer_message`, `input.draft.text` | Checked as string type only; never parsed for meaning and never copied to output |

## Scenarios and lanes

| Scenario | Trigger condition | Gate output | Lane |
|---|---|---|---|
| Kill switch active or malformed | `COMMITMENT_GATE_PAUSED !== "false"` (unset, `"False"`, `" false"`, `"false\n"`, etc.) | `decision: "PAUSED"`, `reasons: ["PAUSED"]`, `case_id: null`, `policy_version: null`, `human_required: true`, `actions_taken: []` | `safe state` |
| Invalid JSON, missing/extra key, bad date/money/ID, forbidden slot path | Any failure in SPEC section 2 | `decision: "HOLD"`, `reasons: ["INPUT_INVALID"]`, `human_required: true` | `safe state` -> `always a human` |
| Unrecognised draft, free text, missing template, or wrong topic | `FREE_TEXT`, `TEMPLATE_UNKNOWN`, `TEMPLATE_TOPIC_MISMATCH` | `decision: "HOLD"` with exact sorted reasons; warm handoff to support queue | `always a human` (Default unrecognised: `human`) |
| Unresolved, unknown, or mismatched slot | `order: null`, `ship_date: null`, extra/wrong `draft.slots` | `decision: "HOLD"` with `SLOT_UNRESOLVED` / `SLOT_UNKNOWN` / `SLOT_MISMATCH` | `always a human` |
| Committing action, supersede, pending/conflicting ledger | `CONFIRM_*`, `CHANGE_CONTRACT`, non-empty `supersedes`, `PENDING`, or mismatched `ACCEPTED` remedy | `decision: "HOLD"` with `CONFIRM_ACTION`, `SUPERSEDE`, `LEDGER_PENDING`, `LEDGER_CONFLICT` | `always a human` |
| Clean approved template with resolved slots and clear ledger | Empty reason set (`reasons: []`) | `decision: "READY"`, code-rendered `rendered_text`, `human_required: true`, `actions_taken: []` | `system` -> one-click human approval queue |

## Failure plan

- **Retries policy:** `Retries: yes`, **zero internal retries** inside `commitment-gate`. `decide(input, env)` is pure and deterministic (`test 69`), so retrying an invalid or held payload cannot change the result. If a future n8n wrapper retries transient helpdesk API reads before calling the gate, it must cap retries (e.g., max 2-3 with backoff) over an immutable ticket snapshot and route repeated failure to `HOLD`.
- **Fallbacks:** `Fallbacks: yes`, fail-closed at every boundary:
  - Missing/corrupted `COMMITMENT_GATE_PAUSED` -> `PAUSED`.
  - Malformed JSON / non-object input / schema mismatch -> `HOLD ["INPUT_INVALID"]`.
  - Unrecognised draft / missing order field / CLI read error -> `HOLD` or non-zero sanitized CLI exit routed to human queue. No fallback model and no auto-send fallback exist.
- **Provider outage:** Gate runtime makes zero network or model calls (`test 70`), so an LLM provider outage upstream simply prevents new AI drafts from arriving; the gate itself stays available or fails closed if no envelope is supplied.
- **Logging:** `Logging: yes`, `scripts/gate.js` prints only the 8-key output JSON (and generic sanitized error strings on non-zero CLI exit), never logging `customer`, `customer_message`, `draft.text`, or filesystem paths. `scripts/eval.js` records case IDs, grades, and outputs without copying inputs or canaries. Any future wrapper persisting `rendered_text` must apply shop access and retention controls.
- **2am failure playbook (Night-time owner: `Larkspur Home customer-service lead`):**
  1. **Immediate containment:** Unset or change `COMMITMENT_GATE_PAUSED` to `"true"` (or remove `"false"`). Every call immediately returns `PAUSED` (`safe state`) with zero side effects.
  2. **Customer impact:** Zero customer-facing sends occur automatically; all support tickets stay in Shopify/helpdesk for morning human triage (`Default unrecognised: human`).
  3. **Diagnosis & recovery:** Escalate code/schema defects to `build lead` with the failing `case_id`, `policy_version`, and closed `reasons` array (never pasting customer PII into bug tickets). Fix records/templates or code, re-run `npm test`, and only then restore `COMMITMENT_GATE_PAUSED="false"`.
