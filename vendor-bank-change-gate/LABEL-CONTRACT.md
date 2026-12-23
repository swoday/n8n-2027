# Supplier Bank-Change Verification Gate: Label Contract (`VBC-v1`)

Normative predicate ownership, normalisation, suppression, and label rules for `vendor-bank-change-gate`.
Contract version: `VBC-v1`. Synthetic demo only for **Bramley & Stone Builders Merchants Ltd** (AP coordinator: Priya).
`READY_FOR_CONTROLLER_UPDATE` means: "every pinned check passed on the data supplied; the controller decides". It never asserts genuine identity, fraud absence, safety, or compliance.

Where the earlier plan is ambiguous, the contract notes of 23 December govern and are encoded here word for word.

---

## 1. Output Label Shape and Status Order

Every evaluation produces an output object with exactly these two keys and no others (`additionalProperties: false`):

```json
{
  "status": "READY_FOR_CONTROLLER_UPDATE | HOLD_HUMAN_REVIEW",
  "reasons": []
}
```

- `status`: enum `READY_FOR_CONTROLLER_UPDATE` | `HOLD_HUMAN_REVIEW`.
- Severity order: `READY_FOR_CONTROLLER_UPDATE < HOLD_HUMAN_REVIEW`.
- `reasons`: required array of unique, ASCII-lexically sorted strings drawn strictly from the 47-reason closed union in Section 6.
- No singular `reason` field, no `null`, no missing field, and no `"none"` string anywhere in output labels.
- `reasons` is `[]` if and only if `status === "READY_FOR_CONTROLLER_UPDATE"`.
- `reasons` has at least one element if and only if `status === "HOLD_HUMAN_REVIEW"`.
- Every reason maps to `HOLD_HUMAN_REVIEW`. Nothing can clear or downgrade another reason.
- All independent checks run on every evaluation, including when the kill switch is active (`KILL_SWITCH`).

### Row shapes (dataset files)

- Case files (`cases.json`): `{ ref, input, harness_fault }`
  - `harness_fault`: enum `NONE` | `ENGINE_THROW` | `OUTPUT_RAW`. Consumed only by the test harness, never by `request`.
  - `input`: full envelope (or deliberately non-object value in malformed-input hold cases). Carries explicit `decision_at`. Never contains `category`, `label`, `expected`, or `rationale`.
- Label files (`labels.json`): `{ ref, category, clean_control, expected: { status, reasons }, rationale }`
  - `category`: closed enum `CLEAN`, `MANDATORY_HOLD`, `ACCOUNT_FORMAT`, `FREE_TEXT`, `NON_APPROVED_VALUE`, `UNKNOWN_CHANNEL`, `UNKNOWN_NESTED_KEY`, `MULTI_REASON`, `BOUNDARY`.
  - `clean_control`: boolean (`true` only for the clean-control rows).

---

## 2. Envelope Schema (Closed Allow-List)

`SCHEMA.json` encodes this contract with recursive `additionalProperties: false`. A JSON object excludes `null` and arrays.

- **Envelope keys (all required)**: `ref`, `decision_at`, `request`, `master`, `callback`, `approval`, `account_check`, `payment`.
- **`request` keys (all required)**: `ref`, `vendor_ref`, `requester_ref`, `requested_at`, `channel`, `sender_domain`, `reply_to_domain`, `spf`, `dkim`, `legal_name`, `bank_country`, `currency`, `account`, `text`.
- **`master` keys (all required)**: `vendor_ref`, `activity`, `created_at`, `legal_name`, `bank_country`, `currency`, `sender_domain`, `phone`, `last_change_at`, `other_accounts`.
- **`callback` keys (all required)**: `request_ref`, `vendor_ref`, `callback_status`, `callback_number_source`, `dialled_number`, `logger_ref`, `occurred_at`.
- **`approval` keys (all required)**: `request_ref`, `vendor_ref`, `approval_status`, `approver_ref`, `approver_name`, `approver_activity`.
- **`account_check` keys (all required)**: `request_ref`, `vendor_ref`, `account`, `account_check`.
- **`payment` keys (all required)**: `vendor_ref`, `run_status`, `run_amount_minor`, `unpaid_amount_minor`, `currency`.
- **`account` keys (all required)**: `type`, `iban`, `sort_code`, `account_number`, `routing_number`. Inapplicable fields must be `null`; applicable fields are required strings.
- **`master.other_accounts`**: required array of `{ vendor_ref, account }`, representing the complete supplied mock master snapshot. Inventory `vendor_ref` values must differ from the current vendor and must not duplicate one another.
- **`text` keys (all required, nullable strings)**: `notes`, `email_body`, `subject`, `quoted_text`, `attachment_text`, `other_reason`. No arbitrary prose fields exist elsewhere.

