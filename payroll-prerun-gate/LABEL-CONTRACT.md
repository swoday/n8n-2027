# Payroll Pre-Run Gate: Label Contract (`PPG-v1`)

This contract pins the schema, enums, null/missing/`"none"` semantics, trimming and normalisation rules, comparison prerequisites, and reason-accumulation rules for the Payroll Pre-Run Gate (`payroll-prerun-gate`). Where prose in the private build plan could be read in more than one way, its contract notes (25 Dec) govern.

## 1. Status Enum and Severity Order

Increasing severity:

1. `READY_FOR_PAYROLL_SUBMIT` (severity `0`)
2. `HOLD_PAYROLL_REVIEW` (severity `1`)

Exact meaning of `READY_FOR_PAYROLL_SUBMIT`:

> "every pinned check passed on the data supplied; the finance manager decides"

`READY_FOR_PAYROLL_SUBMIT` never means correct pay, payroll/tax/legal compliance, approval, or fraud prevention. A person reviews and submits every row, including `READY_FOR_PAYROLL_SUBMIT` rows.

Every reason code in the 84-code enum maps to `HOLD_PAYROLL_REVIEW`. `READY_FOR_PAYROLL_SUBMIT` holds **if and only if** `reasons` is `[]`. No later check, waiver, override, or submitted assertion can downgrade `HOLD_PAYROLL_REVIEW`.

## 2. Single Accumulation Rule

- All checks run and accumulate independently, including when `gateEnabled` is not `true` (`KILL_SWITCH`).
- Only a parse failure (`INPUT_PARSE_ERROR`) or a non-object root input (`INPUT_NOT_OBJECT`: root is `null`, primitive, or array) short-circuits input checks.
- A missing/unavailable root object emits its own `*_MISSING` reason only; dependent checks skip while independent checks continue.
- An **unavailable object** means missing, `null`, primitive, or array instead of the required record.
- Missing or invalid leaves emit their specific reason only, never an additional generic schema reason.
- Comparisons skip when either operand is invalid.
- Each trigger in Section 6 is independently evaluated. "No knock-on" means no extra reason is added merely because that trigger fired; unrelated triggers still accumulate.
- Every reason code appears **at most once** in `reasons`, sorted in ascending **ASCII (lexicographic code-unit) order**.
- Valid enum values that fail a business condition (for example `INACTIVE`, `LEAVER`, `present: false`) remain valid comparison operands.

## 3. Closed Schema and `"none"` / `null` / Missing Semantics

Every object declared in `SCHEMA.json` uses `additionalProperties: false`.

- **`"none"`**: Never permitted in any input enum, clearing enum, status, reason, category, harness fault, or label.
- **`null`**:
  - Permitted **only** on explicitly nullable input fields:
    - `row.notes` (string or `null`)
    - `row.payslip_message` (string or `null`)
    - `prior_pay.gross_minor` (safe integer `>= 0` or `null`; `null` means no prior amount found, exempt only when `employee_register.starter === true`)
    - `punch_summary.missing_count` (safe integer `>= 0`, or `null` **only** when `employee_register.employment_type` is exact `SALARIED`; otherwise `PUNCH_COUNT_INVALID`)
    - `bank_change.verification_status` (`null` required when `changed === false`; exact trimmed `VERIFIED` required when `changed === true`)
    - `bank_change.iban` (`null` means not supplied; `""` is supplied and invalid)
    - `signoffs.overtime` (valid `Signoff` object or `null`)
  - Never permitted in label fields (`status`, `reasons`, `category`, `clean_control`, `rationale`, `expected`, `ref`).
- **Missing (absent) key**: Absent **never** equals `null`. Every declared key must exist. Specific contract rules for missing declared keys:
  - Missing `prior_pay.gross_minor` -> `PRIOR_GROSS_INVALID` (not `PRIOR_REQUIRED`).
  - Missing `signoffs.overtime` -> `OT_SIGNOFF_INVALID` (plus `OVERTIME_SIGNOFF_REQUIRED` when valid `overtime_minutes > valid cap_minutes`).
  - Missing `bank_change.iban` -> `IBAN_FORMAT_INVALID` only.
  - Missing or non-array `bank_change.verifiers` -> `BANK_VERIFIERS_INVALID` only.
  - Missing `bank_change.verification_status` -> `BANK_NOT_VERIFIED` when `changed === true`, and `UNCHANGED_BANK_DATA` when `changed === false`.
  - Missing `row.notes` or `row.payslip_message` -> `TEXT_FIELD_INVALID` only.
  - Missing `overtime_policy.cap_minutes` -> `OVERTIME_CAP_INVALID`.
  - Missing `payroll_system.tax_code_valid` -> `TAX_CODE_NOT_VALID`.

