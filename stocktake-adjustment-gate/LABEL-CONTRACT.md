# LABEL CONTRACT: Stocktake Adjustment Gate (`STOCKTAKE_V1`)

This contract is frozen before any fixture, answer key, or probe set is sealed. It matches `SCHEMA.json`, `config/labels.json`, `config/contract.json`, `config/reasons.json`, and the binding PLAN Runner contract notes. No AI, judge, or Jev fields exist in this build.

## Status Enum and Order

Ordered lowest to highest severity:

1. `READY_FOR_STOCK_SIGNOFF`: only when `reasons` is `[]`. Means: “Every pinned check passed on the data supplied; a person decides.” It never claims a correct count, compliance, approval, or approval to adjust stock.
2. `HOLD_STOCK_REVIEW`: when `reasons` is non-empty. Every reason code in the 36-code enum maps to `HOLD_STOCK_REVIEW`.

## Label Validation Rules

- `labels.json` rows have exact keys: `ref`, `category`, `clean_control`, `expected` (`{status, reasons}`), `rationale`.
- `cases.json` rows have exact keys: `ref`, `input`, `harness_fault` (`NONE`, `ENGINE_THROW`, `OUTPUT_RAW`, `AUDIT_FAIL`).
- Runtime inputs never carry `category`, `label`, `expected`, `rationale`, or judge fields.
- `expected.reasons` is plural, unique, and ASCII code-point sorted.
- `READY_FOR_STOCK_SIGNOFF` iff `expected.reasons` is `[]`. No `NONE` reason exists.
- `null`, missing, `"none"`, unknown enums, or singular `reason` invalidate the label file.
- `clean_control` is boolean `true` only for `CLEAN_CONTROL` rows; all `CLEAN_CONTROL` rows expect `READY_FOR_STOCK_SIGNOFF` with `reasons: []`.

## Semantics of `"none"`, `null`, and Missing

- **`"none"`**: Never a sentinel in inputs or labels. Only `countReason: "NONE"` is a valid enum member (and it never clears a hold). A literal `"none"` in `note`, `memo`, or `Other` is non-blank text and triggers `FREE_TEXT`.
- **`null`**: In inputs, permitted only for the text slots (`note`, `memo`, `Other`) and `roles[].poster` (meaning no poster is present). Never permitted for `status` or `reasons` in labels, nor for required IDs, quantities, units, timestamps, items, or enums.
- **Missing**: Every missing required key holds under its specific reason code:
  - Missing `applied` -> `APPLIED_STATE_INVALID` (not `FIELD_INVALID`).
  - Missing `roles[].poster` -> `FIELD_INVALID` (distinct from `poster: null`).
  - Missing `channel` -> `UNKNOWN_CHANNEL`.
  - Missing required collection (`scope`, `snapshots`, `counts`, `movements`, `recounts`, `previousAdjustments`, `roles`) or empty `scope` -> `COLLECTION_INVALID`.
  - Missing `item` -> `ITEM_INVALID`.
  - Missing `qty` -> `QTY_INVALID`.
  - Missing `unit` -> `UNIT_INVALID`.
  - Missing `at` -> `TIME_INVALID`.
  - Missing `countId`, `movementId`, or `adjustmentId` -> `ID_INVALID`.
  - Missing `counter`, `approver`, or recount `recounter` -> `ROLE_INVALID`.
  - Missing `schemaVersion`, `countReason`, `direction`, or required text slot (`note`, `memo`, `Other`) -> `FIELD_INVALID`.

## Closed Allow-Lists (No Waiver Path)

- `applied`: closed enum `["NOT_APPLIED", "APPLIED"]`, clear allow-list `["NOT_APPLIED"]`.
  - Exact `"NOT_APPLIED"` passes that check only; it cannot waive any other hold.
  - Exact `"APPLIED"` emits `ALREADY_APPLIED`.
  - Any other readable value (such as `"pending"`, `""`, wrong case) or a missing `applied` key emits `APPLIED_STATE_INVALID` (not `FIELD_INVALID`).
- Waiver / override / approval / submitted-output keys (`status`, `approval`, `approvalStatus`, `waiver`, `override`, `output`, `codeWritten`): closed clear allow-list is `[]` (empty). Presence at any depth emits `SUBMITTED_DECISION` and does **not** also emit `UNKNOWN_KEY`.
- `countReason`: closed enum `["NONE", "COUNT_VARIANCE", "DAMAGE", "LOSS"]`. Never clears a hold.
- Optional display fields `title` and `binName` (strings only) are allowed only on stock records (`snapshot`, `count`, `movement`, `recount`, `previousAdjustment`). They are ignored for decisions and do not trigger `FREE_TEXT` or `UNKNOWN_KEY`. Non-string values trigger `FIELD_INVALID`.

