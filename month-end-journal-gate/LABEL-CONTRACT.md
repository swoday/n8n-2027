# Month-End Journal Gate: Label Contract (MEJ-v1)

This document formalises the exact label, status, accumulation, knock-on, and skip contract for `month-end-journal-gate` (made-up business: Alder & Finch Engineering Ltd; synthetic data only). Where any prose summary could be ambiguous, the contract notes in the private build plan govern.

## Status Enum, Rank, and Accumulation

- Status enum and rank: `READY_FOR_CONTROLLER_POST` (0) `<` `HOLD_CLOSE_REVIEW` (1).
- `READY_FOR_CONTROLLER_POST` means: **every pinned check passed on the data supplied; the controller decides**. It makes no claim of correctness, compliance, approval, audit assurance, or fraud prevention.
- Every finding is accumulated without short-circuiting, except that a non-object envelope (absent, `null`, scalar, or array) returns `["INPUT_NOT_OBJECT"]` alone and stops.
- `reasons` is always an array of unique, ASCII-sorted codes from the closed 147-code enum below.
- `reasons` is `[]` if and only if `status` is `READY_FOR_CONTROLLER_POST`. Every reason maps to `HOLD_CLOSE_REVIEW`.
- Each reason code appears at most once even when multiple lines, rows, or leaves trigger it.
- Harness faults (`ENGINE_THROW`, `OUTPUT_RAW`, `AUDIT_FAIL`) run only after normal checks and append `ENGINE_ERROR`, `OUTPUT_INVALID`, or `AUDIT_FAILED` respectively while keeping all surviving normal reasons. On otherwise clean input, `OUTPUT_RAW` yields `["OUTPUT_INVALID"]`.

## Meaning of `"none"`, `"NONE"`, `null`, and Missing

| Token / state | Meaning in runtime inputs | Meaning in outputs / labels |
|---|---|---|
| `"none"` (lowercase) | Never clears anything. In `seen_register.duplicate_check`, it fails exact case-sensitive matching and triggers `DUPLICATE_CHECK_INVALID`. | Invalid reason / status. |
| `"NONE"` (uppercase) | Sole clearing value for `seen_register.duplicate_check` (after trimming), and the no-fault enum value for `harness_fault`. Never clears any other field. | Invalid in `reasons` arrays (`[]` is used for READY). |
| `null` | Equals absent **only** for `journal.reversal_date`, `journal.entity_from`, `journal.entity_to`, `journal.fx`, `calendar.reversal_period`, and `signoffs.second`. Counts as blank text in `journal.narration`, `journal.notes`, and `lines[].description`. Everywhere else it fails with its specific `MISSING` or `INVALID` table reason. | Invalid in `reasons` or `status`. |
| Missing / absent | Equals `null` **only** for the 6 optional-nullable keys listed above. Absent `narration`, `notes`, or `lines[].description` is `TEXT_FIELD_MISSING` (not blank). Any other missing required object or leaf produces its specific table reason. | Invalid in `reasons` or `status`. |

## Core Parsing, Boundary, and Skip Rules

1. **Object definition:** non-null JSON object, excluding arrays. An absent or `null` required object produces its own `*_MISSING` reason; any other non-object value produces its own `*_INVALID` reason. Descendant checks requiring that object skip; independent checks continue (including period checks when `journal` is missing).
2. **Trimming:** only enums, tokens, staff IDs, `evidence.reference`, and `seen_register` entries are trimmed. Dates (`YYYY-MM-DD`) and timestamps (`YYYY-MM-DDTHH:mm:ss.sssZ`) are matched as written; surrounding spaces make them invalid.
3. **Tokens & IDs:**
   - Tokens (`journal_id`, `idempotency_key`, `account_code`, `coa.accounts[].code`, period `ref`, `entity_from`, `entity_to`, register items): trimmed ASCII `/^[A-Z0-9][A-Z0-9_-]{0,31}$/`, compared case-sensitively.
   - `evidence.reference`: trimmed ASCII `/^EV-[A-Z0-9_-]{1,40}$/` (syntax only; does not prove authenticity).
   - `version` / `journal_version` / `rate_ppm`: positive safe integer (`1..9007199254740991`).
   - Staff IDs: reject any non-ASCII character before normalisation; then NFKC, trim, ASCII casefold, and require `/^[a-z][a-z0-9_]{2,31}$/`. Compare every valid pair among participating roles (`preparer`, `reviewer`, `approver`, and `second` whenever supplied). Emit `ROLE_COLLISION` at most once even if multiple pairs collide.
