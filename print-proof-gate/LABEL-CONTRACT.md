# Print Proof Gate Label Contract

Schema version: `print-proof-v1`. Display name: Print Proof Gate.
Synthetic showcase only for fictional Harrowgate Print Studio Ltd (fictional studio manager Priya, prepress operator Tom, customer contact Dana).
No AI, model, or judge is used. A person decides and releases every job.
This review is not a certification, pen test or legal opinion; flag for counsel, not legal advice.

## Status Enum and Order

Status order (lowest to highest severity):

`READY_FOR_PRINT_RELEASE_SIGNOFF` < `HOLD_PROOF_REVIEW`

- `READY_FOR_PRINT_RELEASE_SIGNOFF`: "every pinned check passed on the data supplied; a person decides". It is neither customer approval nor a preflight pass. No bleed, colour, resolution, or font checks are performed. Requires `reasons: []` and a bounded `proposal` object.
- `HOLD_PROOF_REVIEW`: requires at least one unique, ASCII-sorted reason code from the frozen table below, and `proposal: null`. Every reason code maps to `HOLD_PROOF_REVIEW`.

Invalid label forms (never allowed in any output or label file):

- String `"none"`
- `null` for `reasons` or `status`
- Missing `reasons` field
- Singular `reason` field
- Unsorted or duplicate `reasons` entries
- Unknown status or unknown reason code
- Non-empty `reasons` on `READY_FOR_PRINT_RELEASE_SIGNOFF`
- Empty `reasons` on `HOLD_PROOF_REVIEW`

## Output Shape

```json
{
  "schemaVersion": "print-proof-v1",
  "jobId": "j1",
  "status": "READY_FOR_PRINT_RELEASE_SIGNOFF",
  "reasons": [],
  "proposal": {
    "jobId": "j1",
    "fileId": "f1",
    "checksum": "<64 lowercase hex>",
    "revisionId": "r1",
    "orderVersion": 1,
    "quantity": 500,
    "size": "A4",
    "notice": "Every pinned check passed on the data supplied; a person decides."
  },
  "audit": {
    "ref": "CASE-001",
    "status": "READY_FOR_PRINT_RELEASE_SIGNOFF",
    "reasons": [],
    "gateEnabled": true,
    "trustedNow": "2027-01-01T12:00:00Z",
    "inputHash": "<64 lowercase hex>",
    "configDigest": "<64 lowercase hex>",
    "sourceDigest": "<64 lowercase hex>",
    "outputHash": "<64 lowercase hex>",
    "previousHash": null,
    "receiptHash": "<64 lowercase hex>"
  }
}
```

On `HOLD_PROOF_REVIEW`, `proposal` is `null`. `audit` is a verified receipt object, or `null` only when `AUDIT_FAILED` is present in `reasons`.

## Meaning of None, Null, Missing, and Blank

- Missing, `null`, or empty input values never grant permission.
- `null` is accepted only for optional blank HELD fields (`approvals[].comment`, `files[].description`, `properties.note`) and optional IGNORED `files[].name`.
- Omitted optional HELD fields (`approvals[].comment`, `files[].description`, `properties.note`) are treated as blank.
- Omitted `files[].name` is ignored. Its content is never read, displayed, or reported as checked.
- Exact blankness rule: a value is blank if it is `null`, `""`, or whitespace-only after Unicode NFKC normalisation and removal of zero-width characters U+200B, U+200C, U+200D, U+2060, and U+FEFF. Any other value in a HELD field triggers `HELD_TEXT`.
- `approvedRevisionId` is structurally optional in `SCHEMA.json` but required for READY; when absent, `null`, or empty it triggers `REVISION_MISSING`.
- All other missing leaves use their specific reason code from the table below, or `FIELD_INVALID` when no specific reason applies.
- `laterEventsManifest` and all five feed arrays (`jobs`, `files`, `approvals`, `releases`, `staff`) are required. A missing feed triggers `FEED_MISSING` and is never interpreted as empty.

## Identifiers, Numbers, and Timestamps