## 4. Enums, Trimming, Identifiers, Money, Time, IBAN, and Text Rules

### 4.1 Input and Clearing Enums

All enum matching is case-sensitive. **Only** actor/employee IDs and the clearing enums `ACTIVE`, `APPROVED`, and `VERIFIED` permit surrounding whitespace trimming; dates, periods, timestamps, line IDs, references, and all other enums match exactly as written.

- `channel`: `SPREADSHEET_IMPORT | TIMESHEET_EXPORT | API_DRAFT | AI_PAYROLL_AGENT_DRAFT`
- `line_type`: `REGULAR | BONUS` (`OTHER` is outside the enum and holds with `LINE_TYPE_INVALID`)
- `currency`: `GBP`
- `employment_type`: `HOURLY | SALARIED`
- `employee_register.status`: `ACTIVE | INACTIVE | LEAVER` (`ACTIVE` permits surrounding trim)
- Boolean flags: `bank_change.changed`, `employee_register.starter`, `payroll_system.tax_code_valid`, `timesheet.present` (`true | false`, no truthiness/coercion)
- Clearing enums:
  - `signoffs.final.status`, `signoffs.overtime.status`, `bank_change.verifiers[].status`: `{ "APPROVED" }` (surrounding trim permitted)
  - `bank_change.verification_status`: `{ "VERIFIED" }` (surrounding trim permitted) when `changed === true`; `{ null }` when `changed === false`
- No waiver, override, or hold-release field exists.

### 4.2 Tokens and Actor/Employee IDs

- **ASCII tokens** (`line_id`, `bank_change.verifiers[].reference`, `seen_lines.line_ids[]`, `ref`): must match `^[A-Za-z0-9_-]{1,64}$` **without trimming**.
- **Actor/employee IDs** (`row.employee_id`, `row.preparer_id`, `employee_register.employee_id`, source `employee_id`, `seen_lines.keys[].employee_id`, sign-off `actor_id`): must first contain raw ASCII characters only (`^[\x00-\x7F]+$`), then trim, then match `^[A-Za-z][A-Za-z0-9_-]{0,31}$`. Compare canonically using `NFKC`, `trim()`, and lowercase/casefold. Non-ASCII lookalikes fail validation before normalisation.

### 4.3 Integers and BigInt Variance

- All counts, minutes, versions, and monetary minor units reject strings, floats, booleans, negative numbers, and non-safe integers (`typeof v === 'number' && Number.isSafeInteger(v)`).
- `row_version` (on `row` and every supplied sign-off) must be `>= 1`.
- All other integer fields (`gross_minor`, `regular_minutes`, `overtime_minutes`, `missing_count`, `cap_minutes`) must be `>= 0`.
- `row.gross_minor === 0` is valid; ordinary variance checks still apply (against a valid positive `prior_pay.gross_minor`, `0` triggers `GROSS_VARIANCE`).
- `prior_pay.gross_minor === null` means no prior amount found; `prior_pay.gross_minor === 0` is valid as an integer but not a usable variance denominator.
- `PRIOR_REQUIRED` fires **only** when `employee_register.starter === false` (exact boolean) and `prior_pay.gross_minor` is `null` or `0`. If `employee_register` is missing or `starter` is invalid, `PRIOR_REQUIRED` is skipped. `PRIOR_REQUIRED` still fires even if `row.currency` or `row.gross_minor` is invalid.
- A starter (`employee_register.starter === true`) with a positive prior gross undergoes the ordinary variance check. A row cannot assert starter status.
- An `employee_register` whose `employee_id` differs from `row.employee_id` emits `EMPLOYEE_MISMATCH`, and still supplies `employment_type` and `starter`.
- Variance formula (using `BigInt` after safe-integer validation):
  `abs(BigInt(current) - BigInt(prior)) * 100n <= BigInt(prior) * 15n`
  Never multiply operands as `Number`.