4. **Dates & timestamps:**
   - Calendar dates: strict real Gregorian `YYYY-MM-DD`, years `0001` to `9999`, no rollover.
   - Timestamps: strict real canonical UTC `YYYY-MM-DDTHH:mm:ss.sssZ`; no ambient clock. Convert `decision_at` to `Europe/London` calendar parts for posting-date and posting-period future checks.
   - Posting period `start`/`end` are inclusive (`start <= end`). `posting_date` must satisfy `start <= posting_date <= end`, `posting_date > lock_date`, and `posting_date <= londonDecisionDate`. `POSTING_PERIOD_FUTURE` fires when `start > londonDecisionDate` (equality is not future).
   - `prepared_at <= decision_at`. Every sign-off `signed_at` must satisfy `prepared_at < signed_at <= decision_at`. No ordering is required between reviewer and approver.
   - Reversal period has no future-period rule. Reversal date comparisons run only when `reverses === true`.
5. **Lines & exact arithmetic:**
   - `lines` must be an array with length `>= 2`. One valid line gives `TOO_FEW_LINES` and `BALANCE_MISMATCH`. An empty array gives `TOO_FEW_LINES` only.
   - A line missing either `debit` or `credit` key gives `LINE_AMOUNT_MISSING` (plus an amount reason if the other value is bad) and never `LINE_SIDE_INVALID`.
   - A two-sided line (both non-null) or zero-sided line (both null) gives `LINE_SIDE_INVALID`, plus an amount reason for each bad non-null value.
   - For each non-null amount, emit the first failing reason in order: type number (`LINE_AMOUNT_TYPE`), finite (`LINE_AMOUNT_NONFINITE`), integer (`LINE_AMOUNT_FRACTIONAL`), `>= 0` (`LINE_AMOUNT_NEGATIVE`), `> 0` (`LINE_AMOUNT_ZERO`), `<= Number.MAX_SAFE_INTEGER` (`LINE_AMOUNT_UNSAFE`).
   - Any malformed line, missing amount key, or invalid amount disables totals, `BALANCE_MISMATCH`, and `SECOND_MISSING` cap comparison. Bad `account_code` or `description` does not disable totals.
   - Exact sums use `BigInt`. Each side exceeding `Number.MAX_SAFE_INTEGER` triggers `TOTAL_DEBIT_OVERFLOW` / `TOTAL_CREDIT_OVERFLOW` and skips balance and cap comparisons. Otherwise unequal totals trigger `BALANCE_MISMATCH` (zero tolerance), without skipping the cap check.
6. **Cap & second sign-off:**
   - Pinned config: `{"base_currency":"GBP","timezone":"Europe/London","auto_ready_cap":100000,"entity_codes":["AF_UK","AF_EU"]}`.
   - Compares valid total debits against `auto_ready_cap`, even when totals do not balance. `>` requires `signoffs.second`; `===` does not. Any supplied `signoffs.second` is validated regardless of total. Missing/invalid `journal` or unavailable totals skips `SECOND_MISSING`.
7. **Unlisted keys & reserved submission assertions:**
   - Only the outermost unlisted key is classified, once.
   - Inside `journal`, keys `status`, `approval`, `approved`, `check_result`, `checks`, `waiver`, `override`, `hold_release` trigger `SUBMISSION_ASSERTION_PRESENT` instead of `UNKNOWN_KEY`; their entire values are ignored (never inspected as prose or clearance).
   - Any other unlisted key triggers `UNKNOWN_KEY`, plus `FREE_TEXT_PRESENT` if its value is or contains at any depth a non-blank string. Nested keys inside an unlisted subtree are not classified again.
   - Outside `journal`, the reserved names carry no special meaning. Unlisted keys under a missing or wrong-type parent are not reported.
