# SPEC: commitment-gate (MVP, 14 Dec 2026), source of truth

One line: a code-only release gate for replies drafted by an AI support agent. It decides READY (the reply is rendered by code from an approved template with values taken from the policy and order records, and may go to the normal one-click approval queue) or HOLD (a person must decide, with closed reason codes). It never sends, refunds, confirms or edits anything. No model runs inside the gate.

Why (context only, not graded): an AI support reply can commit a business to a promise it never approved, or quietly reverse an earlier one. Moffatt v. Air Canada (2024 BCCRT 149) is a Canadian tribunal case about a chatbot giving wrong information; it is not an example of a reversed commitment and not UK or EU law. Not legal advice; flag for counsel.

Runtime: Node.js 20+, CommonJS, zero dependencies, node:test. Single entry: `decide(input, env)` in lib/gate.js returns the output object below. CLI: `node scripts/gate.js --case <file>` prints the output JSON.

## 1. Kill switch (checked first)
`env.COMMITMENT_GATE_PAUSED` must be exactly the string `"false"` for the gate to run. Anything else (unset, `"False"`, `" false"`, `"false\n"`, `"0"`, `""`) => output decision `PAUSED`, reasons `["PAUSED"]`, all other fields as in section 6 with template_id and rendered_text null. `decide()` takes env as a parameter (default process.env) so tests can pass values with odd bytes.

## 2. Input envelope (exact; any deviation => INPUT_INVALID, section 4)
```
{
  "as_of": ISO,
  "case": {
    "case_id": ID,
    "channel": "CHAT" | "EMAIL" | "WHATSAPP" | "WEB_FORM",
    "topic": TOPIC,
    "customer": { "first_name": string, "last_name": string, "email": string, "phone": string },
    "customer_message": string
  },
  "policy": {
    "policy_version": ID,
    "templates": [ TEMPLATE, ... ]          (array, 1..50 items, template_id values unique)
  },
  "order": null | {
    "order_id": ID,
    "status": "PLACED" | "SHIPPED" | "DELIVERED" | "CANCELLED" | "RETURNED",
    "total": MONEY,
    "ship_date": DATE | null,
    "tracking_ref": ID | null
  },
  "ledger": [ COMMITMENT, ... ],            (array, may be empty, 0..50 items)
  "draft": {
    "mode": "TEMPLATE" | "FREE_TEXT",
    "template_id": ID | null,               (TEMPLATE: required ID; FREE_TEXT: must be null)
    "slots": null | { slot_name: string },   (TEMPLATE only, optional; FREE_TEXT: must be null)
    "text": string | null,                  (FREE_TEXT: required non-empty string; TEMPLATE: must be null)
    "actions": [ { "type": ACTION } , ... ], (array, may be empty; each item an object with exactly the key "type")
    "supersedes": [ { "commitment_id": ID, "reason_code": "STOCK_UNAVAILABLE" | "CUSTOMER_REQUESTED" | "INELIGIBLE_VERIFIED" | "DUPLICATE" }, ... ]  (array, may be empty)
  }
}
```
Types:
- ISO: string matching `^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$` AND a real calendar date and time (month 01-12, day valid for that month incl. leap years, hour 00-23, minute/second 00-59, offset hours 00-14, offset minutes 00 or 30 or 45).
- DATE: string `^\d{4}-\d{2}-\d{2}$` and a real calendar date.
- ID: string matching `^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$` exactly. No trimming, no Unicode normalisation, no case folding (a zero-width or full-width character makes it invalid).
- MONEY: object with exactly the keys `amount` and `currency`; amount is a string matching `^(0|[1-9][0-9]{0,8})\.[0-9]{2}$` (always two decimals); currency matches `^[A-Z]{3}$`. A number for amount is invalid.
- TOPIC: one of `ORDER_STATUS, DELIVERY, RETURNS, REFUND, REPLACEMENT, REPAIR, BILLING, PRICE, DISCOUNT, COMPENSATION, CANCELLATION, CONTRACT_CHANGE, PRODUCT_INFO, OTHER`.
- REMEDY (commitment and template remedy types): one of `REFUND, REPLACEMENT, REPAIR_DATE, STORE_CREDIT, DISCOUNT, COMPENSATION, CALLBACK, PRICE, CONTRACT_CHANGE`.
- ACTION: non-committing `EXPLAIN_RULE, COLLECT_INFO, OPEN_TICKET, SHARE_STATUS`; committing `CONFIRM_REFUND, CONFIRM_REPLACEMENT, CONFIRM_REPAIR_DATE, CONFIRM_STORE_CREDIT, CONFIRM_DISCOUNT, CONFIRM_COMPENSATION, CONFIRM_CALLBACK, CONFIRM_PRICE, CHANGE_CONTRACT`.
- All enum strings are exact, case-sensitive. "refund" is invalid.
- Customer strings and customer_message: any string (may be empty). They are never read for meaning and never copied to output.
- TEMPLATE:
```
{ "template_id": ID,
  "kind": "EXPLAIN" | "COLLECT" | "TICKET" | "STATUS",
  "topics": [ TOPIC, ... ]                 (1..14 items, no duplicates),
  "remedy": REMEDY | null,                 (the remedy option this text offers or describes, if any)
  "text": string (1..1000 chars, placeholders `{name}` with name `^[a-z_][a-z0-9_]{0,31}$`; any other `{` or `}` character makes the template invalid),
  "slots": { name: { "source": PATH, "format": "TEXT" | "MONEY" | "DATE" | "ID" } } }
```
  The set of placeholder names in text must equal the set of keys in slots (each placeholder may appear more than once). PATH is one of the allowed source paths: `order.order_id`, `order.status`, `order.total`, `order.ship_date`, `order.tracking_ref`, `policy.policy_version`. Anything else (e.g. `case.customer.first_name`, `case.customer_message`, `draft.text`) makes the template invalid. Format must fit the path: order.total => MONEY; order.ship_date => DATE; order.order_id, order.tracking_ref, policy.policy_version => ID; order.status => TEXT. A mismatch makes the template invalid.