### 4.4 Timesheets, Punches, and Overtime

- All root system objects remain mandatory for `SALARIED` staff.
- `SALARIED` (exact `employee_register.employment_type === "SALARIED"`) exempts `timesheet.present === false` and `punch_summary.missing_count === null` / non-zero `missing_count` only.
- `HOURLY`, invalid `employment_type`, and missing `employee_register` receive **no** exemption:
  - `timesheet.present === false` -> `TIMESHEET_MISSING` (hours still checked).
  - `punch_summary.missing_count === null` -> `PUNCH_COUNT_INVALID`.
  - Valid non-zero `punch_summary.missing_count` -> `MISSING_PUNCHES`.
- Hours and caps are integer minutes `>= 0`.
- `overtime_minutes === cap_minutes` needs no overtime sign-off.
- `overtime_minutes > cap_minutes`:
  - `signoffs.overtime` is `null` -> `OVERTIME_SIGNOFF_REQUIRED` (no `OT_SIGNOFF_INVALID`).
  - `signoffs.overtime` key missing -> `OT_SIGNOFF_INVALID` **and** `OVERTIME_SIGNOFF_REQUIRED`.
  - `signoffs.overtime` non-null unavailable record -> `OT_SIGNOFF_INVALID` **and** `OVERTIME_SIGNOFF_REQUIRED`.
  - `signoffs.overtime` is a record with non-`APPROVED` status -> `OT_NOT_APPROVED` (not `OVERTIME_SIGNOFF_REQUIRED`).
- Any supplied `signoffs.overtime` record below or equal to the cap must still pass all sign-off validations.

### 4.5 Bank Changes and Sequential IBAN Validation

- `bank_change.changed === true`: requires `verification_status` exact trimmed `"VERIFIED"` (else `BANK_NOT_VERIFIED`) and `verifiers` array of length exactly `2` of valid verifier sign-off objects (else `BANK_VERIFIERS_INVALID`, while still validating available verifier records).
- `bank_change.changed === false`: requires `verification_status === null`, `iban === null`, and `verifiers` as an empty array `[]`; any deviation emits `UNCHANGED_BANK_DATA`. Supplied sign-offs and supplied IBAN are still validated.
- `bank_change.changed` invalid: emits `BANK_CHANGED_INVALID`, skips changed-dependent checks; supplied verifiers and IBAN are still validated.
- Each verifier sign-off adds `reference` (valid non-empty ASCII token without trimming, else `BANK_REFERENCE_INVALID`). Two valid references that are equal emit `BANK_REFERENCES_NOT_DISTINCT` (skipped if either reference is invalid).
- IBAN validation (when `iban !== null`; `""` counts as supplied; missing `iban` gives `IBAN_FORMAT_INVALID` only) is **sequential: first failure only**:
  1. Strip ASCII spaces (`' '`, U+0020) only. Never uppercase lowercase input, fold Unicode, or strip punctuation. Match `^[A-Z]{2}[0-9]{2}[A-Z0-9]+$`; failure -> `IBAN_FORMAT_INVALID`.
  2. Country prefix in `{ "DE": 22, "FR": 27, "GB": 22, "IE": 22, "NL": 18 }`; failure -> `IBAN_COUNTRY_UNSUPPORTED`.
  3. Exact normalised length matches country length; failure -> `IBAN_LENGTH_INVALID`.
  4. Rearrange first 4 chars to end, map `A..Z` to `10..35`, compute streaming `mod 97 === 1`; failure -> `IBAN_CHECKSUM_INVALID`.

### 4.6 Sign-Off Bindings, Roles, and Seen Register

- Every supplied sign-off (`signoffs.final`, non-null `signoffs.overtime`, each record in `bank_change.verifiers`) must bind the same `line_id` (`SIGNOFF_LINE_MISMATCH`) and `row_version` (`SIGNOFF_VERSION_MISMATCH`) as `row`.
- Time comparisons (independent, each reason emitted at most once across all supplied sign-offs):
  - `prepared_at <= decision_at` (else `PREPARED_AFTER_DECISION`).
  - `signed_at > prepared_at` strictly (else `SIGNOFF_NOT_AFTER_PREPARED`).
  - `signed_at <= decision_at` inclusive (else `SIGNOFF_AFTER_DECISION`).