8. **Text slots:**
   - `journal.narration`, `journal.notes`, and `lines[].description` accept `null` or string. Blank means `null`, `""`, or whitespace only after NFKC and removal of `U+200B` to `U+200D`, `U+2060`, and `U+FEFF`. Non-blank triggers `FREE_TEXT_PRESENT`. Never echo held text.
9. **FX:**
   - `GBP` + non-null `fx`: `FX_UNEXPECTED`, plus `FX_INVALID` if malformed, or plus `FX_MISMATCH` if well-formed with `base !== "GBP"` or `quote !== "GBP"`.
   - `EUR` or `USD`: `CURRENCY_NON_BASE`, plus `FX_MISSING` if absent/null, `FX_INVALID` if malformed, or `FX_MISMATCH` if well-formed with `base !== "GBP"` or `quote !== journal.currency`.
   - Missing key inside `fx` gives `FX_INVALID`. When `currency` is invalid, only `FX_INVALID` can still fire.
10. **Reversal:**
    - `reverses === true`: requires `reversal_date` and `reversal_period`, checks `reversal_date > posting_date`, `reversal_date > lock_date`, `reversal_period.start <= reversal_date <= reversal_period.end`, and `reversal_period.status === "OPEN"`.
    - `reverses === false`: any non-null `reversal_date` or `reversal_period` gives `REVERSAL_UNUSED_DATA` once, plus validity reasons for supplied values (`REVERSAL_PERIOD_NOT_OPEN` and `REVERSAL_PERIOD_RANGE_INVALID` included). Date comparisons do not run.
    - Invalid `reverses` flag, or missing/invalid `journal`: `REVERSAL_PERIOD_MISSING` and `REVERSAL_UNUSED_DATA` are skipped.
11. **Intercompany:**
    - `intercompany === true`: null or malformed `entity_from`/`entity_to` gives `ENTITY_FROM_INVALID`/`ENTITY_TO_INVALID`; valid codes not in `config.entity_codes` give `ENTITY_FROM_UNKNOWN`/`ENTITY_TO_UNKNOWN`; equal valid codes give `INTERCOMPANY_SAME_ENTITY`.
    - `intercompany === false`: any non-null code gives `INTERCOMPANY_UNUSED_DATA`, plus `ENTITY_E_INVALID` if malformed. `ENTITY_E_UNKNOWN` and `INTERCOMPANY_SAME_ENTITY` never fire.
    - Invalid `intercompany` flag: only `ENTITY_E_INVALID` for supplied malformed codes can fire.
12. **COA snapshot:**
    - Empty `accounts` array is valid but resolves no line (`ACCOUNT_MISSING`).
    - Any malformed row, invalid code, or duplicate valid code disables **all** account lookup comparisons globally (`ACCOUNT_*`).
    - Invalid `status`, `class`, or `restricted` on any row reports `COA_*_INVALID` and skips only that eligibility comparison for that row.
    - Valid inactive, archived, restricted, suspense, or control (`AR`, `AP`, `BANK`, `VAT`, `RETAINED_EARNINGS`) accounts hold only when referenced by a line.

## Expanded Reason Enum (147 Codes)

Prefixes expanded literally: `P` ∈ `{REVIEWER, APPROVER, SECOND}`, `T` ∈ `{POSTING, REVERSAL}`, `E` ∈ `{FROM, TO}`.

