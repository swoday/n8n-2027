# Rental Return Gate Label Contract

Display name: Rental Return Gate
Business context: Fenwright Tool Hire Ltd (made-up synthetic business only)

READY means every pinned check passed on the data supplied; a person decides and releases every item. READY is not a safety inspection and provides no PUWER, LOLER, PAT, liability, damage-charge or consumer advice; flag for counsel, not legal advice.

## Status Enum and Order

Status enum values, strictly ordered from lowest to highest severity:

1. `READY_FOR_STOCK_RELEASE_SIGNOFF` (order 0)
2. `HOLD_RETURN_REVIEW` (order 1)

`READY_FOR_STOCK_RELEASE_SIGNOFF < HOLD_RETURN_REVIEW`.

Every reason code in the table below maps to `HOLD_RETURN_REVIEW`.

- `reasons` is a required, unique, ASCII-sorted array of strings drawn only from the 50-code table below.
- Do not use a singular `reason` field.
- Status is `READY_FOR_STOCK_RELEASE_SIGNOFF` if and only if `reasons` is `[]`.
- Status is `HOLD_RETURN_REVIEW` whenever `reasons` has one or more entries.
- Every reason holds the entire batch; there are no partial release proposals.
- `HOLD_RETURN_REVIEW` output lists missing checks and validated IDs only, never raw free text.

## Accumulation, Precedence, and Skip Rules

- All deterministic checks run and reasons accumulate, except that a non-object root, malformed JSON, or duplicate JSON member yields `INPUT_INVALID` as the sole reason and stops.
- Specific leaf reasons suppress generic reasons for that leaf.
- Missing objects or records emit their own `MISSING` reason only; dependent checks are skipped.
- Invalid operands skip comparisons that depend on them.
- Other independent checks continue.
- A later clean signal never clears a deterministic HOLD. No judge confidence or precedence signal exists.
- All reasons have no knock-ons except independently satisfied triggers.
- Invalid IDs suppress joins using that ID.
- Missing feeds skip cardinality and orphan checks dependent on that feed; a missing feed is never substituted with `[]`.
- Duplicate primary keys skip joins through the duplicated key; row counts are evaluated without deduplication.

## Semantics of "none", null, and Missing

- Input enum fields (`channel`, `rentals[].status`, `returns[].status`, `inspections[].role`, `inspections[].condition`, `services[].status`, `assets[].type`, `staff[].role`): `null`, missing, `""`, `"none"`, `"Other"`, and any unrecognised value all hold with the field's specific code below, or `ENUM_INVALID` for roles and asset type. Recognised adverse choices (`stopped`, `pending`, `unapproved`, `damaged`, `open`, `driver`, `coordinator`) also hold where disallowed.
- Required generic fields: missing yields `FIELD_MISSING`; `null` or wrong type yields `TYPE_INVALID`. Specific rules in the table below take precedence over these generic codes.
- Optional HELD fields (`customText`, `returns[].notes`, `inspections[].comments`, `services[].description`): may be absent, `null`, `""`, or blank whitespace. Any non-blank string holds with `HELD_TEXT`. Any non-string, non-null value yields `TYPE_INVALID`.
- Event timestamps (`startAt`, `returnedAt`, `inspectedAt`, `releasedAt`): missing yields `TIME_MISSING`; `null`, wrong type, or invalid ISO 8601 calendar timestamp yields `TIME_INVALID`.
- Service due timestamp (`serviceDueAt`): missing, `null`, wrong type, or invalid ISO 8601 calendar timestamp yields `SERVICE_DUE_TIME_INVALID`.
- Output and label objects: `status` and `reasons` may never be `null` or missing. `"none"` is never a valid reason code, status value, or input enum value. Empty `reasons` (`[]`) is permitted only with `READY_FOR_STOCK_RELEASE_SIGNOFF`.

## Reason Code Table (50 Codes)