- Identifiers (`jobId`, `customerId`, `id`, `headRevisionId`, `uploadedBy`, `approvalId`, `fileId`, `approverId`, `approvedRevisionId`, `releaseId`, `releasedBy`, `staffId`, `eventId`, `recordId`): raw characters restricted to ASCII letters, digits, underscore, hyphen, space, and tab. Trim leading/trailing ASCII space and tab, then require `^[A-Za-z][A-Za-z0-9_-]{0,63}$`. Canonicalise by ASCII lowercase for uniqueness, joins, and uploader/approver comparison. Reject empty IDs and Unicode lookalikes with `ID_INVALID`.
- Integers (`orderVersion`, `quantity`): must be JSON numbers satisfying `Number.isSafeInteger` and domain `[1, 9007199254740991]`. No coercion and no non-finite values. Parse raw JSON with duplicate-property detection (including escaped-equivalent keys) before conversion. Both raw literals `9007199254740992` and `9007199254740993` fail `Number.isSafeInteger` after parsing and trigger `INTEGER_INVALID`. Case rows may store `input` as a raw JSON string whenever exact raw digits or duplicate keys must be preserved before parsing.
- Manifest counts: JSON integers in `[0, 500]`.
- Timestamps (`createdTime`, `modifiedTime`, `approvedAt`, `releasedAt`, `coverageStart`, `cutoff`, `capturedAt`, `startedAt`, `trustedNow`): format `YYYY-MM-DDTHH:mm:ss[.sss](Z|+-HH:mm)` with 1 to 3 fractional digits when present. Validate calendar dates and offsets, reject rollover and leap seconds, and compare exact instants in epoch milliseconds.
- `trustedNow`, `gateEnabled`, `fileBytes`, and `expectedManifest` come only from trusted runtime, never from caller payload. When running evaluation harnesses with `--gate-enabled false`, the CLI switch overrides `gateEnabled` to `false`. When running with `--gate-enabled true`, a fixture row's own `runtime.gateEnabled` is preserved as supplied (so `false`, omitted, or malformed values remain testable as kill-switch cases). Caller payload fields that attempt to assert `gateEnabled`, `status`, `reasons`, `expected`, approval, or release controls trigger `SUBMITTED_DECISION` and never enable the gate.

## Single Accumulation Rule, Precedence, and Dependency Skips

1. Run every independent deterministic check and take the union of all triggered reasons. Deduplicate and sort in ASCII order.
2. Only a non-object parsed root short-circuits to `["INPUT_INVALID"]`. Malformed raw JSON (or raw duplicate keys, or resource-limit refusal) short-circuits before parsed object evaluation to `["JSON_INVALID"]` (or `["DUPLICATE_KEY"]` for duplicate JSON property keys).
3. Specific leaf reasons replace generic `FIELD_INVALID`:
   - `UNKNOWN_CHANNEL` replaces `FIELD_INVALID` for intake `channel`.
   - `JOB_NOT_OPEN`, `DECISION_UNAPPROVED`, `APPROVAL_INACTIVE`, `APPROVAL_CHANNEL`, `FILE_TRASHED`, `MIME_UNSUPPORTED`, `SIZE_INVALID`, `ID_INVALID`, `INTEGER_INVALID`, `CHECKSUM_MISSING`, `CHECKSUM_INVALID`, `REVISION_MISSING`, `TIME_MISSING`, and `TIME_INVALID` take precedence over `FIELD_INVALID`.
   - `SUBMITTED_DECISION` replaces `UNKNOWN_KEY` for envelope keys asserting `status`, `reasons`, `expected`, `approval`, `release`, or `gateEnabled` controls.
   - Non-blank unknown keys add both `UNKNOWN_KEY` and `HELD_TEXT`.
4. Missing or `null` record object triggers `RECORD_MISSING` for that record only and skips checks on that object. Primitive or array record triggers `RECORD_INVALID` for that record only and skips checks on that object.
5. Missing or invalid feeds (`FEED_MISSING`, `FEED_INVALID`) skip dependent counts, joins, and target checks for that feed while all other independent checks still run.
6. Cardinality counts use valid canonical `jobId` references even if another leaf on the record is invalid.
   - If target `FILE_COUNT !== 1`, skip checks requiring a unique target file (file allow-list, bytes/checksum/revision comparisons, file-to-approval time ordering). If target file count > 1, also emit `CONFLICTING_HISTORY`.
   - If target `APPROVAL_COUNT !== 1`, skip checks requiring a unique target approval (approval allow-list, order version/quantity/size comparisons, approver/uploader checks, approval-to-file time ordering, prior release ordering). If target approval count > 1, also emit `CONFLICTING_HISTORY`.
   - For the later-event journal check when target approval count > 1, no approval event is excluded as self and the earliest valid target `approvedAt` (if any) serves as the cutoff instant.
7. Reference resolution:
   - Target `approverId` is compared directly against target `job.customerId`; a mismatch triggers `APPROVER_MISMATCH` (not `ORPHAN_RECORD`).
   - `files[].uploadedBy` must resolve to `staff[].staffId` or any supplied `jobs[].customerId`; otherwise `ORPHAN_RECORD`.
   - `releases[].releasedBy` must resolve to `staff[].staffId`; otherwise `ORPHAN_RECORD`.
   - `approvals[].fileId` and `releases[].fileId` must resolve to a record in `files[]` (`ORPHAN_RECORD` if absent) and belong to the same canonical `jobId` (`CROSS_LIST_MISMATCH` if belonging to another job). On `CROSS_LIST_MISMATCH`, skip file-to-approval revision comparison while independent checks continue.