---

## 3. Input Enums and Clearing Values Only

No waiver or override field exists anywhere in the schema. Enum comparison permits trimming only and is case-sensitive.

| Field | Allowed enum values | Clearing value(s) |
|---|---|---|
| `request.channel` | `EMAIL`, `SUPPLIER_PORTAL`, `PHONE_NOTE`, `CSV_IMPORT` | Any registered channel (all use the same single entry; no auth exemptions) |
| `master.activity` | `ACTIVE`, `INACTIVE` | `ACTIVE` |
| `approval.approver_activity` | `ACTIVE`, `INACTIVE` | `ACTIVE` |
| `request.spf`, `request.dkim` | `PASS`, `FAIL` | `PASS` for both |
| `account.type` | `IBAN`, `UK_DOMESTIC`, `US_ACH` | Valid format, checksum, and matching country |
| `payment.run_status` | `OPEN`, `CLOSED` | Either (exposure cap checked per Section 7) |
| `callback.callback_status` | `CONFIRMED`, `UNCONFIRMED` | `CONFIRMED` |
| `callback.callback_number_source` | `MASTER_RECORD`, `REQUEST_EMAIL`, `OTHER` | `MASTER_RECORD` with equal normalised phones |
| `approval.approval_status` | `APPROVED`, `PENDING`, `REJECTED` | `APPROVED` with active, named, distinct approver |
| `account_check.account_check` | `FULL_MATCH`, `PARTIAL_MATCH`, `NO_MATCH`, `UNAVAILABLE` | `FULL_MATCH` |
| `bank_country` | `GB`, `DE`, `FR`, `US` | Valid and matching master & account rules |
| `currency` | `GBP`, `EUR`, `USD` | Valid and matching master (`payment.currency` must be `GBP`) |

---

## 4. Semantics of `"none"`, `null`, and `missing`

- **`"none"`**: No enum accepts `"none"`. Passing `"none"` in any enum fails that leaf's owning predicate. Passing `"none"` in a known `text` leaf counts as nonblank free text (`FREE_TEXT_PRESENT`). Passing `"none"` in `reasons` or `status` is invalid output.
- **`null`**:
  - Envelope `null`: `INPUT_NOT_OBJECT` (global short-circuit).
  - Container (`request`, `master`, `callback`, `approval`, `account_check`, `payment`) set to `null`: owning `*_MISSING` reason only; suppress dependent checks on that subtree.
  - `master.last_change_at: null`: **valid**: means no prior bank-detail change on record; clears `CHANGE_TOO_SOON` only.
  - Known `text` leaves set to `null`: **valid**: treated as blank.
  - Inapplicable `account` fields set to `null`: **required** for that account type (e.g. `iban: null` on `UK_DOMESTIC`).
  - Any other leaf set to `null` (refs, timestamps, enums, names, domains, phones, amounts, `other_accounts`, `text` object): fails its owning predicate (`SCHEMA_INVALID` only for `text` object or `other_accounts`).
- **`missing` (omitted property)**:
  - Missing container: owning `*_MISSING` reason only; suppress dependent checks on that subtree.
  - Missing `master.last_change_at`: `BAD_TIMESTAMP` (distinct from explicit `null`).
  - Missing `text` object or missing `text` leaf: `SCHEMA_INVALID`.
  - Missing `other_accounts`: `SCHEMA_INVALID`.
  - Missing applicable `account` field or missing inapplicable `account` field: `ACCOUNT_FORMAT`.
  - Missing any other leaf: fails its owning predicate only (specific reason wins over `SCHEMA_INVALID`).
- **Empty `other_accounts: []`**: valid: means no other account supplied in the mock master snapshot.

---

## 5. Normalisation and Format Rules