| Reason code | Exact trigger | Knock-ons / skips |
|---|---|---|
| `INPUT_INVALID` | Root not an object; malformed JSON; duplicate JSON member | Sole reason; stop |
| `FEED_MISSING` | Any of seven feeds absent | Skip dependent checks, never substitute `[]` |
| `TYPE_INVALID` | Wrong structural/leaf type without a specific code | Skip checks needing that value |
| `FIELD_MISSING` | Required generic field absent | Skip dependent checks |
| `ID_INVALID` | Missing, empty or invalid required ID | Skip its joins/comparisons |
| `ENUM_INVALID` | Missing/invalid role or asset type | Skip role/count comparisons |
| `UNKNOWN_KEY` | Extra key at any depth, including names and custom objects | Independent checks continue |
| `SUBMISSION_ASSERTION` | Extra status, release, approval, approved, waiver or override key outside declared status fields | Replaces `UNKNOWN_KEY` for that key |
| `CHANNEL_INVALID` | Channel absent or outside registry | No channel bypass |
| `TARGET_INVALID` | Targets absent, empty, wrong type, duplicated or not found in valid rentals | Skip unresolved target lifecycle checks |
| `RENTAL_STATUS` | Target rental status missing or anything except returned | Skip no other valid checks |
| `RETURN_MISSING` | Present returns feed has zero records for target | Skip return-dependent checks |
| `RETURN_COUNT` | More than one return for target | Never select latest; skip ambiguous comparisons |
| `RETURN_STATUS` | Return status missing or anything except returned | Only this code for that leaf |
| `ACCESSORY_COUNT_INVALID` | Either accessory count missing or invalid integer | Skip comparison using invalid count |
| `ACCESSORIES_SHORT` | Valid accessoriesReturned < configured requirement | Equality passes |
| `ACCESSORIES_MISSING` | Valid accessoriesMissing != 0 | Independent of short count |
| `INSPECTION_MISSING` | Present inspections feed has zero records for target | Skip inspection-dependent checks |
| `INSPECTION_COUNT` | More than one inspection for target | Never select latest; skip ambiguous comparisons |
| `INSPECTOR_ROLE` | Valid declared or joined inspector role outside technician/warehouse | Role mismatch may independently apply |
| `INSPECTION_CONDITION` | Condition missing or anything except good | Only this code for that leaf |
| `INSPECTION_ORDER` | Valid inspectedAt <= returnedAt | Equality holds |
| `VERSION_INVALID` | Required rentalVersion/policyVersion absent or invalid integer | Skip affected version comparison |
| `VERSION_MISMATCH` | Return/inspection valid version differs from joined rental | Each version checked |
| `SERVICE_MISSING` | Present services feed has no row for target asset | Skip service-dependent checks |
| `SERVICE_STATUS` | Service status missing or anything except completed | Includes open |
| `SERVICE_DUE_TIME_INVALID` | serviceDueAt missing, wrong type or invalid ISO time | Skip due-time comparison |
| `SERVICE_DUE_TIME` | Valid trusted now >= serviceDueAt | Equality holds |
| `USAGE_INVALID` | Return usageHours missing or invalid integer | Skip usage comparison |
| `SERVICE_DUE_USAGE_INVALID` | serviceDueUsage missing or invalid integer | Skip usage comparison |
| `SERVICE_DUE_USAGE` | Valid usageHours >= serviceDueUsage | Equality holds |
| `TIME_MISSING` | Required event timestamp absent | Skip affected comparison |
| `TIME_INVALID` | Present event timestamp invalid, null or wrong type | Skip affected comparison |
| `TIME_FUTURE` | startAt/returnedAt/inspectedAt/releasedAt > trusted now | Equality to clock permitted |
| `RETURN_BEFORE_START` | Valid returnedAt < rental.startAt | Equality passes |
| `PREVIOUS_RELEASE` | Previous release identifies a target return | No automatic replay or release |
| `ACTIVE_RENTAL` | Another rental of target asset has status active | Includes history |
| `ASSET_BATCH_CONFLICT` | Two target rentals identify one asset | No deduplication |
| `DUPLICATE_KEY` | Duplicate primary ID in any feed after ID canonicalisation | Skip joins through duplicated key; count rows without deduplication |
| `CROSS_LIST_MISMATCH` | Valid joined asset/rental/return references disagree, or inspection.role differs from staff.role | Skip only comparisons with invalid operands |
| `ORPHAN_RECORD` | Valid foreign ID absent from a present, structurally valid referenced feed | Catalog rows need no reverse reference |
| `STAFF_COLLISION` | Present valid checker-in, inspector or releaser IDs match pairwise after trim/casefold | Test all three pairs |
| `HELD_TEXT` | Any declared HELD field is nonblank | Never interpret or echo text |
| `NUMBER_OVERFLOW` | Any performed sum leaves safe integer range | No coercion |
| `KILL_SWITCH` | Trusted enabled false, absent or malformed | Payload cannot enable |
| `CLOCK_INVALID` | Trusted now absent or invalid | Skip all clock comparisons |
| `CONFIG_INVALID` | Missing/malformed config, unknown config keys or invalid configured counts | Skip dependent checks |
| `ENGINE_ERROR` | Engine exception or forced engine failure | Preserve collected reasons |
| `AUDIT_FAILED` | Audit creation/store verification fails | Preserve collected reasons |
| `OUTPUT_INVALID` | Missing, malformed, forged or raw pass-through result at Output | Preserve/recompute deterministic reasons |

## Pinned Interpretation Notes