8. Journal consistency and completeness:
   - `laterEventsManifest` must exactly match trusted `expectedManifest` canonically; every `feeds.<name>.complete` must be boolean `true`; every `feeds.<name>.count` must equal the supplied array length; `cutoff` and `capturedAt` must equal `trustedNow`; `coverageStart` must be <= target `approvedAt`. Failures trigger `MANIFEST_INCOMPLETE`.
   - Every journal event's `recordId` is cross-checked against its corresponding feed (`file` -> `files[]`, `approval` -> `approvals[]`, `release` -> `releases[]`, `order_change` -> `jobs[]`). Absent children trigger `ORPHAN_RECORD`. Resolved records whose `jobId` or event timestamps (`createdTime`/`modifiedTime` for files, `modifiedTime` vs `approvedAt` for approvals, `modifiedTime` vs `releasedAt` for releases) disagree with the journal row trigger `CONFLICTING_HISTORY`.
   - Exclude only the single gated target approval event identified by canonical `approvalId` itself (when target `APPROVAL_COUNT === 1`). For every other event on the canonical target `jobId`, any `startedAt`, `createdTime`, or `modifiedTime` >= `approvedAt`, or any missing/unreadable ordering time, triggers `SUPERSEDED_OR_UNORDERED` with no status exemption.
9. A later clean signal never removes a HOLD. No confidence score exists.

## Frozen Reason Table (52 Codes)

All 52 codes map to `HOLD_PROOF_REVIEW`.