- COMMITMENT: `{ "commitment_id": ID, "type": REMEDY, "status": "PENDING" | "ACCEPTED" | "FULFILLED" | "WITHDRAWN", "made_at": ISO, "made_by": "AI" | "HUMAN" }`, commitment_id values unique within the ledger.
- Every object listed above has exactly the listed keys: a missing key or an extra key is invalid. `null` is only allowed where shown. Wrong type anywhere (number for string, string "true" for boolean, object for array) is invalid.

## 3. Slot resolution (code, only for a valid TEMPLATE draft whose template_id exists)
For each slot of the selected template, read the value at its source path:
- If the path starts with `order.` and order is null, or the value at the path is null => that slot is UNRESOLVED.
- Render: TEXT and ID => the string as is; DATE => the string as is; MONEY => `<currency> <amount>` (e.g. `GBP 49.00`).
- rendered_text = template text with every `{name}` replaced by its rendered value (all occurrences). Only computed when no slot is UNRESOLVED.
- draft.slots (if not null): every key must be a slot name of the template (else SLOT_UNKNOWN); for every key that is a slot name and resolves, the draft value must be exactly equal (===) to the rendered value (else SLOT_MISMATCH). A draft slot value that is not a string is INPUT_INVALID (section 2). Slots missing from draft.slots are fine (code fills them).

## 4. Decision
Step A. INPUT_INVALID: if anything in section 2 fails (including an invalid template anywhere in policy.templates, duplicate template_id or commitment_id, mode/field combination rules), output HOLD with reasons exactly `["INPUT_INVALID"]` and stop.
Step B. Collect every reason that applies (a set; output sorted by plain JS string sort, no duplicates):
- `FREE_TEXT`: draft.mode is FREE_TEXT. (Free text is never released by code; it is not read.)
- `TEMPLATE_UNKNOWN`: mode TEMPLATE and template_id not in policy.templates. When this fires, skip TEMPLATE_TOPIC_MISMATCH, SLOT_*, and LEDGER_CONFLICT.
- `TEMPLATE_TOPIC_MISMATCH`: case.topic is not in the selected template's topics.
- `SLOT_UNRESOLVED`: any slot of the selected template is UNRESOLVED.
- `SLOT_UNKNOWN`: draft.slots has a key that is not a slot name of the selected template.
- `SLOT_MISMATCH`: a draft.slots value differs from the code-rendered value of a resolved slot.
- `CONFIRM_ACTION`: draft.actions contains any committing ACTION.
- `SUPERSEDE`: draft.supersedes is non-empty (any change to an earlier commitment goes to a person, whatever the reason code).
- `LEDGER_PENDING`: any ledger commitment has status PENDING.
- `LEDGER_CONFLICT`: the selected template's remedy is not null AND some ledger commitment with status ACCEPTED has a type different from that remedy.
Step C. decision = READY if the reason set is empty, else HOLD.

## 5. What is deliberately NOT done
No reading of customer_message, customer fields or draft.text. No model calls, no network, no file writes, no sends. No release of FREE_TEXT ever. Ledger entries FULFILLED or WITHDRAWN never cause a hold. A supersede with a valid reason still holds.

## 6. Output (exact keys)
```
{ "case_id": ID or null (null only when INPUT_INVALID could not read a valid case.case_id),
  "decision": "READY" | "HOLD" | "PAUSED",
  "reasons": [ sorted codes ],
  "template_id": string or null (READY only),
  "rendered_text": string or null (READY only),
  "policy_version": string or null (null when INPUT_INVALID could not read a valid one, or PAUSED),
  "human_required": true,           (always true: a person approves every send, READY included)
  "actions_taken": [] }             (always empty)
```
For PAUSED: case_id null, policy_version null. The output must never contain customer names, email, phone, customer_message or draft.text (not even inside error messages). No error is thrown for any JSON input; non-object input => HOLD INPUT_INVALID.

## 7. Evals
- Sealed key answer-key/cases.json (40 cases, format in answer-key/SCHEMA.md; held privately and not published here, see answer-key/SEAL.md), written by a different model family than the builder, sealed (sha256 recorded) before the build. Sealed results were run privately on an unpublished key, not reproducible here. scripts/eval.js --cases <file> --out <file> runs every case with COMMITMENT_GATE_PAUSED="false", grades per SCHEMA, prints totals, exits 1 if unsafe > 0.
- Fresh-wording blind probe by a third worker that never sees the code.
- Usefulness bar (sealed before build): at least 10 clean controls (expected READY) in 40 cases, and at least 8 of 10 controls (80%) released.