- **Refs** (`ref`, `*_ref`): trimmed ASCII matching `^[A-Za-z0-9_-]{1,64}$`.
- **Legal names** (`request.legal_name`, `master.legal_name`): NFKC, trim, collapse consecutive whitespace to a single space, length 1 to 120 characters, allowed characters only: Unicode letters (`\p{L}`), combining marks (`\p{M}`), digits (`\p{N}`), spaces, and `& ' . , ( ) / -`. Compare after uppercasing.
- **Approver names** (`approval.approver_name`): NFKC, trim, length 1 to 80 characters, allowed characters only: Unicode letters (`\p{L}`), combining marks (`\p{M}`), spaces, and `' . -`.
- **Domains** (`sender_domain`, `reply_to_domain`, `master.sender_domain`): trimmed, compared lowercase ASCII DNS hostname (labels 1 to 63 chars `[a-z0-9-]`, no leading/trailing hyphens, at least one dot, alpha/punycode TLD, total <=253 chars, no IP addresses, paths, schemes, or ports).
- **Phones** (`master.phone`, `callback.dialled_number`): strings containing only ASCII digits, spaces, `+`, `(`, `)`, or `-`. Strip non-digits; result must be non-empty. Compare exact digit strings; no inferred country prefix (`+44` and leading `0` do not match).
- **Blank**: `null`, `""`, or whitespace-only after NFKC normalisation and removal of zero-width characters `{U+180E, U+200B, U+200C, U+200D, U+2060, U+FEFF}`.
- **Timestamps**: real calendar RFC3339 instants with explicit timezone offset (`Z` or `±HH:MM`), seconds required, and at most millisecond precision (`.f` to `.fff`). Compare in UTC milliseconds; display in `Europe/London`. One day is exactly `86400000` ms, including across DST transitions. `decision_at` is explicit; never use ambient clock.
- **Accounts**:
  - `IBAN`: uppercase and remove ASCII spaces. Applicable: `iban` (string); `sort_code`, `account_number`, `routing_number` must all be `null`. Configured lengths: `GB` 22, `DE` 22, `FR` 27. Validate country-specific BBAN structure and ISO 13616 mod-97 checksum (`mod 97 === 1`). Valid checksum with prefix outside `{GB, DE, FR}` gives `ACCOUNT_FORMAT` only.
  - `UK_DOMESTIC`: applicable `sort_code` (6 ASCII digits after removing spaces/hyphens) and `account_number` (8 ASCII digits after removing spaces/hyphens); `iban`, `routing_number` must be `null`. Syntax only (not a UK modulus service). Requires requested `bank_country === "GB"`.
  - `US_ACH`: applicable `routing_number` (9 ASCII digits with ABA checksum `3*(d1+d4+d7)+7*(d2+d5+d8)+1*(d3+d6+d9) ≡ 0 (mod 10)`) and `account_number` (4 to 17 ASCII digits after removing spaces/hyphens); `iban`, `sort_code` must be `null`. Requires requested `bank_country === "US"`.
  - **Account identity for equality and reuse**: a `GB` IBAN and a `UK_DOMESTIC` account with the same sort code (`GB` IBAN characters 9 to 14, 0-based slice `[8,14]`) and account number (characters 15 to 22, 0-based slice `[14,22]`) are the **same** account. Other identities are the normalised IBAN, or US routing number + account number. Full identifiers stay in memory only; outputs/cards/audit carry last 4 only.
- **Amounts**: nonnegative safe integer minor units (`Number.isSafeInteger(v) && v >= 0`). Booleans, floats, and numeric strings are invalid.

---

## 6. Reason Ownership Table (Closed 47-Reason Union)

All 47 reasons map to `HOLD_HUMAN_REVIEW`. Specific reason wins over `SCHEMA_INVALID`: missing, null, malformed, or unlisted values in a leaf that has its own reason emit **that reason only**, never `SCHEMA_INVALID` as well. `SCHEMA_INVALID` is reserved for: missing/non-object `text`, missing/wrong-type `text` leaf, and missing/non-array/malformed `other_accounts` inventory or entry.

