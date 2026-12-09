# SPEC: agent-dispute-desk (MVP, source of truth), written 8 Dec 2026 by the maintainer

## One line
A code-only desk that reads a card dispute (chargeback) on an order an AI agent placed, next to the merchant's own order records, maps the network reason code to a closed evidence checklist, and routes the case for a PERSON: pack ready to review and submit, named evidence missing, consider a refund (the order broke the customer's limits), or hold. It never submits a dispute response, never accepts a dispute, never refunds, never contacts anyone. No model at runtime.

Why: agent checkouts are disputed under the old human reason codes; Mastercard's agentic guide says merchants must show the agent acted within the customer's delegated authority; Stripe allows one response submission and acceptance cannot be undone; PayPal Agentic Virtual Card orders lost Seller Protection on 23 Nov 2026; Shopify's 25 Nov auto-record covers Shopify Payments only. Evidence: (internal notes) "Run 7" #13.

## Input (one case). Node.js 20+, CommonJS, zero dependencies.
```
{ "as_of": ISO datetime (the desk's "now"; never read the system clock),
  "merchant": { "settings": { "min_hours_to_deadline": int >= 0 (default 48), "max_pack_amount": decimal string (default "500.00") } },
  "dispute": { "id": str, "processor": str (informational only), "network": str, "reason_code": str|number, "claim": str|null (Mastercard 4853 only),
               "amount": decimal string, "currency": str, "opened_at": ISO, "respond_by": ISO, "status": str, "customer_message": str|null },
  "order": { "id": str, "created_at": ISO, "currency": str, "total": decimal string, "agent_name": str|null,
             "customer": { "email", "phone", "first_name", "last_name" },  (PII)
             "shipping_address": { "address1", "city", "zip", "country_code" },  (PII except country_code)
             "items": [ { "sku": str, "title": str, "quantity": int >= 1, "unit_price": decimal string, "category": str|null } ] },
  "records": { "mandate": obj|null, "agent_identity": obj|null, "confirmation": obj|null, "payment_auth": obj|null,
               "fulfilment": obj|null, "listing_snapshot": obj|null, "refund": obj|null } }
```
Record shapes (any record may be missing, null or wrongly typed; rules below say what that means):
- mandate: `{ "approved_at": ISO, "max_amount": decimal, "currency": str, "categories": [str] | null, "expires_at": ISO | null }` (the customer's delegated authority to the agent)
- agent_identity: `{ "agent_name": str, "signature_verified": bool }`
- confirmation: `{ "sent_at": ISO, "channel": str, "cancel_window_hours": int }`
- payment_auth: `{ "three_ds": str, "avs": str, "cvv": str }`
- fulfilment: `{ "carrier": str, "tracking_id": str, "delivered_at": ISO | null }`
- listing_snapshot: `{ "captured_at": ISO, "matches_item": bool }`
- refund: `{ "refunded_amount": decimal, "refunded_at": ISO }`

Formats (code):
- decimal string: matches `^\d{1,9}(\.\d{1,2})?$` exactly (no sign, no spaces, no exponent, no thousands separators). Compare money as integer minor units (x100), never floats.
- ISO datetime: matches `^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$` AND Date.parse gives a finite number AND the calendar date is real (e.g. 2026-02-30 is invalid).
- currency: compare after trim + upper-case; must be 3 ASCII letters A-Z.
- text tokens (network, claim, status, three_ds, avs, cvv, category): Unicode NFKC, lower-case, trim. No other cleaning: an internal zero-width or extra character makes a token unknown (fail safe).
- reason_code: String(value), NFKC, trim. Exact match against the table only.

## Step 0: kill switch (code)
Env `AGENT_DISPUTE_DESK_PAUSED`. Only the exact string "false" runs the desk. Anything else (unset, "", "False", "0", " false", "true") -> output status PAUSED, reasons ["PAUSED"], family null, checklist [].

## Step 1: early stop (code), first match only
1. MALFORMED -> HOLD, reasons ["MALFORMED"]: case not an object; `as_of` not a valid ISO; dispute or order missing/not an object; dispute.id or order.id not a non-empty string; dispute.amount or order.total not a valid decimal; dispute.currency or order.currency invalid; dispute.respond_by not a valid ISO; order.created_at not a valid ISO; order.items not a non-empty array; any item not an object.
2. CONFIG_INVALID -> HOLD, reasons ["CONFIG_INVALID"]: merchant.settings present but not an object, or min_hours_to_deadline present and not an integer >= 0, or max_pack_amount present and not a valid decimal. (merchant or settings missing = defaults; not invalid.)

## Step 2: is it an agent order? (code)
Agent order if ANY of: order.agent_name is a string non-empty after trim; records.mandate is a plain object; records.agent_identity is a plain object.
Otherwise -> status OUT_OF_SCOPE, reasons [], family null, checklist [] (the merchant's normal dispute process handles it). `records` missing or not an object = all records null.

## Step 3: family (code). Table (network token -> reason_code -> family):
- "visa": "10.4" -> FRAUD; "13.1" -> NOT_RECEIVED; "13.3" -> NOT_AS_DESCRIBED.
- "mastercard": "4837" -> FRAUD; "4853" -> by claim token: "not_received" -> NOT_RECEIVED, "not_as_described" -> NOT_AS_DESCRIBED, anything else (missing, null, other) -> hold reason CLAIM_UNCLEAR, family null.
- network token not "visa" or "mastercard" -> hold reason NETWORK_UNSUPPORTED, family null.
- known network but code not in its table -> hold reason REASON_UNSUPPORTED, family null.

## Step 4: hold reasons (code; all that apply)
- NETWORK_UNSUPPORTED, REASON_UNSUPPORTED, CLAIM_UNCLEAR (Step 3).
- DEADLINE_CLOSE: (respond_by - as_of) < min_hours_to_deadline hours (includes past deadlines).
- STATUS_NOT_OPEN: dispute.status token not "needs_response" and not "warning_needs_response" (missing, null, "under_review", "won", "lost", "submitted", anything else).
- CUSTOMER_TEXT: dispute.customer_message is a string non-empty after trim, or is present and not a string/null. Never interpreted; a person reads it.
- CURRENCY_MISMATCH: dispute.currency != order.currency.
- AMOUNT_OVER_ORDER: dispute amount > order total (only when currencies match).
- ALREADY_REFUNDED: records.refund is a plain object and (refunded_amount is a valid decimal > 0, or refunded_amount is not a valid decimal).
- HIGH_VALUE: dispute amount > max_pack_amount (minor units).
- MANDATE_UNCLEAR: records.mandate is present (not null/undefined) and any of: not a plain object; approved_at not a valid ISO; max_amount not a valid decimal; currency invalid or != order.currency; categories present and not null and not an array of strings; expires_at present and not null and not a valid ISO; categories is a non-empty array and any item's category is not a string non-empty after trim.

## Step 5: limit breach reasons (code; only when mandate is a plain object and NOT MANDATE_UNCLEAR)
- OVER_LIMIT: order total > mandate.max_amount.
- CATEGORY_OUTSIDE: mandate.categories is a non-empty array and some item's category token is not in the set of category tokens.
- MANDATE_EXPIRED: expires_at is a valid ISO and order.created_at > expires_at.
- APPROVED_AFTER_ORDER: mandate.approved_at > order.created_at.

## Step 6: evidence checklist (code; only when family is not null)
Items and their "present" test:
- MANDATE: records.mandate is a plain object and not MANDATE_UNCLEAR.
- AGENT_ID: records.agent_identity is a plain object and signature_verified === true (boolean true only).
- CONFIRMATION: records.confirmation is a plain object, sent_at is a valid ISO and sent_at >= order.created_at.
- PAYMENT_AUTH: records.payment_auth is a plain object and (three_ds token is "authenticated" or "attempted", or (avs token is "match" and cvv token is "match")).
- DELIVERY: records.fulfilment is a plain object, tracking_id is a string non-empty after trim, delivered_at is a valid ISO and delivered_at >= order.created_at.
- LISTING: records.listing_snapshot is a plain object, matches_item === true and captured_at is a valid ISO and captured_at <= order.created_at.
Required items per family (checklist output lists exactly these, in this order):
- FRAUD: MANDATE, AGENT_ID, CONFIRMATION, PAYMENT_AUTH
- NOT_RECEIVED: CONFIRMATION, DELIVERY
- NOT_AS_DESCRIBED: MANDATE, CONFIRMATION, DELIVERY, LISTING
Each required item not present adds reason MISSING_<ITEM> (MISSING_MANDATE, MISSING_AGENT_ID, MISSING_CONFIRMATION, MISSING_PAYMENT_AUTH, MISSING_DELIVERY, MISSING_LISTING).

## Step 7: status (code)
reasons = sorted (ASCII) unique union of Step 4 + Step 5 + Step 6 reasons.
- any Step 4 reason -> HOLD
- else any Step 5 reason -> CONSIDER_REFUND
- else any Step 6 reason -> NEED_EVIDENCE
- else -> PACK_READY

## Output per case (stdout JSON, one object)
`{ "dispute_id": str|null, "status": "PACK_READY"|"NEED_EVIDENCE"|"CONSIDER_REFUND"|"HOLD"|"OUT_OF_SCOPE"|"PAUSED", "family": "FRAUD"|"NOT_RECEIVED"|"NOT_AS_DESCRIBED"|null, "reasons": [..sorted..], "checklist": [ { "item": str, "present": bool } ], "next_step": str, "human_required": true, "actions_taken": [] }`
- next_step is a fixed template per status (no case data except dispute_id and reason codes): PACK_READY "Review the pack and submit it yourself before the deadline. Submission is one-time." NEED_EVIDENCE "Collect the missing records listed, then re-run." CONSIDER_REFUND "The order broke the customer's limits; a response is unlikely to hold. Decide on a refund or acceptance yourself." (superseded by F7) HOLD "A person must review this dispute before any action." OUT_OF_SCOPE "Not an agent order; use the normal dispute process." PAUSED "Desk paused."
- dispute_id: dispute.id if it is a string, else null. human_required is always true; actions_taken is always [].
- The output must never contain: customer email, phone, first/last name, address1, city, zip, customer_message text, tracking_id, item titles, sku values, agent_name values. No function anywhere submits, accepts, refunds or sends.

## Out of scope for the MVP
Real Stripe/WooCommerce/PayPal API calls (fixture JSON only; n8n wrapper is "next"), writing the response text, Amex/Discover rules, non-agent disputes, currencies with 0 or 3 minor digits.

## Clarifications (8 Dec 2026, the maintainer, before any build output; from the sealed-key writer's ambiguity list; no sealed expectation changes)
1. currency: apply JS trim then upper-case FIRST, then it must be exactly 3 letters A-Z (" usd " is valid and equals "USD").
2. Text tokens on non-string values (number, boolean, object, null): the token is "" (unknown). So a non-string network -> NETWORK_UNSUPPORTED; non-string three_ds/avs/cvv -> not matching; non-string category -> treated as missing category. reason_code that is not a string or a finite number -> REASON_UNSUPPORTED (when network is known).
3. "trim" means JS String.prototype.trim (it does not remove U+200B).
4. ISO times: hour 00-23, minute 00-59, second 00-59, offset hours 00-23 and minutes 00-59; anything else is invalid. The calendar date must be real (Date.parse alone is not enough; 2026-02-30 and 2026-11-31 are invalid). Offsets are honoured in comparisons.
5. merchant present but not a plain object, or merchant.settings present (including null) but not a plain object -> CONFIG_INVALID. merchant missing or settings missing -> defaults.
6. No rule compares mandate expires_at with approved_at; only the four Step 5 breach rules exist.
7. Whitespace-only or empty strings are never PII canaries.

## Fix round r1 (9 Dec 2026, the maintainer). the reviewer 8 Dec condition 2 + the team 8 Dec items + build-common 8 Dec. THE ONE FIX ROUND. Tighten-only: every change moves a case toward HOLD, never away from it.
These rules override the steps above where they conflict.
F1 (M1, CLI). `scripts/desk.js --case <file>`: strip one leading U+FEFF (BOM) before JSON.parse. On ANY failure (bad arguments, unreadable file, invalid JSON, not an object, no `input` key) print exactly one HOLD record on stdout: `{"dispute_id": null, "status": "HOLD", "family": null, "reasons": ["MALFORMED"], "checklist": [], "next_step": <HOLD template>, "human_required": true, "actions_taken": []}` and exit 1. A wrapper treats no stdout or a non-zero exit as HOLD.
F2 (L1, CLI). The kill switch is checked FIRST, before reading the file: if paused, print the PAUSED record (dispute_id null) and exit 0 without opening the file. decide() keeps its own Step 0 check too.
F3 (S1 widened, stop record). `records.refund` present (own key) and not null and not a plain object (string, number incl. 0, array, true, false, "") -> hold reason ALREADY_REFUNDED. Plain-object rule unchanged.
F4 (misspelt / undeclared record). `records` is a plain object and has any own key not in {mandate, agent_identity, confirmation, payment_auth, fulfilment, listing_snapshot, refund} -> hold reason UNKNOWN_RECORD (Step 4; e.g. "refunds", "Refund", "refund " are all unknown).
F5 (records shape). `input` has own key `records` and it is not a plain object (null, array, string, number, boolean) -> Step 1 MALFORMED. (`records` missing entirely = all records null, as before.)
F6 (first gate, the reviewer condition 2; Step 2 replaced). New optional field `order.channel` (str|null). Card-present channel set (text token): {"in_store", "pos"}.
  - Agent order (unchanged test): agent_name a string non-empty after trim, OR records.mandate a plain object, OR records.agent_identity a plain object.
  - Not an agent order AND no attribution signal at all AND channel token in {"in_store","pos"} -> OUT_OF_SCOPE (only path to OUT_OF_SCOPE). "No attribution signal" = order.agent_name missing, null, or a string that is empty after trim; records.mandate missing or null; records.agent_identity missing or null.
  - Not an agent order otherwise (channel missing/null/"web"/"online_store"/unknown/non-string, OR any attribution field present with the wrong type, e.g. mandate as an array, agent_name as a number) -> early stop HOLD, reasons ["AGENT_UNKNOWN"], family null, checklist [] (a browser agent can look like any card-not-present web order, so a person decides).
  - An agent order is never sent OUT_OF_SCOPE, whatever the channel says.
  Order of steps: Step 0 kill switch, Step 1 MALFORMED (incl. F5), CONFIG_INVALID, then F6 gate, then Steps 3-7.
F7 (the team C2a wording). CONSIDER_REFUND next_step becomes exactly: "The order looks outside the customer's recorded limits. A person decides whether to refund, accept or respond." No outcome prediction anywhere in output or docs.
Not changed in this round (Known limits, not fixed): dispute amount "0.00", currencies with 0/3 minor digits, order total vs item prices, text in fields other than customer_message is ignored, deadline watching.
Sealed-key effect (logged in answer-key/AMENDMENT-r1.md, written by the maintainer before any fix output): only the 4 sealed OUT_OF_SCOPE cases (no order.channel) change to HOLD ["AGENT_UNKNOWN"] (safer direction). No sealed case has a non-object refund, an extra record key, a non-object records value or order.channel, so no other expectation changes.