### Envelope, Schema, and Config (18)
| Reason code | Trigger | Knock-ons / skips |
|---|---|---|
| `INPUT_NOT_OBJECT` | Envelope absent, null, scalar, or array | Sole reason; stop |
| `UNKNOWN_KEY` | Outermost unlisted key (excluding reserved keys inside `journal`) | Non-blank string leaf inside subtree also gives `FREE_TEXT_PRESENT`; nested keys ignored |
| `SUBMISSION_ASSERTION_PRESENT` | Reserved assertion key inside `journal` | Ignore entire value; continue other checks |
| `JOURNAL_MISSING` / `JOURNAL_INVALID` | `journal` absent/null / non-object | Skip `journal` descendants, `SECOND_MISSING`, `REVERSAL_PERIOD_MISSING`, `REVERSAL_UNUSED_DATA`; periods still checked |
| `COA_MISSING` / `COA_INVALID` | `coa` absent/null / non-object | Skip `coa` descendants and account lookups |
| `CALENDAR_MISSING` / `CALENDAR_INVALID` | `calendar` absent/null / non-object | Skip `calendar` descendants and dependent date comparisons |
| `EVIDENCE_MISSING` / `EVIDENCE_INVALID` | `evidence` absent/null / non-object | Skip `evidence` descendants |
| `SIGNOFFS_MISSING` / `SIGNOFFS_INVALID` | `signoffs` absent/null / non-object | Skip sign-off descendants and `SECOND_MISSING` |
| `SEEN_REGISTER_MISSING` / `SEEN_REGISTER_INVALID` | `seen_register` absent/null / non-object or bad arrays/items | Skip register comparisons; present `duplicate_check` still validates |
| `CONFIG_MISSING` / `CONFIG_INVALID` | Config absent/null / non-object or bad pinned field | Skip affected config comparisons; `auto_ready_cap` validates separately when object exists |
| `CAP_INVALID` | `auto_ready_cap` missing/null/non-number/non-positive/unsafe | Skip threshold (`SECOND_MISSING`) comparison |

### Timestamps, Journal Scalars, and Dates (15)
| Reason code | Trigger | Knock-ons / skips |
|---|---|---|
| `DECISION_AT_INVALID` / `PREPARED_AT_INVALID` | Respective timestamp missing/null or invalid canonical UTC | Skip dependent comparisons |
| `PREPARED_AFTER_DECISION` | Valid `prepared_at > decision_at` | Continue sign-off comparisons |
| `JOURNAL_ID_INVALID` / `IDEMPOTENCY_KEY_INVALID` / `JOURNAL_VERSION_INVALID` | Respective leaf fails token/version rule | Skip comparisons using that leaf |
| `CHANNEL_INVALID` / `CURRENCY_INVALID` / `JOURNAL_REASON_INVALID` | Respective leaf missing/null or off enum | Skip comparisons using that leaf |
| `REASON_OTHER` | Trimmed `journal.reason === "OTHER"` | Other checks continue |
| `POSTING_DATE_INVALID` / `LOCK_DATE_INVALID` / `REVERSAL_DATE_INVALID` | Missing/null or malformed date (`reversal_date` required only when reversing; supplied non-null always validated) | Skip dependent comparisons |
| `POSTING_DATE_LOCKED` / `POSTING_DATE_FUTURE` | Valid `posting_date <= lock_date` / `> londonDecisionDate` | Independent of period checks |

### Periods (19)
| Reason code | Trigger | Knock-ons / skips |
|---|---|---|
| `POSTING_PERIOD_MISSING` / `REVERSAL_PERIOD_MISSING` | Required period absent/null | Skip that period's descendants |
| `POSTING_PERIOD_INVALID` / `REVERSAL_PERIOD_INVALID` | Supplied period non-object | Skip that period's descendants |
| `POSTING_PERIOD_REF_INVALID` / `REVERSAL_PERIOD_REF_INVALID` | Period `ref` fails token format | Other period checks continue |
| `POSTING_PERIOD_START_INVALID` / `REVERSAL_PERIOD_START_INVALID` | Period `start` invalid date | Skip range, containment, and future checks |
| `POSTING_PERIOD_END_INVALID` / `REVERSAL_PERIOD_END_INVALID` | Period `end` invalid date | Skip range and containment checks |
| `POSTING_PERIOD_STATUS_INVALID` / `REVERSAL_PERIOD_STATUS_INVALID` | Period `status` off enum | Skip `*_PERIOD_NOT_OPEN` |
| `POSTING_PERIOD_RANGE_INVALID` / `REVERSAL_PERIOD_RANGE_INVALID` | Valid `start > end` | Skip containment and future checks |
| `POSTING_PERIOD_NOT_OPEN` / `REVERSAL_PERIOD_NOT_OPEN` | Valid `status` is `CLOSED` or `LOCKED` | Other period/date checks continue |
| `POSTING_PERIOD_FUTURE` | Valid `posting_period.start > londonDecisionDate` | May coexist with `POSTING_DATE_FUTURE` |
| `POSTING_DATE_OUTSIDE_PERIOD` / `REVERSAL_DATE_OUTSIDE_PERIOD` | Valid date `< start` or `> end` | Inclusive endpoints clear |