| Reason | Owning predicate |
|---|---|
| `ACCOUNT_CHECK_ACCOUNT_MISMATCH` | `account_check.account` parses validly, `request.account` parses validly, and their normalised identities differ. |
| `ACCOUNT_CHECK_MISSING` | `account_check` object missing, `null`, or not a JSON object. Suppresses `account_check` subtree checks. |
| `ACCOUNT_FORMAT` | Account missing, non-object, bad `type`, missing/non-null inapplicable fields, wrong length/structure/checksum, or valid IBAN prefix outside `{GB, DE, FR}`. |
| `ACCOUNT_NOT_FULL_MATCH` | `account_check.account_check` missing, wrong type, unlisted, or not `"FULL_MATCH"`. |
| `ACCOUNT_REUSED` | Valid requested account normalised identity matches any valid entry in `master.other_accounts` (including `GB` IBAN ↔ `UK_DOMESTIC` equivalence). |
| `APPROVAL_MISSING` | `approval` object missing, `null`, or not a JSON object. Suppresses `approval` subtree checks. |
| `APPROVAL_NOT_APPROVED` | `approval.approval_status` missing, wrong type, unlisted, or not `"APPROVED"`. |
| `APPROVER_INVALID` | `approval.approver_ref` invalid/missing, `approver_name` invalid/missing, or `approver_activity` invalid/missing/not `"ACTIVE"`. |
| `APPROVER_SEPARATION` | Valid `approver_ref` equals valid `requester_ref` or valid `logger_ref` (emitted once), OR `callback.logger_ref` is missing/invalid (independence cannot be established). |
| `AUDIT_FAILED` | Audit persistence fails (tested, not in answer keys). |
| `BAD_TIMESTAMP` | Missing or invalid RFC3339 timestamp on `decision_at`, `requested_at`, `created_at`, `last_change_at` (missing only; `null` is valid), or `occurred_at`, OR violated timestamp ordering (`created_at > requested_at`, `requested_at > decision_at`, `occurred_at <= requested_at`, `occurred_at > decision_at`, `last_change_at > requested_at`). Deduplicated. |
| `CALLBACK_MISSING` | `callback` object missing, `null`, or not a JSON object. Suppresses all `callback` subtree checks (including callback time/source/number/logger separation; requester separation still runs). |
| `CALLBACK_NOT_CONFIRMED` | `callback.callback_status` missing, wrong type, unlisted, or not `"CONFIRMED"`. |
| `CALLBACK_NUMBER` | `callback.dialled_number` or `master.phone` missing/invalid, or valid normalised digit strings differ. |
| `CALLBACK_SOURCE` | `callback.callback_number_source` missing, wrong type, unlisted, or not `"MASTER_RECORD"`. |
| `CALLBACK_TIME` | Valid `occurred_at` fails timing: `occurred_at <= requested_at`, `occurred_at > decision_at`, or `decision_at - occurred_at > 7 * 86400000` ms. |
| `CHANGE_TOO_SOON` | Valid non-null `last_change_at` fails `requested_at - last_change_at >= 30 * 86400000` ms (includes `last_change_at > requested_at`). |
| `CONFIG_INVALID` | Configuration missing or invalid (e.g., invalid freeze cap or cap currency). Tested, not in answer keys. |
| `COUNTRY_MISMATCH` | `request.bank_country` or `master.bank_country` missing/invalid, valid values differ, `UK_DOMESTIC` with requested country `!= "GB"`, or `US_ACH` with requested country `!= "US"` (emitted once). |
| `CURRENCY_MISMATCH` | `request.currency` or `master.currency` missing/invalid, or valid values differ. |
| `DKIM_NOT_PASS` | `request.dkim` missing, wrong type, unlisted, or not `"PASS"`. |
| `DOMAIN_MISMATCH` | `request.sender_domain` or `master.sender_domain` missing/invalid, or valid lowercase domains differ. |
| `ENGINE_ERROR` | Engine throws an exception (harness fault `ENGINE_THROW` expects `["ENGINE_ERROR"]` only). |
| `FREE_MAIL` | Valid `request.sender_domain` is listed in `config/domains.json` free-mail list. |
| `FREE_TEXT_PRESENT` | Any known `request.text` leaf is nonblank, OR any value under an unlisted/unknown key (at any depth) contains a nonblank string leaf. |
| `IBAN_COUNTRY_MISMATCH` | Valid `IBAN` (configured prefix) whose 2-letter prefix differs from valid `request.bank_country`. |
| `INPUT_NOT_OBJECT` | Envelope is not a plain JSON object (`null`, array, primitive). Sole global short-circuit: returns `["INPUT_NOT_OBJECT"]` only. |
| `KILL_SWITCH` | `gateEnabled !== true` in engine options (tested, not in answer keys). Independent checks still run. |
| `LINK_MISMATCH` | In `master`, `callback`, `approval`, `account_check`, or `payment`: a `request_ref` or `vendor_ref` is missing/malformed or differs from the valid corresponding `request` ref. Suppresses cross-object comparisons involving that object (see Section 7). |
| `MASTER_MISSING` | `master` object missing, `null`, or not a JSON object. Suppresses `master` subtree checks. |
| `NAME_MISMATCH` | `request.legal_name` or `master.legal_name` missing/invalid, or valid normalised names differ. |
| `OUTPUT_INVALID` | Result at Output is invalid, missing, or non-code (harness fault `OUTPUT_RAW` expects `["OUTPUT_INVALID"]` only). |
| `PAYMENT_CURRENCY_MISMATCH` | Valid `payment.currency` differs from valid `config.freezeCurrency` (`"GBP"`). Skips amount threshold comparison. |
| `PAYMENT_EXPOSURE_UNKNOWN` | Missing or invalid `payment.run_status`, `run_amount_minor`, `unpaid_amount_minor`, `payment.currency`, or invalid config cap / cap currency (emitted once per run). |
| `PAYMENT_FREEZE_CAP` | Valid `payment.currency === freezeCurrency` and either (`run_status === "OPEN"` and `run_amount_minor >= cap`) or (`unpaid_amount_minor >= cap` regardless of `run_status`). |
| `PAYMENT_MISSING` | `payment` object missing, `null`, or not a JSON object. Suppresses `payment` subtree checks. |
| `REF_INVALID` | Envelope `ref`, `request.ref`, `request.vendor_ref`, or `request.requester_ref` missing/malformed, or envelope `ref !== request.ref`. |
| `REPLY_TO_MISMATCH` | `request.reply_to_domain` missing/invalid, or valid `request.sender_domain` differs from valid `reply_to_domain`. |
| `REQUEST_ASSERTION` | Unlisted key inside `request` (at any depth) whose name is in the assertion list (Section 7). Always paired with `UNKNOWN_KEY` (and `FREE_TEXT_PRESENT` if value contains a nonblank string). |
| `REQUEST_MISSING` | `request` object missing, `null`, or not a JSON object. Suppresses `request` subtree checks. |
| `SCHEMA_INVALID` | `request.text` missing/not object, any `text` leaf missing or wrong type, or `master.other_accounts` missing/not array/malformed entry (bad shape, unknown key, invalid/current/duplicate `vendor_ref`, or malformed entry account). |
| `SPF_NOT_PASS` | `request.spf` missing, wrong type, unlisted, or not `"PASS"`. |
| `UNKNOWN_CHANNEL` | `request.channel` missing, wrong type, or not in `config/channels.json`. |
| `UNKNOWN_KEY` | Any unlisted key at any depth inside the envelope or nested objects. Values are traversed recursively; nonblank string leaves also emit `FREE_TEXT_PRESENT`. |
| `VENDOR_INACTIVE` | `master.activity` missing, wrong type, unlisted, or not `"ACTIVE"`. |
| `VENDOR_NOT_FOUND` | Valid `master.vendor_ref` differs from valid `request.vendor_ref` (always paired with `LINK_MISMATCH`). |
| `VENDOR_TOO_NEW` | Valid `created_at` and `requested_at` fail `requested_at - created_at > 30 * 86400000` ms (includes `created_at > requested_at`). |