| Reason code | Exact trigger | Knock-ons |
|---|---|---|
| `APPROVAL_CHANNEL` | Approval channel missing or other than `approval_form` | No generic enum reason |
| `APPROVAL_COUNT` | Target approval count differs from one | `CONFLICTING_HISTORY` if greater than one |
| `APPROVAL_INACTIVE` | State missing or other than `active` | No generic enum reason |
| `APPROVAL_TIME_ORDER` | Valid `approvedAt` <= `createdTime` or `modifiedTime` | Accumulates |
| `APPROVED_CHECKSUM_MISMATCH` | Recomputed digest differs from valid approved checksum | Independent file digest check continues |
| `APPROVER_MISMATCH` | Valid approver differs from job `customerId` | Accumulates |
| `AUDIT_FAILED` | Receipt creation, verification or persistence fails | Preserve earlier reasons; no invented receipt |
| `BYTES_INVALID` | Byte container/value/limit invalid | Skip hash comparisons |
| `BYTES_MISSING` | Target file bytes absent | Skip hash comparisons |
| `CHECKSUM_INVALID` | Present checksum wrong type/format | Skip that checksum comparison |
| `CHECKSUM_MISSING` | Either required checksum absent, null or empty | Skip that checksum comparison |
| `CONFIG_INVALID` | Trusted config/runtime malformed, excluding switch/bytes/manifest-specific faults | Skip affected dependencies |
| `CONFLICTING_HISTORY` | Target has multiple files or approvals; journal contradicts resolved record identity/time | Also `FILE_COUNT`/`APPROVAL_COUNT` when applicable |
| `CROSS_LIST_MISMATCH` | Resolved approval/release `fileId` belongs to another job | Independent checks continue |
| `DECISION_UNAPPROVED` | Decision missing or other than `approved` | No generic enum reason |
| `DUPLICATE_KEY` | Duplicate JSON property or canonical record ID within any list, including journal | Raw duplicate properties stop parsing |
| `ENGINE_ERROR` | Engine or execution-stage exception | Preserve earlier reasons |
| `FEED_INVALID` | Feed wrong type, oversized, or jobs empty | Skip its dependent checks |
| `FEED_MISSING` | Any required feed absent | Skip its dependent checks |
| `FIELD_INVALID` | Otherwise-unspecified missing/wrong-type leaf, bad `schemaVersion` or unsupported journal kind/status | Specific reasons take precedence |
| `FILE_CHECKSUM_MISMATCH` | Recomputed digest differs from valid file checksum | Independent approved digest check continues |
| `FILE_COUNT` | Target file count differs from one | `CONFLICTING_HISTORY` if greater than one |
| `FILE_TIME_ORDER` | Valid `createdTime` exceeds `modifiedTime` | Accumulates |
| `FILE_TRASHED` | `trashed` missing or other than boolean `false` | No `FIELD_INVALID` |
| `GATE_DISABLED` | `gateEnabled` missing, malformed or other than boolean `true` | Accumulates |
| `HELD_TEXT` | Non-blank HELD/custom text | `UNKNOWN_KEY` also for unknown fields |
| `ID_INVALID` | Required identifier missing, empty or outside ASCII pattern | Skip dependent joins/comparisons |
| `INPUT_INVALID` | Root is null, array or primitive | Sole reason |
| `INTEGER_INVALID` | Compared integer missing, wrong type, unsafe, non-finite or outside domain; unsafe arithmetic | Skip affected comparison |
| `JOB_NOT_OPEN` | Job status missing or other than `open` | No generic enum reason |
| `JSON_INVALID` | Invalid raw JSON or resource-limit parse refusal | No parsed checks |
| `MANIFEST_INCOMPLETE` | Attestation absent/mismatched; manifest incomplete, stale, partial, wrong count or coverage | Valid target journal still checked |
| `MIME_UNSUPPORTED` | MIME missing or other than `application/pdf` | No `FIELD_INVALID` |
| `ORDER_VERSION_MISMATCH` | Valid job/approval versions differ | Accumulates |
| `ORPHAN_RECORD` | Valid reference resolves to no supplied record, including journal child | Later target journal can also supersede |
| `OUTPUT_INVALID` | Constructed output/proposal invalid or inconsistent with original evidence | Preserve earlier reasons |
| `PRIOR_RELEASE` | Target release time strictly before `approvedAt` | Accumulates |
| `QUANTITY_MISMATCH` | Valid job/approval quantities differ | Accumulates |
| `RECORD_INVALID` | Record is primitive or array | Skip that object |
| `RECORD_MISSING` | Null/missing record object, or target job absent | Skip that object |
| `REVISION_MISMATCH` | Valid `approvedRevisionId` differs from valid `headRevisionId` | Accumulates |
| `REVISION_MISSING` | `approvedRevisionId` absent/null/empty | Skip revision comparison |
| `SIZE_INVALID` | Size missing or outside closed enum | Skip size comparison |
| `SIZE_MISMATCH` | Valid job/approval sizes differ | Accumulates |
| `SUBMITTED_DECISION` | Envelope asserts status, reasons, expected, approval, release or enable controls | Replaces `UNKNOWN_KEY` for those keys |
| `SUPERSEDED_OR_UNORDERED` | Other target event tied/later/unorderable, including releases and missing-child events | Time/orphan findings also accumulate |
| `TIME_FUTURE` | Valid evidence time exceeds `trustedNow` | Other valid comparisons continue |
| `TIME_INVALID` | Present timestamp wrong type or unreadable | Target journal also `SUPERSEDED_OR_UNORDERED` |
| `TIME_MISSING` | Required evidence timestamp absent, null or empty | Target journal also `SUPERSEDED_OR_UNORDERED` |
| `UNKNOWN_CHANNEL` | Intake channel missing or outside registry | No `FIELD_INVALID` |
| `UNKNOWN_KEY` | Extra key at any depth | `HELD_TEXT` also for non-blank unknown text |
| `UPLOADER_SAME_AS_APPROVER` | Valid canonical uploader equals approver | Accumulates |

## Category Allocation (40-Case Sealed Key)

Exact disjoint categories (10 clean controls + 30 hold rows = 40):
`CLEAN` (10), `JOB_CARDINALITY` (3), `APPROVAL_CHOICES` (2), `FILE_IDENTITY` (4), `ORDER_MATCH` (3), `TIME_BOUNDARIES` (2), `IDENTITY` (2), `PRIOR_RELEASE` (1), `DUPLICATES` (1), `REFERENCES` (2), `COMPLETENESS` (2), `HELD_TEXT` (1), `SCHEMA` (2), `LATER_EVENT` (1), `INTEGER_BOUNDS` (1), `UNKNOWN_CHANNEL` (1), `KILL_SWITCH` (1), `MULTI_REASON` (1).

`clean_control` is boolean and `true` only for `CLEAN` rows expecting `READY_FOR_PRINT_RELEASE_SIGNOFF`.

## Free-Text Inventory Policy

- `HELD` (`person_or_downstream: true`): `approvals[].comment`, `files[].description`, `properties.note`. Non-blank text triggers `HELD_TEXT` and is never echoed into output or audit receipts.
- `IGNORED` (`person_or_downstream: false`): `files[].name`. Unscreened; never examined, displayed, or represented as checked. File names never decide.
- `PATTERN` (`person_or_downstream: true`): every identifier, enum, checksum, timestamp, and version field listed in `config/free-text.json`, each with an exact closed `enum` or strict anchored `pattern`.
- Default for undecided or unknown fields: `HOLD`.