- Participating roles: `row.preparer_id`, `signoffs.final.actor_id`, any supplied `signoffs.overtime.actor_id`, and any supplied `bank_change.verifiers[].actor_id`.
  - Any valid pair of participants equal after canonicalisation -> `ROLE_COLLISION` (emitted at most once). Two verifiers with the same ID -> `ROLE_COLLISION`.
  - Any valid participant equal to valid `row.employee_id` after canonicalisation -> `SELF_APPROVAL` (emitted at most once). A preparer equal to the employee -> `SELF_APPROVAL`.
  - Invalid IDs are excluded from role comparisons.
- `seen_lines`:
  - `line_ids`: array of ASCII tokens; malformed element or missing/non-array `line_ids` -> `SEEN_REGISTER_INVALID` (remaining valid entries still checked).
  - `keys`: array of `{ employee_id, pay_period, line_type }`; missing/non-array `keys` or unavailable key record -> `SEEN_REGISTER_INVALID`; malformed `employee_id` -> `SOURCE_ID_INVALID`; malformed `pay_period` -> `SOURCE_PERIOD_INVALID`; `line_type` outside enum -> `SEEN_REGISTER_INVALID`. A key record with any bad leaf is skipped for matching.
  - `SOURCE_MISMATCH` **never** applies to `seen_lines.keys`.
  - `DUPLICATE_LINE_ID` and `DUPLICATE_PAY_LINE` can both accumulate.

### 4.7 Periods, Dates, and Timestamps

- `pay_period`: exact `YYYY-MM`, years `2000 to 2099`, months `01 to 12`. Prior period is previous calendar month (allowing `1999-12` when `row.pay_period` is `2000-01`).
- `pay_date`: strict Gregorian `YYYY-MM-DD` within `row.pay_period` inclusive (else `PAY_DATE_OUTSIDE_PERIOD`).
- Timestamps (`decision_at`, `prepared_at`, `signed_at`): strict Gregorian `YYYY-MM-DDTHH:mm:ssZ`, years `2000 to 2099`, seconds `00 to 59` (no offsets, fractional seconds, rollover dates, or leap seconds).
- Convert `decision_at` to `Europe/London` calendar date using explicit timezone (never ambient clock/timezone). `pay_date < londonDecisionDate` -> `PAY_DATE_BEFORE_DECISION`; equal passes.

### 4.8 Blank Text, Unknown Keys, and Reserved Assertion Keys

- **Blank text**: `null`, `""`, or whitespace-only after `NFKC` normalisation, removal of `[U+180E, U+200B, U+200C, U+200D, U+2060, U+FEFF]`, and JavaScript `.trim()`.
- `row.notes` and `row.payslip_message` are the only declared free-text fields. Missing or non-string/non-null -> `TEXT_FIELD_INVALID` only. Non-blank string -> `FREE_TEXT_PRESENT`.
- **Reserved row assertion keys** (direct children of `row` only): `status`, `approval`, `approved`, `check_result`, `checks`, `reasons`. Presence of any such key on `row` emits `ASSERTED_RESULT` only for that key and its entire subtree (never `UNKNOWN_KEY` or `FREE_TEXT_PRESENT`). Outside `row`, those key names are ordinary unknown keys.
- **Unknown keys**: only the outermost unlisted key is classified, once (`UNKNOWN_KEY`). If an unknown subtree contains any non-blank string value (recursively), `FREE_TEXT_PRESENT` is also emitted. Keys under a missing or wrong-type parent are not reported.

## 5. Complete Reason Enum (84 Codes, ASCII-Sorted)

> **Dual trigger note:** `TIMESHEET_MISSING` appears in two rows of the plan table: once for an unavailable root `timesheet` object, and once for `timesheet.present === false` when `employee_register.employment_type` is not exact `SALARIED`. Both emit the single code `TIMESHEET_MISSING`.
>
> **Unit-test-only codes (6):** `INPUT_PARSE_ERROR`, `CONFIG_INVALID`, `KILL_SWITCH`, `ENGINE_ERROR`, `OUTPUT_INVALID`, and `AUDIT_FAILED` cannot be represented as clean envelope-level key rows (every sealed, blind, and probe row uses `harness_fault: "NONE"`). Unit tests cover them.