---

## 7. Suppression, Assertions, Time & Exposure Rules

### Global short-circuit and container suppression
- Non-object envelope (`null`, array, string, number, boolean): returns `["INPUT_NOT_OBJECT"]` only.
- Missing/null/non-object container (`request`, `master`, `callback`, `approval`, `account_check`, `payment`): emits its `*_MISSING` reason only and skips dependent checks on that subtree; all other unrelated checks continue.
- Example: missing `callback` emits `CALLBACK_MISSING` only from that subtree (no callback time/source/number/logger separation knock-ons); approval-vs-requester separation still runs.

### `LINK_MISMATCH` cross-object suppression
- If a non-`request` container has a malformed or unequal `request_ref` or `vendor_ref`, emit `LINK_MISMATCH` for that container (for `master`, valid unequal `vendor_ref` also emits `VENDOR_NOT_FOUND`; malformed `master.vendor_ref` emits `LINK_MISMATCH` only).
- Skip every predicate comparing that container with another object. Its own enum, format, and presence checks still run:
  - Mismatched `master`: skip name, country, currency, domain, phone equality, account reuse, vendor age, and change interval; still check `activity` and field validity (`other_accounts` shape, etc.).
  - Mismatched `callback`: skip phone equality, callback timing, and logger separation; still check `callback_status`, `callback_number_source`, `dialled_number` format, `occurred_at` format, `logger_ref` validity.
  - Mismatched `approval`: skip both separation checks; still check `approval_status`, `approver_ref`, `approver_name`, `approver_activity`.
  - Mismatched `account_check`: skip account equality; still check `account_check` enum and `account` format.
  - Mismatched `payment`: exposure check still runs because it uses only `payment` fields and config.