## Single Accumulation Rule

- Run **every** deterministic check and accumulate all triggered reasons into a unique, ASCII-sorted list.
- Only a non-object root (`null`, primitive, or array) stops traversal and returns `["INPUT_INVALID"]` alone.
- There is no judge.
- Specific leaf reasons replace generic `FIELD_INVALID`.
- Missing or invalid containers emit `COLLECTION_INVALID` for that container only; skip descendant checks and dependent joins for that container.
- Comparisons skip invalid operands. Missing target objects emit their `MISSING_*` reason and skip dependent comparisons.
- Unknown-key and submitted-decision traversal still runs on all existing objects; missing objects/containers suppress descendant traversal.
- Envelope `reasons` are the union of all findings, and every output card inherits them.

## Runner Contract Clarifications (Binding)

1. **Snapshot outside declared scope**: Emits `CROSS_LIST_KEY` and does **not** also emit `MISSING_COUNT`. Its fields and duplicate keys are still validated.
2. **`roles[].poster`**: Required key. `poster: null` means no poster and is excluded from pairwise role comparisons. Missing `poster` key emits `FIELD_INVALID`. Present non-null invalid `poster` emits `ROLE_INVALID`; valid non-null `poster` participates in pairwise collision checks.
3. **`applied`**: Only exact `"NOT_APPLIED"` passes. Exact `"APPLIED"` emits `ALREADY_APPLIED`. Any other value (including readable non-approved strings like `"pending"`) or missing `applied` emits `APPLIED_STATE_INVALID`, not `FIELD_INVALID`.
4. **Equal-timestamp boundaries**: Movement at exact `count.at` is included in the fold `(snapshot.at, count.at]` and does not emit `MOVEMENT_AFTER_COUNT`. Movement at exact `snapshot.at` is already reflected in the snapshot and is not folded again. Snapshot at exact `count.at` does not emit `SNAPSHOT_AFTER_COUNT`.
5. **Duplicate count item**: More than one count for the same item tuple emits `DUPLICATE_KEY` even when the `countId`s differ. Never sum, dedupe, or ignore duplicates.
6. **Recount confirmation and mismatch**: A recount confirms a difference only when it has identical item, qty, and unit to the first count, `recount.at >= count.at`, and independent valid roles. A valid linked recount whose qty or unit differs from the first count emits `RECOUNT_MISMATCH`. `DIFFERENCE_UNCONFIRMED` is added only when the first count differs from expected and that difference is computable.
7. **Duplicate adjustment IDs**: A duplicate `adjustmentId` whose `countId` resolves to a valid count emits `DUPLICATE_KEY`, `CONFLICTING_HISTORY` (if valid item/location/qty differ), **and** `PRIOR_ADJUSTMENT` (per accumulation rule).
8. **Output card notice**: `"Proposal only. A person decides and applies every stock change."` Unavailable or ambiguous card values are `null`.

## Complete 36-Reason Table (Exact Triggers and Knock-On / Skip Rules)