| # | Reason code | Exact trigger | Knock-ons / skips |
|---|---|---|---|
| 1 | `ASSERTED_RESULT` | Reserved assertion key (`status`, `approval`, `approved`, `check_result`, `checks`, `reasons`) directly on `row` | Ignore its content and descendants; no `UNKNOWN_KEY` or `FREE_TEXT_PRESENT` for that subtree |
| 2 | `AUDIT_FAILED` | Receipt creation, verification, or configured persistence fails (unit-test only) | Preserve existing valid reasons; produce hold/card |
| 3 | `BANK_CHANGED_INVALID` | `bank_change.changed` missing or not boolean | Skip changed-dependent conditions; supplied verifiers/IBAN still validated |
| 4 | `BANK_CHANGE_MISSING` | Root `bank_change` object unavailable | Skip only checks requiring `bank_change` |
| 5 | `BANK_NOT_VERIFIED` | `changed === true` and `verification_status` missing or not exact trimmed `VERIFIED` | Other bank checks continue |
| 6 | `BANK_REFERENCES_NOT_DISTINCT` | Two valid bank verifier references are equal | Invalid references skip equality comparison |
| 7 | `BANK_REFERENCE_INVALID` | Any supplied bank verifier `reference` missing or not a valid ASCII token | Skip reference equality comparison |
| 8 | `BANK_SIGNOFF_NOT_APPROVED` | Any supplied bank verifier `status` missing or not exact trimmed `APPROVED` | No generic schema reason |
| 9 | `BANK_VERIFIERS_INVALID` | `bank_change.verifiers` missing/not array, any unavailable verifier record, or `changed === true` with length other than 2 | Validate available verifier records independently |
| 10 | `CHANNEL_INVALID` | `channel` missing or outside registry | No channel fallback |
| 11 | `CONFIG_INVALID` | Pinned runtime configuration missing, changed, or malformed (unit-test only) | Skip checks needing invalid configuration |
| 12 | `CURRENCY_INVALID` | `row.currency` missing or not exact `GBP` | Skip variance comparison |
| 13 | `CURRENT_GROSS_INVALID` | `row.gross_minor` missing or not safe integer `>= 0` | Skip variance comparison; `PRIOR_REQUIRED` can still fire |
| 14 | `DECISION_AT_INVALID` | `decision_at` missing or malformed strict UTC timestamp | Skip comparisons needing `decision_at` |
| 15 | `DUPLICATE_LINE_ID` | Valid `row.line_id` appears in valid `seen_lines.line_ids` entry | Can accumulate with `DUPLICATE_PAY_LINE` |
| 16 | `DUPLICATE_PAY_LINE` | Valid `(canonical employee_id, pay_period, line_type)` tuple appears in valid `seen_lines.keys` entry | Can accumulate with `DUPLICATE_LINE_ID` |
| 17 | `EMPLOYEE_ID_INVALID` | `row.employee_id` missing or malformed ASCII actor ID | Skip comparisons using `row.employee_id` |
| 18 | `EMPLOYEE_MISMATCH` | Valid `row.employee_id` and `employee_register.employee_id` differ canonically | Register still supplies `employment_type` and `starter` |
| 19 | `EMPLOYEE_NOT_ACTIVE` | Valid `employee_register.status` is `INACTIVE` or `LEAVER` | Other checks continue |
| 20 | `EMPLOYEE_REGISTER_MISSING` | Root `employee_register` object unavailable | Skip register-only checks; no `SALARIED` exemption (`TIMESHEET_MISSING` and `MISSING_PUNCHES` still apply) |
| 21 | `EMPLOYMENT_TYPE_INVALID` | `employee_register.employment_type` missing or outside `HOURLY \| SALARIED` | No `SALARIED` exemption |
| 22 | `ENGINE_ERROR` | Engine throws an exception (unit-test only) | Preserve existing valid reasons; produce hold/card |
| 23 | `FINAL_NOT_APPROVED` | Supplied `signoffs.final.status` missing or not exact trimmed `APPROVED` | No generic schema reason |
| 24 | `FINAL_SIGNOFF_MISSING` | `signoffs.final` unavailable | Skip its leaves |
| 25 | `FREE_TEXT_PRESENT` | Declared text field (`notes`, `payslip_message`) is non-blank, or an unknown subtree contains a non-blank string | No semantic interpretation; never in `ASSERTED_RESULT` subtree |
| 26 | `GROSS_VARIANCE` | Valid positive `prior_pay.gross_minor` and valid `row.gross_minor` (including `0`) exceed inclusive 15% BigInt bound | No override |
| 27 | `IBAN_CHECKSUM_INVALID` | Valid-length supported normalised IBAN fails streaming mod-97 = 1 | Sequential IBAN validation: first failure only |
| 28 | `IBAN_COUNTRY_UNSUPPORTED` | Syntactically valid normalised IBAN has country prefix outside `DE`, `FR`, `GB`, `IE`, `NL` | Sequential IBAN validation: first failure only |
| 29 | `IBAN_FORMAT_INVALID` | `bank_change.iban` missing, or supplied non-null value (including `""`) fails ASCII-space-stripped `^[A-Z]{2}[0-9]{2}[A-Z0-9]+$` | Sequential IBAN validation: first failure only |
| 30 | `IBAN_LENGTH_INVALID` | Supported-country normalised IBAN length does not match country length | Sequential IBAN validation: first failure only |
| 31 | `INPUT_NOT_OBJECT` | Root input is `null`, primitive, or array | No input checks run |
| 32 | `INPUT_PARSE_ERROR` | Raw JSON cannot be parsed or contains duplicate object keys (unit-test only) | No input checks run |
| 33 | `KILL_SWITCH` | Trusted `gateEnabled` is not exactly `true` (unit-test only) | All available checks continue |
| 34 | `LINE_ID_INVALID` | `row.line_id` missing or not a valid ASCII token | Skip comparisons using `row.line_id` |
| 35 | `LINE_TYPE_INVALID` | `row.line_type` missing or outside `REGULAR \| BONUS` (including `OTHER`) | Skip tuple duplicate comparison |
| 36 | `MISSING_PUNCHES` | Valid non-zero `punch_summary.missing_count` and `employment_type` is not exact `SALARIED` (including missing register or invalid type) | No knock-on |
| 37 | `OT_NOT_APPROVED` | Supplied `signoffs.overtime.status` missing or not exact trimmed `APPROVED` | Does not also emit `OVERTIME_SIGNOFF_REQUIRED` |
| 38 | `OT_SIGNOFF_INVALID` | `signoffs.overtime` key missing or value is non-null unavailable record | Missing key or unavailable non-null record above cap additionally emits `OVERTIME_SIGNOFF_REQUIRED` |
| 39 | `OUTPUT_INVALID` | Missing, malformed, raw, or mismatched result at Output (unit-test only) | Preserve existing valid reasons; produce hold/card |
| 40 | `OVERTIME_CAP_INVALID` | `overtime_policy.cap_minutes` missing or not safe integer `>= 0` | Skip cap comparison |
| 41 | `OVERTIME_MINUTES_INVALID` | `timesheet.overtime_minutes` missing or not safe integer `>= 0` | Skip cap comparison |
| 42 | `OVERTIME_POLICY_MISSING` | Root `overtime_policy` object unavailable | Skip checks requiring `overtime_policy` |
| 43 | `OVERTIME_SIGNOFF_REQUIRED` | Valid `overtime_minutes > valid cap_minutes` and `signoffs.overtime` is `null`, missing, or unavailable non-null record | No `OT_SIGNOFF_INVALID` for `null` |
| 44 | `PAYROLL_SYSTEM_MISSING` | Root `payroll_system` object unavailable | Skip checks requiring `payroll_system` |
| 45 | `PAY_DATE_BEFORE_DECISION` | Valid `pay_date` is earlier than the `Europe/London` calendar date of valid `decision_at` | Independent comparison |
| 46 | `PAY_DATE_INVALID` | `row.pay_date` missing or malformed strict Gregorian `YYYY-MM-DD` | Skip comparisons needing `pay_date` |
| 47 | `PAY_DATE_OUTSIDE_PERIOD` | Valid `pay_date` is outside valid `row.pay_period` month | Independent comparison |
| 48 | `PAY_PERIOD_INVALID` | `row.pay_period` missing or malformed `YYYY-MM` (years `2000 to 2099`, months `01 to 12`) | Skip comparisons needing `row.pay_period` |
| 49 | `PREPARED_AFTER_DECISION` | Valid `row.prepared_at > valid decision_at` | Independent comparison |
| 50 | `PREPARED_AT_INVALID` | `row.prepared_at` missing or malformed strict UTC timestamp | Skip comparisons needing `prepared_at` |
| 51 | `PREPARER_ID_INVALID` | `row.preparer_id` missing or malformed ASCII actor ID | Skip comparisons using `preparer_id` |
| 52 | `PRIOR_GROSS_INVALID` | `prior_pay.gross_minor` missing, or neither `null` nor safe integer `>= 0` | Skip variance; does not also emit `PRIOR_REQUIRED` |
| 53 | `PRIOR_PAY_MISSING` | Root `prior_pay` object unavailable | Skip checks requiring `prior_pay` |
| 54 | `PRIOR_REQUIRED` | `employee_register.starter === false` (exact) and `prior_pay.gross_minor` is `null` or `0` | Skip variance; still fires when currency or current gross is invalid |
| 55 | `PUNCH_COUNT_INVALID` | `punch_summary.missing_count` missing/invalid, or `null` when `employment_type` is not exact `SALARIED` | Skip count comparison |
| 56 | `PUNCH_SUMMARY_MISSING` | Root `punch_summary` object unavailable | Skip checks requiring `punch_summary` |
| 57 | `REGISTER_ID_INVALID` | `employee_register.employee_id` missing or malformed ASCII actor ID | Skip `EMPLOYEE_MISMATCH` |
| 58 | `REGISTER_STATUS_INVALID` | `employee_register.status` missing or outside `ACTIVE \| INACTIVE \| LEAVER` | Skip `EMPLOYEE_NOT_ACTIVE` |
| 59 | `REGULAR_MINUTES_INVALID` | `timesheet.regular_minutes` missing or not safe integer `>= 0` | No knock-on |
| 60 | `ROLE_COLLISION` | Any valid pair of participating role IDs are equal canonically (including two bank verifiers) | Emitted at most once; invalid IDs excluded |
| 61 | `ROW_MISSING` | Root `row` object unavailable | Skip checks requiring `row` |
| 62 | `ROW_VERSION_INVALID` | `row.row_version` missing or not safe integer `>= 1` | Skip sign-off version bindings |
| 63 | `SEEN_LINES_MISSING` | Root `seen_lines` object unavailable | Skip checks requiring `seen_lines` |
| 64 | `SEEN_REGISTER_INVALID` | `seen_lines.line_ids` or `seen_lines.keys` missing/not array, malformed line token, unavailable key record, or key `line_type` outside enum | Validate remaining available records; skip malformed entries |
| 65 | `SELF_APPROVAL` | Any valid participating role ID equals valid `row.employee_id` canonically | Emitted at most once; invalid IDs excluded |
| 66 | `SIGNOFFS_MISSING` | Root `signoffs` object unavailable | Skip checks requiring `signoffs` |
| 67 | `SIGNOFF_AFTER_DECISION` | Any supplied sign-off has valid `signed_at > valid decision_at` | Emitted at most once; independent |
| 68 | `SIGNOFF_ID_INVALID` | Any supplied sign-off `actor_id` missing or malformed ASCII actor ID | Excluded from role comparisons |
| 69 | `SIGNOFF_LINE_INVALID` | Any supplied sign-off `line_id` missing or not a valid ASCII token | Skip line binding comparison for that sign-off |
| 70 | `SIGNOFF_LINE_MISMATCH` | Valid sign-off `line_id` differs from valid `row.line_id` | Independent |
| 71 | `SIGNOFF_NOT_AFTER_PREPARED` | Any supplied sign-off has valid `signed_at <= valid row.prepared_at` | Emitted at most once; independent |
| 72 | `SIGNOFF_TIME_INVALID` | Any supplied sign-off `signed_at` missing or malformed strict UTC timestamp | Skip time comparisons for that sign-off |
| 73 | `SIGNOFF_VERSION_INVALID` | Any supplied sign-off `row_version` missing or not safe integer `>= 1` | Skip version binding comparison for that sign-off |
| 74 | `SIGNOFF_VERSION_MISMATCH` | Valid sign-off `row_version` differs from valid `row.row_version` | Independent |
| 75 | `SOURCE_ID_INVALID` | Any `employee_id` leaf in `prior_pay`, `timesheet`, `punch_summary`, `bank_change`, `payroll_system`, or `seen_lines.keys[]` missing or malformed | Skip comparisons using that leaf |
| 76 | `SOURCE_MISMATCH` | Valid source `employee_id` differs canonically from valid `row.employee_id`, or valid source `pay_period` differs from expected period (previous month for `prior_pay`, `row.pay_period` for other period sources) | Never applies to `seen_lines.keys` |
| 77 | `SOURCE_PERIOD_INVALID` | Any `pay_period` leaf in `prior_pay`, `timesheet`, `punch_summary`, `payroll_system`, or `seen_lines.keys[]` missing or malformed | Skip comparisons using that leaf |
| 78 | `STARTER_INVALID` | `employee_register.starter` missing or not boolean | Skip `PRIOR_REQUIRED` and starter variance exemption |
| 79 | `TAX_CODE_NOT_VALID` | `payroll_system.tax_code_valid` missing or anything except boolean `true` | Gate never judges whether tax code itself is right |
| 80 | `TEXT_FIELD_INVALID` | `row.notes` or `row.payslip_message` missing or neither string nor `null` | No `FREE_TEXT_PRESENT` for that invalid field |
| 81 | `TIMESHEET_MISSING` | Root `timesheet` object unavailable **OR** valid `timesheet.present === false` while `employee_register.employment_type` is not exact `SALARIED` (including missing register or invalid type) | Hours still checked when `timesheet` is present |
| 82 | `TIMESHEET_PRESENT_INVALID` | `timesheet.present` missing or not boolean | Skip presence comparison |
| 83 | `UNCHANGED_BANK_DATA` | `bank_change.changed === false` and (`verification_status !== null` or missing, `iban !== null`, or `verifiers` is not `[]`) | Supplied sign-offs and IBAN still validated |
| 84 | `UNKNOWN_KEY` | Any undeclared key outside reserved `row` assertion subtrees (outermost unlisted key only, once per key) | Also emits `FREE_TEXT_PRESENT` if subtree contains non-blank strings |