- **ID canonicalisation and validation:** Trim ASCII whitespace before matching `^[A-Za-z][A-Za-z0-9_-]{0,31}$`. Empty strings, whitespace-only strings, non-ASCII characters, and Unicode lookalikes emit `ID_INVALID`. Comparisons, joins, duplicate detection, and pairwise `STAFF_COLLISION` checks use trimmed lowercase keys.
- **Blank HELD text:** `null`, `""`, or whitespace-only after NFKC normalisation, removal of zero-width characters (`U+200B..U+200D`, `U+2060`, `U+FEFF`), and Unicode whitespace trimming. Any remaining character makes the field non-blank and triggers `HELD_TEXT`.
- **Safe integer parsing and bounds:** Raw JSON is parsed once with duplicate-member detection and raw-token inspection before JavaScript number rounding. Versions must be safe integers in `1..9007199254740991`. Accessory counts, `usageHours`, `serviceDueUsage`, and configured required accessory counts must be safe integers in `0..9007199254740991`. Raw literals `9007199254740992` and `9007199254740993` hold even after IEEE-754 rounding: on `usageHours` they emit `USAGE_INVALID` and skip usage comparison; on `serviceDueUsage` they emit `SERVICE_DUE_USAGE_INVALID` and skip usage comparison; on accessory counts they emit `ACCESSORY_COUNT_INVALID`; on versions they emit `VERSION_INVALID`. `NUMBER_OVERFLOW` is reserved for computed sums that exceed the safe integer range. Never coerce numeric strings.
- **Timestamps and boundary rules:** Required ISO 8601 format `YYYY-MM-DDTHH:mm:ss[.SSS](Z|±HH:mm)` with 1 to 3 fractional digits, calendar-valid date, no leap seconds, mandatory timezone, compared in UTC milliseconds.
  - `accessoriesReturned < required`: `ACCESSORIES_SHORT` (equality passes).
  - `accessoriesMissing != 0`: `ACCESSORIES_MISSING`.
  - `inspectedAt <= returnedAt`: `INSPECTION_ORDER` (equality holds).
  - `trustedNow >= serviceDueAt`: `SERVICE_DUE_TIME` (equality holds).
  - `usageHours >= serviceDueUsage`: `SERVICE_DUE_USAGE` (equality holds).
  - Event timestamp `> trustedNow`: `TIME_FUTURE` (equality to trusted clock passes).
  - `returnedAt < rental.startAt`: `RETURN_BEFORE_START` (equality passes).
- **Foreign references:** All `rentals` and `services` reference `assets`. `returns` reference `rentals`, `assets`, and `staff` (`checkedInBy`). `inspections` reference `rentals`, `returns`, `assets`, and `staff` (`inspectedBy`). `previousReleases` reference `rentals`, `returns`, `assets`, and `staff` (`releasedBy`). Top-level `releaserStaffId` references `staff`. `checkedInBy` is required. Catalog rows (`assets`, `staff`) need no reverse reference.
- **Extra keys and submission assertions:** Extra keys `status`, `release`, `approval`, `approved`, `waiver`, or `override` outside declared status fields emit `SUBMISSION_ASSERTION` (replacing `UNKNOWN_KEY` for that key). Other extra keys at any depth (including `enabled`, `assetName`, `locationName`, and custom objects) emit `UNKNOWN_KEY`.
- **Trusted controls:** Trusted context is `{enabled, now, config, sourceDigest, harnessFault}` created outside the submission. `enabled` must be boolean `true`. Payload fields can never enable the gate.
- **Free-text inventory:** Every text-capable input field is listed in `config/free-text.json` with `person_or_downstream: true` and `default: "HOLD"`. Four fields are `HELD` (`customText`, `returns[].notes`, `inspections[].comments`, `services[].description`). All remaining text-capable fields are `PATTERN` with exact regex or enum constraints. There are zero `IGNORED` fields.

## Case and Label Row Shapes

- Case files (`cases.json`, `fixtures/dev-cases.json`) are top-level JSON arrays of `{ "ref": string, "input": any, "harness_fault": enum }`.
- `harness_fault` enum: `["NONE", "ENGINE_THROW", "AUDIT_FAIL", "OUTPUT_TAMPER", "KILL_OFF", "KILL_MISSING", "KILL_MALFORMED", "CLOCK_MISSING", "CONFIG_INVALID"]`. Absent or `null` is invalid.
- Label files (`labels.json`, `fixtures/dev-labels.json`) are top-level JSON arrays of `{ "ref": string, "category": enum, "clean_control": boolean, "expected": { "status": enum, "reasons": string[] }, "rationale": string }`.
- `clean_control` is `true` only for `clean` rows expecting `READY_FOR_STOCK_RELEASE_SIGNOFF` with `reasons: []`.
- Category enum (16 values): `clean`, `return_status_cardinality`, `accessories`, `inspection_count_order`, `roles_separation`, `versions`, `service_status_due_usage`, `event_times`, `previous_release_booking`, `duplicate_ids`, `cross_list_orphan_missing_feed`, `held_text`, `unknown_enum_key_channel`, `integer_bounds`, `kill_switch`, `multiple_reasons`.
- Label schema errors abort grading. Runtime code never reads label files.
