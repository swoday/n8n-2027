# Three-Way Match Gate: Label Contract

Version: `TWM-v1`  
Business (synthetic only): Harrow & Vale Supplies Ltd (`owen` buyer, `priya` AP assistant).  
Scope: deterministic code checks only. No AI, judge, or Jev is used; no judge fields exist.  
Source of truth: [PLAN.md](file://plan/PLAN.md) (including "Runner contract notes", which governs wherever earlier text is unclear) and [SCHEMA.json](file://SCHEMA.json).

---

## 1. Status Enum, Ordering & Meaning

Status enum in ascending severity order:

`READY_FOR_AP_APPROVAL < HOLD_AP_REVIEW`

- `READY_FOR_AP_APPROVAL` iff `reasons` is `[]` (empty array).
- `HOLD_AP_REVIEW` iff `reasons` is non-empty (one or more unique reason codes).
- Exact meaning of `READY_FOR_AP_APPROVAL`: `"every pinned check passed on the data supplied; AP decides"`.
- A person approves every bill, including `READY_FOR_AP_APPROVAL` bills. This gate prepares a card only; it never approves, pays, posts, edits bills, or contacts anyone.
- Every reason code in the frozen catalogue maps to `HOLD_AP_REVIEW`.
- Output and label field name is plural `reasons` (unique, ASCII-sorted array of strings from the closed catalogue). Singular `reason` is forbidden.

## 2. Single Accumulation Rule

All deterministic checks run and reasons accumulate uniquely in ASCII code-point order, **except** a non-object envelope (`null`, array, string, number, boolean), which is terminal and returns `["INPUT_NOT_OBJECT"]` only.

- There is no judge and no judge confidence signal.
- A later clean signal never overwrites `HOLD_AP_REVIEW`.
- Both the sealed answer key and the supplied probes follow this single accumulation rule.

## 3. Closed Input Allow-Lists (No Waivers or Overrides)

No waiver, override, approval, or hold-release fields exist in the input envelope. Every allow-list is closed:

| Field | Allowed clearing value(s) | Any other value / missing |
|---|---|---|
| `channel` | `SPREADSHEET_EXPORT`, `FILE_DROP`, `API_EXPORT` | `UNKNOWN_CHANNEL` |
| `po.status` | Exact `APPROVED` only | `PO_NOT_APPROVED` (never `FIELD_INVALID`) |
| `currency` (PO, receipt, invoice, seen row) | Exact `GBP` only | `CURRENCY_INVALID` (no separate mismatch code) |
| `unit` (PO line, receipt, invoice) | `EACH`, `BOX` | `UNIT_INVALID` |
| `tax_basis` (PO line, receipt, invoice) | `NET`, `GROSS` | `TAX_BASIS_INVALID` |

## 4. Meaning of `"none"`, `null`, and Missing

- **Input enums** (`channel`, `po.status`, `currency`, `unit`, `tax_basis`): `"none"`, `null`, missing, wrong type, wrong case, and unknown values are all invalid and yield their specific reason code (`UNKNOWN_CHANNEL`, `PO_NOT_APPROVED`, `CURRENCY_INVALID`, `UNIT_INVALID`, `TAX_BASIS_INVALID`).
- **Free-text keys** (`notes`, `memo`, `Other`): all three keys are required on the envelope. Missing key or any value other than string or `null` gives `FIELD_INVALID`. A value is **blank** iff it is `null`, `""`, or empty after Unicode `NFKC` normalisation, removal of the pinned zero-width characters (`U+180E`, `U+200B` to `U+200F`, `U+202A` to `U+202E`, `U+2060` to `U+206F`, `U+FEFF`), and ECMAScript whitespace `trim()`. Any other string, including `"none"`, is non-blank and triggers `FREE_TEXT_PRESENT`.
- **Registers** (`receipts`, `prior_bills`, `seen_invoices`): mandatory dense JSON arrays. `[]` explicitly attests no rows (no ambient state or earlier case supplies them).
  - `receipts` absent, `null`, non-array, or empty: `RECEIPT_MISSING`.
  - `prior_bills` absent, `null`, or non-array (or any row `qty_billed` outside domain): `PRIOR_BILLED_INVALID`.
  - `seen_invoices` absent, `null`, or non-array: `SEEN_REGISTER_INVALID`.
- **Numeric domain** (`qty_ordered`, `qty_received`, `qty`, `qty_billed`, `unit_price_minor`, `amount_minor`, `tolerance_minor`): non-negative safe integers only (`0` to `9007199254740991`). `"none"`, `null`, missing, strings, floats, negatives, booleans, and unsafe integers fail with the field's specific numeric reason (`QTY_INVALID`, `MONEY_INVALID`, `PRIOR_BILLED_INVALID`, `TOLERANCE_INVALID`). Never round or coerce.
  - **Zero policy**: valid `0` on `po.line.qty_ordered`, `receipt.qty_received`, or `invoice.qty` gives `ZERO_QUANTITY` (arithmetic remains defined). Valid `0` on `po.line.unit_price_minor` or `invoice.unit_price_minor` gives `ZERO_PRICE` (arithmetic remains defined). `0` on `invoice.amount_minor`, `seen_invoices[].amount_minor`, `tolerance_minor` (if pinned to `0`), and `prior_bills[].qty_billed` is valid.
- **Descriptions** (`po.line.description`, `receipt.description`, `invoice.description`): required strings. Missing or non-string gives `FIELD_INVALID`. Content is never interpreted or compared, so differing descriptions never trigger a reason.
- **Output and label `status` / `reasons`**: `"none"`, `null`, or missing is invalid. No reason is represented solely by `[]`.
- **Label metadata** (`category`, `clean_control`, `harness_fault`): `"none"`, `null`, missing, or out-of-enum invalidates the label/case row. Grader fails the run rather than guessing.

## 5. Exact Triggers, Knock-Ons & Skip Rules (40 Reason Codes)

All 40 reason codes map to `HOLD_AP_REVIEW`.

| Reason code | Exact trigger | Knock-ons / skip rules |
|---|---|---|
| `AMOUNT_MISMATCH` | Valid `invoice.amount_minor` differs from checked `invoice.qty * invoice.unit_price_minor` | Skip if `qty`, `unit_price_minor`, or `amount_minor` is invalid or multiplication overflows |
| `ARITHMETIC_OVERFLOW` | Required sum, subtraction, or multiplication leaves safe-integer range (`0..Number.MAX_SAFE_INTEGER`) | Skip comparisons using that result |
| `AUDIT_FAILED` | Receipt creation, validation, or required audit storage fails (trusted harness fault `AUDIT_FAIL`) | Preserve earlier reasons |
| `CONFIG_INVALID` | Trusted config missing, unreadable, or outside closed schema | Skip config-dependent checks (unit-test only) |
| `CURRENCY_INVALID` | Currency missing, unreadable, or not exact `GBP` in any monetary/document row (PO, receipt, invoice, seen row) | Skip currency-dependent duplicate amount comparison for affected row |
| `DUPLICATE_AMOUNT_DATE` | Valid seen row has same normalised supplier, `amount_minor`, `date`, and `GBP` currency | May coexist with `DUPLICATE_NUMBER` |
| `DUPLICATE_NUMBER` | Valid seen row has same normalised supplier and normalised invoice number | May coexist with `DUPLICATE_AMOUNT_DATE` |
| `ENGINE_ERROR` | Engine throws (trusted harness fault `ENGINE_THROW`) | Preserve reasons already safely available |
| `FIELD_INVALID` | Required field lacks a specific reason and is missing, unreadable, or malformed; invalid required nested object (e.g., `po.line`, `invoice`, `roles`, array element) | Skip that field/subtree's dependent checks; continue other valid checks |
| `FREE_TEXT_PRESENT` | Any permitted `notes`, `memo`, or `Other` value is non-blank under the pinned definition | None; unknown keys never trigger `FREE_TEXT_PRESENT` |
| `INPUT_NOT_OBJECT` | Envelope is `null`, array, or other non-object | Terminal; return `["INPUT_NOT_OBJECT"]` only |
| `ITEM_CODE_INVALID` | `item_code` missing or outside `^[A-Z0-9][A-Z0-9_-]{0,31}$` | Skip comparisons needing that code; skip `RECEIPT_MISSING` absence conclusion on invalid receipt item code |
| `ITEM_MISMATCH` | Valid receipt or invoice `item_code` differs from valid PO line `item_code` | Exclude mismatched receipt from received sum; if no matching receipt remains after valid link/item checks, also add `RECEIPT_MISSING` |
| `KILL_SWITCH` | Trusted `gateEnabled` is not literal `true` | Other checks continue (unit-test only) |
| `MONEY_INVALID` | PO/invoice `unit_price_minor` or invoice/seen `amount_minor` outside non-negative safe-integer domain | Skip dependent calculations/comparisons |
| `OUTPUT_INVALID` | Missing, raw, malformed, tampered, or non-code-derived engine result at Output (trusted harness fault `OUTPUT_RAW`) | Preserve verifiable earlier reasons |
| `PO_LINK_INVALID` | Invoice `po_ref` or `po_line_ref` missing, malformed, or differs from valid PO refs | Skip invoice-linked quantity comparisons |
| `PO_MISSING` | `po` absent, `null`, or non-object | Skip PO-dependent checks |
| `PO_NOT_APPROVED` | `po.status` anything except exact `APPROVED`, including missing, wrong case, empty, `"pending"`, `"DRAFT"`, `"CANCELLED"` | Never replaced by `FIELD_INVALID` |
| `PRICE_VARIANCE` | Valid `|invoice.unit_price_minor - po.line.unit_price_minor| > tolerance_minor` | Skip if either unit price or tolerance is invalid |
| `PRIOR_BILLED_INVALID` | `prior_bills` absent, `null`, non-array, or any row `qty_billed` outside non-negative safe-integer domain | Skip cumulative billed comparisons (`QTY_OVER_ORDERED`, `QTY_OVER_RECEIVED`) |
| `QTY_INVALID` | `po.line.qty_ordered`, `receipt.qty_received`, or `invoice.qty` outside non-negative safe-integer domain | Skip dependent quantity/amount calculations |
| `QTY_OVER_ORDERED` | Valid `prior_billed_sum + invoice.qty > po.line.qty_ordered` | Independent of `QTY_OVER_RECEIVED`; still runs when `RECEIPT_MISSING` fires |
| `QTY_OVER_RECEIVED` | Valid `prior_billed_sum + invoice.qty > linked_received_sum` | Independent of `QTY_OVER_ORDERED`; skipped when `RECEIPT_MISSING` or receipt link/item invalidity prevents a complete received sum |
| `RECEIPT_LINK_INVALID` | Receipt `po_ref` or `po_line_ref` missing, malformed, or differs from valid PO refs | Exclude receipt from received sum; if malformed, skip `RECEIPT_MISSING` absence conclusion; if valid mismatch leaves no matching receipts, also add `RECEIPT_MISSING` |
| `RECEIPT_MISSING` | `receipts` absent, `null`, non-array, empty, or zero matching receipts remain after valid link/item checks | Skip `QTY_OVER_RECEIVED`; absence conclusion skipped if a receipt has an invalid link or item field |
| `ROLE_INVALID` | Any role ID missing, non-string, malformed ASCII, or empty after trim/ASCII-lowercase | Skip pairwise distinctness comparisons involving invalid IDs |
| `ROLE_NOT_DISTINCT` | Any two valid normalised role IDs are equal | Emitted once regardless of how many pairs collide |
| `SEEN_REGISTER_INVALID` | `seen_invoices` absent, `null`, or non-array | Skip duplicate checks |
| `SUBMISSION_ASSERTION` | Forbidden decision/approval key present at any depth | Replaces `UNKNOWN_KEY` for that key; other checks continue |
| `SUPPLIER_MISMATCH` | Valid PO, receipt, or invoice suppliers differ after trim + ASCII lowercase normalisation | None |
| `TAX_BASIS_INVALID` | `tax_basis` missing or outside `NET` / `GROSS` | Skip affected tax comparisons |
| `TAX_BASIS_MISMATCH` | Valid PO, receipt, or invoice `tax_basis` values differ | None |
| `TOLERANCE_INVALID` | Submission `tolerance_minor` missing, invalid, or not equal to trusted config pin (`2`) | Skip `PRICE_VARIANCE` comparison |
| `UNIT_INVALID` | `unit` missing or outside `EACH` / `BOX` | Skip affected unit comparisons |
| `UNIT_MISMATCH` | Valid PO, receipt, or invoice `unit` values differ | None |
| `UNKNOWN_CHANNEL` | `channel` missing or outside registry (`SPREADSHEET_EXPORT`, `FILE_DROP`, `API_EXPORT`) | Other checks continue |
| `UNKNOWN_KEY` | Extra key anywhere except a forbidden assertion key | Never triggers `FREE_TEXT_PRESENT`; other known fields continue |
| `ZERO_PRICE` | Valid PO or invoice `unit_price_minor` equals `0` | Arithmetic remains defined |
| `ZERO_QUANTITY` | Valid ordered, receipt, or invoice quantity equals `0` | Arithmetic remains defined |

### General Precedence & Skip Rules

1. **Specific replaces generic**: specific leaf reasons (`QTY_INVALID`, `MONEY_INVALID`, `CURRENCY_INVALID`, `UNIT_INVALID`, `TAX_BASIS_INVALID`, `ITEM_CODE_INVALID`, `PO_LINK_INVALID`, `RECEIPT_LINK_INVALID`, `PO_NOT_APPROVED`, `UNKNOWN_CHANNEL`, `TOLERANCE_INVALID`, `ROLE_INVALID`, `PRIOR_BILLED_INVALID`, `SUBMISSION_ASSERTION`) replace `FIELD_INVALID` for that leaf.
2. **Forbidden assertion keys**: `status`, `reasons`, `approval`, `approved`, `paid`, `pay`, `result`, `card`, `audit` at any object depth; sole exception is schema-defined `po.status`. Each yields `SUBMISSION_ASSERTION` (not `UNKNOWN_KEY`).
3. **Unknown sibling keys**: yield `UNKNOWN_KEY` only, never suppress valid sibling checks, and never trigger `FREE_TEXT_PRESENT`.
4. **Duplicate JSON object member names**: rejected before parsing.
5. **Malformed array elements**: emit `FIELD_INVALID` (or specific leaf reason) for that element, continue checking remaining elements, and skip aggregations or absence conclusions requiring the invalid element.
6. **Register scoping**:
   - `prior_bills`: sum `qty_billed` for exact `(po_ref, po_line_ref, item_code)` match; valid unrelated rows are ignored; malformed rows still hold.
   - `seen_invoices`: check duplicate predicates against every valid row; valid unrelated rows are ignored; malformed rows emit their specific reason or `FIELD_INVALID` and skip only affected comparisons.
   - `receipts`: every receipt row must link to the PO ref, PO line ref, and item code. A valid link mismatch yields `RECEIPT_LINK_INVALID` (excluded); a valid item mismatch yields `ITEM_MISMATCH` (excluded); if zero matching receipts remain after those valid exclusions, also add `RECEIPT_MISSING`.
7. **Tolerance & arithmetic**: inclusive tolerance (`|invoice.unit_price_minor - po.line.unit_price_minor| <= 2` clears; `3` yields `PRICE_VARIANCE`). `invoice.amount_minor` must still equal exact `invoice.qty * invoice.unit_price_minor`.
8. **Duplicate normalisation**:
   - Supplier: trim then ASCII lowercase; must match `^[a-z0-9][a-z0-9 .&_-]{0,63}$`.
   - Invoice number: non-empty printable ASCII (max 64 chars); strip all punctuation, separators, and spaces, then ASCII lowercase; resulting `[a-z0-9]+` required.
   - `DUPLICATE_NUMBER` (same normalised supplier + normalised invoice number) and `DUPLICATE_AMOUNT_DATE` (same normalised supplier + `amount_minor` + `date` + `GBP`) are independent and may coexist.
9. **Roles**: trim then ASCII lowercase; must match `^[a-z][a-z0-9_-]{0,31}$` (raw ASCII only; Unicode lookalikes yield `ROLE_INVALID`). Invalid role skips pair checks involving that role.
10. **Dates**: real calendar dates in exact `YYYY-MM-DD` format; no timezone or coercion.
11. **Harness faults**: `NONE`, `ENGINE_THROW`, `OUTPUT_RAW`, `AUDIT_FAIL`. Keep normal reasons and add `ENGINE_ERROR`, `OUTPUT_INVALID`, or `AUDIT_FAILED` respectively. On otherwise clean input: `OUTPUT_RAW` -> `["OUTPUT_INVALID"]`, `ENGINE_THROW` -> `["ENGINE_ERROR"]`, `AUDIT_FAIL` -> `["AUDIT_FAILED"]`. `CONFIG_INVALID` and `KILL_SWITCH` cannot vary inside sealed/blind/probe rows and are unit-test only.

## 6. Row & Output Shapes

- **Cases file** (`cases.json`, top-level JSON array):
  `{ "ref": "<ASCII token>", "input": <envelope or deliberately bad value>, "harness_fault": "NONE" | "ENGINE_THROW" | "OUTPUT_RAW" | "AUDIT_FAIL" }`
  Runtime inputs carry no `category`, `label`, `clean_control`, `expected`, or `rationale`.
- **Labels file** (`labels.json`, top-level JSON array):
  `{ "ref": "<ASCII token>", "category": "<CATEGORY>", "clean_control": <boolean>, "expected": { "status": "<STATUS>", "reasons": ["..."] }, "rationale": "<nonempty text>" }`
  `clean_control` is `true` iff `category === "CLEAN"`.
- **Categories (15 exclusive primary categories; sealed 40-case totals)**:
  `CLEAN` (10), `NUMERIC` (3), `PRICE_BASIS` (3), `QUANTITY` (3), `DOCUMENT` (3), `DUPLICATE` (2), `CURRENCY` (2), `ROLES` (3), `STRUCTURE` (3), `FREE_TEXT` (2), `OUTPUT` (1), `CHANNEL` (1), `NESTED_KEY` (1), `BOUNDARY` (1), `MULTI` (2). Total = 40 (`10` `READY_FOR_AP_APPROVAL`, `30` `HOLD_AP_REVIEW`).
- **Output shape**:
  `{ "ref": "<ASCII token>", "status": "<STATUS>", "reasons": ["..."], "card": "<string>", "audit": { "ref", "inputDigest", "configDigest", "sourceDigest", "switch", "status", "reasons", "previousHash", "hash" } }`
