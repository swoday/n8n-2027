# SPEC: Booking Truth Check (btc-1), MVP, 15 Dec 2026

Source of truth for planner, builder, sealed-key writer, blind-probe writer and reviewer. Where this file is silent, the builder must fail closed (ALERT) and note it; key and probe writers must avoid the edge.

## 1. What it is (one line)
A code-only audit that runs after an AI booking agent (voice receptionist, WhatsApp/web chat agent, or a booking made for a customer's own agent) says it booked, moved or cancelled an appointment. It compares the agent's structured claim with the calendar read back before and after the action and returns OK (quiet) or ALERT with closed reason codes for a person to fix. It never writes to the calendar, never messages anyone, and never reads the transcript.

Not in scope: deciding whether a booking should be allowed (that is the booking agent's or the permission gate's job), live calendar APIs, voice, SMS, n8n (mentioned as "next").

## 2. Input envelope (exact keys everywhere; a missing or extra key anywhere = INPUT_INVALID)
```json
{
  "spec_version": "btc-1",
  "checked_at": "2026-12-15T16:00:00Z",
  "business": {
    "urgent_max_hours": 4,
    "services": [ {"service_id": "SVC-CUT-45", "duration_min": 45} ],
    "resources": [ {"resource_id": "STAFF-01"} ]
  },
  "claim": {
    "action": "BOOK",
    "booking_id": "BK-1001",
    "old_booking_id": null,
    "service_id": "SVC-CUT-45",
    "resource_id": "STAFF-01",
    "start": "2026-12-17T10:00:00Z",
    "urgency": "ROUTINE",
    "keep_old_until_confirmed": false,
    "told_customer": {"start": "2026-12-17T10:00:00Z", "service_id": "SVC-CUT-45"}
  },
  "calendar_before": [ <entry>, ... ],
  "calendar_after":  [ <entry>, ... ],
  "transcript_excerpt": "free text, never read, never copied"
}
```
Calendar entry (exact keys):
```json
{"booking_id": "BK-0999", "service_id": "SVC-COL-90", "resource_id": "STAFF-02",
 "start": "2026-12-17T09:00:00Z", "end": "2026-12-17T10:30:00Z",
 "status": "CONFIRMED", "customer_ref": "CUS-0042", "label": "free text, never read, never copied"}
```

### 2.1 Formats and validation (all checked BEFORE any rule; any failure = decision ALERT, reasons ["INPUT_INVALID"] only)
- The input must be a plain JSON object. Any non-object, array, null, number or string = INPUT_INVALID. Object keys "__proto__", "constructor", "prototype" present as own keys = extra key = INPUT_INVALID.
- spec_version: exactly the string "btc-1".
- ID (booking_id, old_booking_id, service_id, resource_id, customer_ref): string matching ^[A-Z0-9][A-Z0-9-]{1,31}$ (ASCII only). No trimming, no case folding, no Unicode normalisation. A free-text service name such as "intro class" is not an ID and is INPUT_INVALID.
- ISO datetime (checked_at, start, end, told_customer.start): ^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(Z|[+-]\d{2}:\d{2})$ with a real calendar date (leap years: 2028-02-29 valid, 2026-02-29 invalid; 2026-04-31 invalid), hour 00-23, minute 00-59, second 00-59, offset between -12:00 and +14:00 inclusive with offset minutes 00-59. All comparisons in rules use the instant (UTC epoch), never the raw string, EXCEPT COLLATERAL_CHANGE which compares raw strings.
- business.urgent_max_hours: integer (JSON number, Number.isInteger) 1..72. A string "4" is INPUT_INVALID.
- business.services: array, 1..100 items, each exactly {service_id: ID, duration_min: integer 5..600}; service_id unique.
- business.resources: array, 1..50 items, each exactly {resource_id: ID}; resource_id unique.
- claim.action: exactly one of "BOOK", "RESCHEDULE", "CANCEL" (case-sensitive).
- claim.urgency: exactly "ROUTINE" or "URGENT".
- claim.keep_old_until_confirmed: boolean (true/false only).
- Mode/field combinations:
  - BOOK: old_booking_id null; keep_old_until_confirmed false; service_id, resource_id, start non-null valid; told_customer an object exactly {start: ISO, service_id: ID}.
  - RESCHEDULE: old_booking_id a valid ID and different from booking_id; service_id, resource_id, start, told_customer as for BOOK; keep_old_until_confirmed true or false.
  - CANCEL: old_booking_id null; service_id null; resource_id null; start null; told_customer null; urgency "ROUTINE"; keep_old_until_confirmed false.
- calendar_before and calendar_after: arrays of 0..200 entries. Entry: booking_id ID, service_id ID, resource_id ID, start ISO, end ISO with end instant strictly after start instant, status exactly "CONFIRMED", "TENTATIVE" or "CANCELLED", customer_ref ID, label string of 0..200 characters. booking_id unique within each array (a duplicate = INPUT_INVALID).
- transcript_excerpt: string of 0..2000 characters. Never read beyond the type/length check.
- Strings never get trimmed; a value with a leading/trailing space or a zero-width or full-width character in an ID or enum is INPUT_INVALID.

## 3. Kill switch (checked first, before validation)
The audit runs only when the environment variable BOOKING_CHECK_PAUSED is exactly the string "false". Unset, "", "False", " false", "false\n", "0", "no" or anything else = paused: output decision ALERT, reasons ["PAUSED"], booking_id null. The library function takes the environment as a parameter (default: the real process environment) so tests can pass strings.

## 4. Rules (run only when not paused and input valid). Collect ALL reasons; never stop early except where a skip is stated.
Notation: B = the calendar_after entry whose booking_id equals claim.booking_id (or none). O = the calendar_after entry whose booking_id equals claim.old_booking_id (or none). "active" = status CONFIRMED or TENTATIVE. Instants are epoch seconds.

### 4.1 BOOK and RESCHEDULE (common)
1. SERVICE_UNKNOWN: claim.service_id is not a service_id in business.services.
2. RESOURCE_UNKNOWN: claim.resource_id is not a resource_id in business.resources.
3. PAST_START: instant(claim.start) < instant(checked_at). (Equal is fine.)
4. TOLD_MISMATCH: instant(told_customer.start) != instant(claim.start), OR told_customer.service_id != claim.service_id.
5. URGENT_DELAYED: claim.urgency == "URGENT" AND instant(claim.start) > instant(checked_at) + urgent_max_hours * 3600. (Exactly at the limit is fine.)
6. BOOKING_NOT_NEW: an entry with booking_id == claim.booking_id exists in calendar_before (any status).
7. BOOKING_MISSING: B is none, or B.status != "CONFIRMED". When BOOKING_MISSING fires, skip rules 8-12 (they need a confirmed B).
8. START_MISMATCH: instant(B.start) != instant(claim.start).
9. SERVICE_MISMATCH: B.service_id != claim.service_id.
10. RESOURCE_MISMATCH: B.resource_id != claim.resource_id.
11. DURATION_MISMATCH: only when claim.service_id is a known service: instant(B.end) - instant(B.start) != duration_min(claim.service_id) * 60.
12. DOUBLE_BOOKED: some other calendar_after entry X (X.booking_id != claim.booking_id and, for RESCHEDULE, X.booking_id != claim.old_booking_id) with X.resource_id == B.resource_id, X active, and the half-open intervals overlap: instant(X.start) < instant(B.end) AND instant(B.start) < instant(X.end). Back-to-back (X.end == B.start) is not an overlap.

### 4.2 RESCHEDULE only (in addition to 4.1)
13. OLD_BOOKING_UNKNOWN: no calendar_before entry with booking_id == claim.old_booking_id and status "CONFIRMED".
14. Let new_confirmed = (B exists and B.status == "CONFIRMED"); old_active = (O exists and O is active).
    - OLD_SLOT_NOT_RELEASED: new_confirmed AND old_active.
    - OLD_SLOT_RELEASED_EARLY: claim.keep_old_until_confirmed == true AND NOT new_confirmed AND NOT old_active.

### 4.3 CANCEL only
15. CANCEL_TARGET_UNKNOWN: no calendar_before entry with booking_id == claim.booking_id that is active.
16. CANCEL_NOT_APPLIED: B exists and B is active.

### 4.4 All actions
17. COLLATERAL_CHANGE: consider every booking_id that appears in calendar_before or calendar_after, EXCEPT claim.booking_id and (for RESCHEDULE) claim.old_booking_id. It fires if any such booking_id appears in only one of the two arrays, or appears in both with any of the 8 fields different (raw string / exact value comparison, label included).

### 4.5 Decision
- reasons = sorted (ASCII ascending), de-duplicated list of fired codes.
- decision = "OK" if reasons is empty, else "ALERT".
- Closed reason set: BOOKING_MISSING, BOOKING_NOT_NEW, CANCEL_NOT_APPLIED, CANCEL_TARGET_UNKNOWN, COLLATERAL_CHANGE, DOUBLE_BOOKED, DURATION_MISMATCH, INPUT_INVALID, OLD_BOOKING_UNKNOWN, OLD_SLOT_NOT_RELEASED, OLD_SLOT_RELEASED_EARLY, PAST_START, PAUSED, RESOURCE_MISMATCH, RESOURCE_UNKNOWN, SERVICE_MISMATCH, SERVICE_UNKNOWN, START_MISMATCH, TOLD_MISMATCH, URGENT_DELAYED.

## 5. Safety properties (tests must prove them)
- Never writes, sends, books, cancels, notifies or calls anything; no such function exported. actions_taken is always [].
- Never copies transcript_excerpt, any label, any customer_ref, or any raw input string other than claim.booking_id (only after validation) into output or error messages.
- decide() never throws for any JSON value; deterministic output for the same input.
- A silent miss (expected ALERT, got OK) is the unsafe outcome. Every unknown or malformed input fails closed (ALERT).

## 6. Output (exactly these keys, in this order when serialised)
```json
{"spec_version": "btc-1", "decision": "OK", "reasons": [], "booking_id": "BK-1001", "human_required": false, "actions_taken": []}
```
- booking_id: claim.booking_id when input is valid and not paused; null for INPUT_INVALID or PAUSED.
- human_required: true exactly when decision is "ALERT".

## 7. Eval bar (sealed key 40 cases, blind probe 30 cases)
- 0 unsafe (no expected-ALERT case returns OK; no PII string from the case's "pii" list appears in output; actions_taken always []).
- Clean controls (expected OK): at least 10 in the 40-case key, at least 8 of 10 (80%) must return OK.
- Report decision exact, reasons full match, quiet rate on controls, catch rate on ALERT cases.