### Lines and Amounts (15)
| Reason code | Trigger | Knock-ons / skips |
|---|---|---|
| `LINES_INVALID` / `TOO_FEW_LINES` / `LINE_INVALID` | Missing/non-array / length `< 2` / non-object row | Invalid array or row disables totals; valid rows still checked |
| `LINE_ACCOUNT_INVALID` | Line `account_code` missing/null/malformed token | Skip that line's lookup; totals still run |
| `LINE_AMOUNT_MISSING` / `LINE_SIDE_INVALID` | `debit` or `credit` key absent / both null or both non-null | Missing skips side check; either disables totals |
| `LINE_AMOUNT_TYPE` / `LINE_AMOUNT_NONFINITE` / `LINE_AMOUNT_FRACTIONAL` / `LINE_AMOUNT_NEGATIVE` / `LINE_AMOUNT_ZERO` / `LINE_AMOUNT_UNSAFE` | First failing test per non-null amount | Disable totals, balance, and cap checks |
| `TOTAL_DEBIT_OVERFLOW` / `TOTAL_CREDIT_OVERFLOW` / `BALANCE_MISMATCH` | Exact `BigInt` sum `> MAX_SAFE_INTEGER` / safe totals differ | Overflow skips balance and cap; mismatch does not skip cap |

### COA and Accounts (13)
| Reason code | Trigger | Knock-ons / skips |
|---|---|---|
| `COA_ACCOUNTS_INVALID` / `COA_ROW_INVALID` / `COA_CODE_INVALID` / `COA_DUPLICATE_CODE` | Non-array / non-object row / bad code / duplicate valid code | Disable all account lookup comparisons globally |
| `COA_STATUS_INVALID` / `COA_CLASS_INVALID` / `COA_RESTRICTED_INVALID` | Row field missing/null/invalid | Skip eligibility check for that invalid leaf only |
| `ACCOUNT_MISSING` / `ACCOUNT_INACTIVE` / `ACCOUNT_ARCHIVED` / `ACCOUNT_RESTRICTED` / `ACCOUNT_SUSPENSE` / `ACCOUNT_CONTROL` | Valid referenced code missing / `INACTIVE` / `ARCHIVED` / `restricted: true` / `SUSPENSE` / `AR,AP,BANK,VAT,RETAINED_EARNINGS` | Accumulate every applicable reason |

### Evidence (6)
| Reason code | Trigger | Knock-ons / skips |
|---|---|---|
| `EVIDENCE_STATUS_INVALID` / `EVIDENCE_REFERENCE_INVALID` | Status not `ATTACHED` / ref fails `EV-` pattern | Syntax only; not authenticity |
| `EVIDENCE_JOURNAL_ID_INVALID` / `EVIDENCE_VERSION_INVALID` | Bad ID or version | Skip corresponding mismatch comparison |
| `EVIDENCE_JOURNAL_MISMATCH` / `EVIDENCE_VERSION_MISMATCH` | Valid value differs from valid journal value | Independent |

