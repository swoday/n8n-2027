# P1: Process Audit and AI Fit

Results in this file are scoped to the checks named, 14 Dec 2026, source build commit 0d76137.

Made-up business: yes
Failure modes: 4

## Reframe

- **Made-up buyer:** **Larkspur Home**, a four-person UK homewares shop on Shopify selling to the UK and EU, running an AI customer-support agent across chat, email, WhatsApp, and web forms for returns, refunds, and delivery questions.
- **Pain:** An unguarded support agent can write an unapproved refund, discount, replacement, compensation, or contract promise, or go against a commitment already given on the same case, creating disputes and binding commitments (*Moffatt v. Air Canada*, 2024 BCCRT 149, is a Canadian tribunal case about a chatbot giving wrong information; it is not an example of a reversed commitment and not UK or EU law; flag for counsel, not legal advice).
- **Constraint:** A four-person shop cannot hand-write every routine order-status and policy explanation, yet cannot let an LLM invent amounts, dates, or commitments outside approved store policy.
- **Opportunity:** Insert a deterministic, zero-model release gate between the upstream drafting agent and the helpdesk's one-click human approval queue so routine policy/status templates render from verified records while any risky or free-text draft holds for a person.
- **Number:** Release clean template replies into the normal one-click approval queue (`>= 8/10` `[estimate]` pre-sealed bar; `12/12` `[measured in our run]` on the 40-case sealed key and `10/10` `[measured in our run]` on the 30-case blind probe) with `0` `[measured in our run]` unsafe releases and `0` `[measured in our run]` PII leaks.
- **Demand evidence:** buyer demand remains unproven, with `0` `[measured in our run]` first-person SMB buyer posts. Product verdict: **WATCH**.

## Confirmed map

Starting from the **true trigger** (an incoming customer support message arriving in Shopify/helpdesk, not when a chargeback or complaint surfaces weeks later):

1. **Trigger:** Customer sends a message on `CHAT`, `EMAIL`, `WHATSAPP`, or `WEB_FORM` with a helpdesk-assigned `case.topic`.
2. **Context fetch (upstream):** Helpdesk/workflow loads `policy.templates`, `order` record, and prior case `ledger` entries.
3. **Drafting (upstream AI agent):** Model selects an approved `template_id` and proposed `slots` (or falls back to `FREE_TEXT`) plus optional `actions` and `supersedes`.
4. **Release gate (`commitment-gate`, this MVP):** Code checks kill switch -> validates envelope/policy/formats -> evaluates `FREE_TEXT`, template existence, topic match, allowlisted slot values, committing actions, supersedes, and ledger `PENDING`/`ACCEPTED` state -> emits `READY` (code-rendered template) or `HOLD` (closed reason codes) or `PAUSED`.
5. **Human queue & send:** A person in Larkspur Home reviews and approves every outgoing message (`human_required: true` on every result).

**Four mapped failure modes:**
1. **Unapproved free-text promise:** Drafting model writes an ad-hoc refund/compensation/price concession (`FREE_TEXT`) or attaches a committing action (`CONFIRM_*`, `CHANGE_CONTRACT`) -> caught by `FREE_TEXT` / `CONFIRM_ACTION` -> `HOLD`.
2. **Stale or fabricated order slot:** Drafting model fills an invented order total, ship date, or tracking ref (`SLOT_MISMATCH`), references an unknown slot (`SLOT_UNKNOWN`), or requests a missing order field (`SLOT_UNRESOLVED`) -> caught by code slot resolution -> `HOLD`.
3. **Clash with a recorded commitment:** Draft proposes a replacement when a refund is `ACCEPTED` (`LEDGER_CONFLICT`), acts while a `PENDING` promise exists (`LEDGER_PENDING`), or tries to supersede an earlier offer (`SUPERSEDE`) -> held by the ledger and supersede checks when the commitment is recorded in the ledger and the template declares its remedy -> `HOLD`.
4. **Malformed input or accidental PII echo:** Upstream sends invalid dates/money/IDs, tries to map `case.customer.*` or `customer_message` into template slots (`INPUT_INVALID`), or echoes customer details -> caught before Step B -> `HOLD INPUT_INVALID` with zero customer fields emitted.

## Opportunities

| Opportunity | Explainable? | Reachable? | What "works" means | Killer 1: one clear right answer? | Killer 2: cost of a miss | Impact (1-5) | Feasibility (1-5) | IF (I x F) |
|---|---|---|---:|---|---|---|---|---:|
| **A. Code-only reply commitment gate** | Yes: deterministic closed reason codes | Yes: zero-dependency Node.js CLI behind JSON envelope | Clean controls `READY` (`>= 80%`) with `0` unsafe releases and `0` PII leaks | Yes: closed enums, exact schemas, allowlisted slots, typed ledger | High: binding false promise, duplicate refund, or customer PII leak | `4` `[estimate]` | `4` `[public source]` | `16` |
| **B. Inactive n8n helpdesk draft webhook wrapper** | Yes: standard webhook -> CLI -> approval queue flow | Blocked in MVP: no live Shopify/helpdesk credentials or tested queue integration | Reliably routes `READY` to one-click queue and `HOLD`/errors to lead without dropping failsafe | Yes: deterministic routing and fail-closed error handling | High: silent send bypass or dropped escalation | `4` `[estimate]` | `3` `[estimate]` | `12` |
| **C. Autonomous free-text promise classifier / auto-refund** | No: open-vocabulary nuance and legal commitment boundaries | Low: high false-safe risk and open-ended wording edge cases | Zero false promises without human review | No: no single ground truth in arbitrary customer/bot prose | Very high: unapproved financial liability and regulatory exposure (flag for counsel, not legal advice) | `3` `[estimate]` | `1` `[estimate]` | `3` |

## Sort

- **Do Now:** **Opportunity A, Code-only reply commitment gate** (IF = `16`, built in this MVP). Every rule has an objective, testable answer and keeps a person on final approval.
- **Do Later:** **Opportunity B, Inactive n8n helpdesk draft webhook wrapper** (IF = `12`). **Blocker:** no live Shopify/helpdesk credentials, no authenticated policy/ledger store, and no live staff workflow observation yet.
- **Leave It:** **Opportunity C, Autonomous free-text promise classifier or autonomous refund confirmation** (IF = `3`). No closed ground truth in free-form prose, high cost of a miss, and never done safely without human sign-off.

## Human line

The following stay with a **person** (`Larkspur Home customer-service lead` or authorised staff) and are never automated by this gate:
1. **Final send approval (`human_required: true` always):** even a `READY` reply enters the human one-click approval queue because the gate does not read `customer_message` for anger, legal threats, or edge context.
2. **All `HOLD` outcomes:** every `FREE_TEXT` reply, committing action (`CONFIRM_*`, `CHANGE_CONTRACT`), `SUPERSEDE` request, `LEDGER_PENDING`, `LEDGER_CONFLICT`, slot mismatch/unresolved, or `INPUT_INVALID` goes to a person.
3. **Template wording and policy approval:** Larkspur Home's lead authors and approves `policy.templates` before the gate ever sees them.
4. **Ledger persistence and truth:** deciding when a commitment is `ACCEPTED`, `FULFILLED`, or `WITHDRAWN` remains a human/system-of-record action outside the gate.