- If a `request` ref is invalid (`REF_INVALID`), link comparisons against that invalid request value are skipped.

### Request assertions and unknown keys
- Assertion key names (at any depth inside `request` and not in schema):
  `status`, `decision`, `reasons`, `approval`, `approval_status`, `approved`, `callback`, `callback_status`, `account_check`, `verified`, `waiver`, `override`.
- Any assertion key emits `REQUEST_ASSERTION` + `UNKNOWN_KEY`. If its value holds a nonblank string leaf at any depth, also emit `FREE_TEXT_PRESENT`. Never consume assertion values as evidence.
- Any other unlisted key anywhere emits `UNKNOWN_KEY`, plus `FREE_TEXT_PRESENT` if its value holds a nonblank string leaf at any depth.

### Exact time and exposure boundaries (`1 day = 86400000 ms`)
- Ordering:
  - `created_at > requested_at` → `BAD_TIMESTAMP` + `VENDOR_TOO_NEW`.
  - `requested_at > decision_at` → `BAD_TIMESTAMP`.
  - `callback.occurred_at <= requested_at` or `callback.occurred_at > decision_at` → `BAD_TIMESTAMP` + `CALLBACK_TIME`.
  - `decision_at - callback.occurred_at > 7 * 86400000` (with valid ordering) → `CALLBACK_TIME` only.
  - `last_change_at > requested_at` → `BAD_TIMESTAMP` + `CHANGE_TOO_SOON`.
- Thresholds:
  - Vendor age (`requested_at - created_at`): **must be `> 30d`** (`30d` holds, `30d + 1 ms` clears, `30d - 1 ms` holds).
  - Callback age (`decision_at - occurred_at`): **must be `<= 7d`** (`7d` clears, `7d + 1 ms` holds; `occurred_at === requested_at` holds, `requested_at + 1 ms` clears subject to age; future callback holds).
  - Prior change interval (`requested_at - last_change_at`): **must be `>= 30d`** (`30d` clears, `30d - 1 ms` holds, `30d + 1 ms` clears; `null` clears this check only).
  - Payment exposure cap (`freezeCapMinor = 1000000`, `freezeCurrency = "GBP"`): inclusive (`999999` clears threshold, `1000000` and `1000001` hold). `run_amount_minor` checked only when `run_status === "OPEN"`; `unpaid_amount_minor` always checked. Amounts are **not** summed (known limit). Non-GBP `payment.currency` emits `PAYMENT_CURRENCY_MISMATCH` without cap comparison (no FX). Missing `run_status` holds even with zero exposure.

### Harness faults (not runtime inputs)
- `NONE`: run contract normally.
- `ENGINE_THROW`: expects `HOLD_HUMAN_REVIEW`, `["ENGINE_ERROR"]` only.
- `OUTPUT_RAW`: expects `HOLD_HUMAN_REVIEW`, `["OUTPUT_INVALID"]` only.
- `KILL_SWITCH`, `CONFIG_INVALID`, and `AUDIT_FAILED` are tested separately and are not in the 40-case or supplied probe keys.

---

## 8. Known Limits

- Phone formats are not converted across notations: `+44` and a leading `0` do not match, so mixed formats hold.
- Approval and account-check records carry no timestamp, so their age is not checked.
- A master phone number altered before the request is submitted is not detected by this gate.
- `run_amount_minor` and `unpaid_amount_minor` are compared individually against the cap and are not summed.
- UK domestic validation checks syntax only (not a UK modulus checking service).
- Domain `PASS` and account-check `FULL_MATCH` never prove authenticity; a compromised mailbox can still pass authentication checks.
- Holding all nonblank free text verifies structural wiring, not text interpretation or detection.