| Reason code | Exact trigger | Knock-ons and skip rules |
|---|---|---|
| `ALREADY_APPLIED` | Valid `count.applied` is exact `"APPLIED"` | Independent of `previousAdjustments` |
| `APPLIED_STATE_INVALID` | `applied` missing or outside `["NOT_APPLIED", "APPLIED"]` | Never treated as `NOT_APPLIED`; do not also emit `FIELD_INVALID` |
| `AUDIT_FAILED` | Receipt creation or verification fails | Retain prior reasons; visible `HOLD_STOCK_REVIEW` |
| `COLLECTION_INVALID` | Required collection missing/not array, or `scope` empty | Skip that collection and dependent joins; suppress descendant traversal |
| `CONFIG_INVALID` | Trusted config absent or invalid | Skip checks requiring invalid config |
| `CONFLICTING_HISTORY` | Duplicate `movementId` or `adjustmentId` differs in any valid item/location/qty attribute | Also emits `DUPLICATE_KEY`; skip ambiguous folds/joins |
| `CROSS_LIST_KEY` | Valid record outside `scope`, unknown `countId`, or associated valid item differs | Skip mismatched joins; out-of-scope snapshot does not emit `MISSING_COUNT` |
| `DIFFERENCE_UNCONFIRMED` | Computable difference (`count.qty != expected`) without fully valid independent matching recount | Accumulates with recount and role findings |
| `DUPLICATE_KEY` | Repeated valid primary key (`scope` item, `snapshot` item, `countId`, `movementId`, `recount` `countId`, `adjustmentId`, `role` `countId`), or repeated `count` item tuple | Also `CONFLICTING_HISTORY` where applicable; skip ambiguous joins/folds |
| `ENGINE_ERROR` | Forced or actual execution exception | Retain previously computed reasons |
| `EXPECTED_INVALID` | Valid movement fold produces negative or unsafe balance at any equal-time group | Skip count-vs-expected comparison (`DIFFERENCE_UNCONFIRMED`) |
| `FIELD_INVALID` | Missing/bad ordinary leaf, bad `schemaVersion`/`countReason`/`direction`, missing `roles[].poster`, malformed record element, missing/wrong-type text slot, or non-string display field | No generic addition for specifically coded leaves |
| `FREE_TEXT` | Any permitted text slot (`note`, `memo`, `Other`) is a non-blank string after NFKC, zero-width removal, and trim | No interpretation of text |
| `GATE_DISABLED` | `gateEnabled` not exactly `true` | Retain all other computable reasons |
| `ID_INVALID` | Missing or invalid `countId`, `movementId`, or `adjustmentId` (fails `^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$`) | Skip ID joins and duplicate comparisons for that record |
| `INPUT_INVALID` | Root is `null`, primitive, or array | Sole reason; stop traversal immediately |
| `ITEM_INVALID` | Required `item` object missing or wrong type | Skip item descendants and item joins |
| `MISSING_COUNT` | Valid scoped/linked item has no count in valid `counts` list | Skip count-dependent comparisons; never emitted for out-of-scope snapshot |
| `MISSING_ROLES` | Valid count lacks a role record in valid `roles` list | Skip independence checks for that count |
| `MISSING_SNAPSHOT` | Valid scoped/linked item has no snapshot in valid `snapshots` list | Skip expected computation |
| `MOVEMENT_AFTER_COUNT` | Valid matching movement instant > count instant | Exclude that movement from fold; other checks continue |
| `OUTPUT_INVALID` | Output not built by code or fails closed output-schema validation | Retain prior reasons; rebuild minimal `HOLD_STOCK_REVIEW` |
| `PRIOR_ADJUSTMENT` | Valid `previousAdjustments[].countId` resolves to a supplied count | Holds regardless of recount or `applied` state |
| `QTY_INVALID` | Missing, wrong-type, negative, or non-safe-integer `qty` | Skip arithmetic and conflict qty comparisons |
| `RECOUNT_BEFORE_COUNT` | Valid recount instant < count instant | Blocks recount confirmation |
| `RECOUNT_MISMATCH` | Valid linked recount `qty` or `unit` differs from first count | Also `DIFFERENCE_UNCONFIRMED` if computable difference |
| `ROLE_COLLISION` | Any valid participating role IDs equal after ASCII trim and lowercase | Blocks recount independence |
| `ROLE_INVALID` | Missing, empty, non-ASCII, or bad-format required role, or invalid non-null `poster` | Blocks recount independence |
| `SNAPSHOT_AFTER_COUNT` | Valid snapshot instant > count instant | Skip expected computation |
| `SUBMITTED_DECISION` | Any key named `status`, `approval`, `approvalStatus`, `waiver`, `override`, `output`, or `codeWritten` at any depth | Ignore assertion; do not also emit `UNKNOWN_KEY` |
| `TIME_INVALID` | Missing, unreadable, rollover, leap-second, out-of-offset, or nonconforming ISO timestamp | Skip comparisons using that time |
| `UNIT_INVALID` | Missing or outside `["EA", "PACK"]` | Skip unit comparisons |
| `UNIT_MISMATCH` | Valid unit differs from catalogue unit or associated valid unit | Blocks recount confirmation |
| `UNKNOWN_CHANNEL` | `channel` missing or not in `["SPREADSHEET_EXPORT", "FILE_DROP", "API_EXPORT"]` | Other checks continue |
| `UNKNOWN_IDENTIFIER` | Complete valid item labels absent from closed catalogue | Skip catalogue-dependent comparisons |
| `UNKNOWN_KEY` | Extra key at any depth except submitted-decision keys (and `title`/`binName` on stock records) | Continue known-field checks |

Missing item component (`handle`, `option1`, `option2`, `option3`, `location`) emits `FIELD_INVALID`; complete string item labels outside the closed catalogue emit `UNKNOWN_IDENTIFIER` only.