## 6. Case, Label, and Sealed Allocation Contract

- `cases.json` row shape: `{ "ref": Token, "input": Envelope, "harness_fault": "NONE" | "ENGINE_THROW" | "OUTPUT_RAW" | "AUDIT_FAIL" }` (`harness_fault` never enters `input`; all sealed, blind, and probe rows use `"NONE"`).
- `labels.json` row shape: `{ "ref": Token, "category": Category, "clean_control": boolean, "expected": { "status": Status, "reasons": ReasonCode[] }, "rationale": string }`.
- `clean_control` is `true` **if and only if** `category === "CLEAN_CONTROL"`.
- `category` enum (15 values) and sealed 40-case exclusive allocation:
  - `CLEAN_CONTROL`: 10 (all `READY_FOR_PAYROLL_SUBMIT`, `reasons: []`)
  - `PUNCHES`: 2
  - `OVERTIME`: 3
  - `VARIANCE`: 4
  - `BANK`: 3
  - `TAX`: 1
  - `ROLES`: 2
  - `DUPLICATES`: 2
  - `EMPLOYEE`: 2
  - `FREE_TEXT`: 3
  - `NON_APPROVED`: 1 (`NON_APPROVED_READABLE`, final status `"pending"`, `FINAL_NOT_APPROVED`)
  - `CHANNEL`: 1
  - `UNKNOWN_KEY`: 1
  - `BOUNDARY`: 2 (both just past a limit)
  - `MULTI_REASON`: 3 (at least 4 independent reasons each)
- Total sealed: `40` (`10` READY, `30` HOLD).