### Roles and Sign-offs (35)
| Reason code | Trigger | Knock-ons / skips |
|---|---|---|
| `PREPARER_ID_INVALID` / `ROLE_COLLISION` | Bad `preparer_id` / any two valid participating IDs equal | Compare valid pairs even if another ID is invalid |
| `REVIEWER_MISSING`, `APPROVER_MISSING`, `SECOND_MISSING` | Required object absent/null (`SECOND_MISSING` only above valid cap) | Skip that sign-off's descendants |
| `REVIEWER_INVALID`, `APPROVER_INVALID`, `SECOND_INVALID` | Supplied non-null sign-off is non-object | Skip that sign-off's descendants |
| `P_ID_INVALID`, `P_STATUS_INVALID`, `P_TIME_INVALID`, `P_JOURNAL_ID_INVALID`, `P_VERSION_INVALID` (`P` = `REVIEWER`, `APPROVER`, `SECOND`) | Leaf fails staff-ID / `APPROVED` / timestamp / token / version check | Skip comparisons using that leaf |
| `P_TIME_NOT_AFTER_PREPARED`, `P_TIME_AFTER_DECISION`, `P_JOURNAL_MISMATCH`, `P_VERSION_MISMATCH` (`P` = `REVIEWER`, `APPROVER`, `SECOND`) | Valid time `<= prepared_at` / `> decision_at` / valid ID mismatch / valid version mismatch | Independent accumulation |

### Duplicates, Currency/FX, Reversal/Intercompany, Text, and Faults (26)
| Reason code | Trigger | Knock-ons / skips |
|---|---|---|
| `DUPLICATE_CHECK_INVALID` / `SEEN_JOURNAL_ID` / `SEEN_IDEMPOTENCY_KEY` | Not `NONE` / ID in register / key in register | Independent |
| `CURRENCY_NON_BASE` / `FX_MISSING` / `FX_UNEXPECTED` / `FX_INVALID` / `FX_MISMATCH` | `EUR`/`USD` / non-base without FX / `GBP` with FX / malformed FX / well-formed FX base/quote mismatch | Malformed FX skips match only |
| `REVERSAL_FLAG_INVALID` / `REVERSAL_NOT_AFTER_POSTING` / `REVERSAL_DATE_LOCKED` / `REVERSAL_UNUSED_DATA` | Flag not bool / reversing `<= posting_date` / reversing `<= lock_date` / false with non-null date or period | Supplied valid period still validated |
| `INTERCOMPANY_FLAG_INVALID` / `ENTITY_FROM_INVALID` / `ENTITY_TO_INVALID` / `ENTITY_FROM_UNKNOWN` / `ENTITY_TO_UNKNOWN` / `INTERCOMPANY_SAME_ENTITY` / `INTERCOMPANY_UNUSED_DATA` | Flag not bool / missing or bad code / code not in config / equal valid codes / false with non-null code | Membership needs valid config list |
| `TEXT_FIELD_MISSING` / `TEXT_FIELD_INVALID` / `FREE_TEXT_PRESENT` | Known slot absent / non-null non-string / non-blank text in known slot or unknown subtree | Do not echo text |
| `KILL_SWITCH` / `ENGINE_ERROR` / `OUTPUT_INVALID` / `AUDIT_FAILED` | `gateEnabled !== true` / engine exception / output schema or decision mismatch / audit failure | Append to surviving reasons; never lower HOLD |

## Row Shapes and Sealed Category Counts

- **Case row:** `{ ref, input, harness_fault }` (`harness_fault` ∈ `NONE, ENGINE_THROW, OUTPUT_RAW, AUDIT_FAIL`).
- **Label row:** `{ ref, category, clean_control, expected: { status, reasons }, rationale }`. `clean_control` is `true` iff `category === "CLEAN"`.
- **Gate output:** `{ ref, status, reasons, card, audit }`.
- **Audit event allow-list:** `{ ref, decision_at, status, reasons, gateEnabled, sourceDigest, configDigest, previousHash, hash }`.
- **Sealed 40-case counts:** `CLEAN` (10), `AMOUNTS` (4), `DATES_PERIODS` (3), `ACCOUNTS` (3), `EVIDENCE` (2), `ROLES_SIGNOFFS` (3), `CAP` (1), `DUPLICATES` (2), `CURRENCY_FX` (2), `REVERSAL_INTERCOMPANY` (2), `SCHEMA_CHANNEL` (3), `TEXT` (3), `ENGINE_OUTPUT` (1), `MULTI_REASON` (1). Total: 40 (10 READY, 30 HOLD).
