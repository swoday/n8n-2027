# Trade Job Closeout Gate: Label Contract

Not handover, warranty, acceptance or payment advice; READY is not approval to close or invoice; flag for counsel, not legal advice.

Workflow display name: `Trade Job Closeout Gate`.
Business: `Larchmoor Renovations Ltd`; fictional office manager `Nadia`, site lead `Owen`.
A person reviews every batch and performs every job closure, including `READY_FOR_HANDOVER_SIGNOFF` batches.

## Output Status Enum and Ordering

Output status enum in strict severity order:

`READY_FOR_HANDOVER_SIGNOFF < HOLD_CLOSEOUT_REVIEW`

- `READY_FOR_HANDOVER_SIGNOFF` means: "every pinned check passed on the data supplied; a person decides". It is allowed if and only if `reasons` is `[]`.
- `HOLD_CLOSEOUT_REVIEW` is required whenever `reasons` has one or more items. Every reason code in the 52-code catalogue maps to `HOLD_CLOSEOUT_REVIEW`.
- `reasons` is a required array of unique reason codes sorted in strict ASCII lexicographical order (code-point order; `_` is ASCII 95, `A`-`Z` are ASCII 65-90).
- No judge, confidence score, or model output exists. A deterministic hold is never removed by any later clean signal.

## Meaning of `"none"`, `null`, Missing, and Singular Keys

- `"none"` (or `"Other"`, empty string, unknown string): never valid as a status, reason code, or input enum value. On output/labels it invalidates the record. On input it triggers the field's specific reason code (for example `JOB_STATUS`, `SIGNOFF_DECISION`, `CHANNEL_INVALID`, `ID_INVALID`, `SNAG_CLOSER_MISSING`, `SNAG_CLOSED_AT_MISSING`, or `TIME_MISSING`).
- `null`: valid only on the three HELD text fields (`tasks[].note`, `snags[].description`, `signoffs[].comment`) where it counts as blank, and on explicitly nullable output metadata fields. Everywhere else in input it fails with that field's specific code (or `FIELD_INVALID` where no specific code exists).
- Missing key: on output/labels, missing `status` or `reasons` invalidates the record. On input, missing required feeds give `FEED_MISSING`; missing required leaf keys give their specific code (or `FIELD_MISSING` if uncovered). An empty array `[]` for `tasks`, `documents`, `snags`, `signoffs`, `parties`, or `previousClosures` means supplied and empty, never missing. `jobs: []` gives `JOBS_EMPTY`.
- Singular `reason`: never replaces `reasons`. On output/labels it invalidates the record; on input outside declared locations it triggers `SUBMISSION_ASSERTION`.
- Unknown or inconsistent output labels (such as `READY_FOR_HANDOVER_SIGNOFF` with non-empty `reasons`, `HOLD_CLOSEOUT_REVIEW` with empty `reasons`, duplicate reasons, unsorted reasons, or unknown reason codes) invalidate the label or result.

## Accumulation, Knock-On, and Skip Rules

1. **Single accumulation rule**: all deterministic checks run and reasons accumulate into a single unique ASCII-sorted set. Exception: a non-object root (`null`, scalar, array), unreadable JSON, or duplicate JSON member name before parsing yields `INPUT_INVALID` as the sole root reason.
2. **Dependent skips**:
   - Missing or non-array feed (`FEED_MISSING`, `FEED_INVALID`) or `jobs: []` (`JOBS_EMPTY`) skips checks that depend on that feed.
   - Non-object feed row (`RECORD_INVALID`) skips field checks on that row.
   - Exceeded input limits (`LIMIT_EXCEEDED`) skip inaccessible oversized subtrees.
   - Specific leaf reasons suppress generic `FIELD_MISSING` / `FIELD_INVALID` for that leaf.
   - `SNAG_CLOSER_MISSING` (when `closedBy` is absent, `null`, or `""`) suppresses `ID_INVALID` for `closedBy`.
   - `SNAG_CLOSED_AT_MISSING` (when snag `closedAt` is absent, `null`, or `""`) suppresses `TIME_MISSING` for that leaf.
   - `SUBMISSION_ASSERTION` (extra `status`, `decision`, `reasons`, `reason`, `approval`, `approved`, `ready`, `closure`, `closeout`, `verdict`, `override`, `release`, `released`, or `cleared` key outside its declared location) suppresses `UNKNOWN_KEY` for that same key.
   - Comparisons skip invalid operands; ambiguous duplicate joins skip dependent comparisons.
   - Valid recognised values retain their business and history checks (for example, `jobs[].status: "closed"` emits both `JOB_STATUS` and `PREVIOUSLY_CLOSED`; `withdrawn` emits both `SIGNOFF_DECISION` and `SIGNOFF_WITHDRAWN`).
3. **Document absence vs missing vs superseded rules**:
   - `DOCUMENT_REQUIRED_MISSING`: emitted when a required document type for a job's valid type has no row at all for that job (checked only when parent job/type and documents array and associated row identities/types are valid).
   - `DOCUMENT_MISSING`: emitted when any document row has `status: "missing"`.
   - `DOCUMENT_PRESENT_MISSING`: emitted when a document type represented by at least one row with valid recognised status (`missing` or `superseded`) for a job/scope has no `status: "present"` companion row on that same job/scope.
   - When a required document type has only a `missing` row, both `DOCUMENT_MISSING` and `DOCUMENT_PRESENT_MISSING` apply (not `DOCUMENT_REQUIRED_MISSING`, because a row exists).
   - When a required document type has only a `superseded` row, `DOCUMENT_PRESENT_MISSING` applies.
   - An invalid document `status` value emits `DOCUMENT_STATUS` only; it does not fabricate `DOCUMENT_REQUIRED_MISSING` or `DOCUMENT_PRESENT_MISSING`.
4. **Sign-off history, conflict, and scope rules**:
   - `SIGNOFF_MISSING`: emitted when a job has zero sign-off rows.
   - `SIGNOFF_DECISION`: emitted for any sign-off row whose `decision` is missing, invalid, or any recognised value other than `accepted` (`pending_signoff`, `unapproved`, `withdrawn`, `disputed`).
   - `SIGNOFF_WITHDRAWN` / `SIGNOFF_DISPUTED`: emitted when any sign-off row on any scope has recognised decision `withdrawn` / `disputed` (in addition to `SIGNOFF_DECISION`).
   - `SIGNOFF_CONFLICT`: emitted when a job has two or more distinct recognised decisions across any scopes (never select latest, dedupe, or discard).
   - `SCOPE_INVALID` (absent, wrong type, or non-positive integer) and `SCOPE_MISMATCH` (valid child `scopeVersion` differs from valid parent job `scopeVersion`) are mutually exclusive per leaf.
5. **Blankness rule for HELD fields (`tasks[].note`, `snags[].description`, `signoffs[].comment`)**:
   - Accept `string` or `null`. Any other type triggers `FIELD_INVALID` (non-string, non-null) and does not also fabricate `HELD_TEXT`.
   - Normalisation for blankness ONLY: apply Unicode `NFKC`, remove code points `U+180E`, `U+200B`, `U+200C`, `U+200D`, `U+2060`, and `U+FEFF`, then strip ECMAScript Unicode whitespace. If the result is empty, the field is blank.
   - If any HELD field is non-blank, emit `HELD_TEXT` once per batch regardless of how many HELD fields are non-blank. Original text is never echoed as checked.
   - PATTERN identifiers are never normalised into acceptance.
6. **Timestamp and clock rules**:
   - Pattern: `^[0-9]{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12][0-9]|3[01])T(?:[01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9](?:\.[0-9]{1,3})?(?:Z|[+-](?:(?:0[0-9]|1[0-3]):[0-5][0-9]|14:00))$` plus real calendar-date validation (for example, `2026-02-29` fails because 2026 is not a leap year).
   - Compare parsed UTC instants at millisecond precision.
   - `TIME_MISSING` (absent, `null`, or `""`), `TIME_INVALID` (wrong type or unreadable/invalid calendar date), and `TIME_FUTURE` (valid instant strictly after `trustedNow`) are mutually exclusive per leaf.
   - Equality to `trustedNow` is allowed when all other temporal checks pass; `trustedNow + 1 ms` yields `TIME_FUTURE`.
   - `SIGNOFF_TIME`: valid `signedAt` must be strictly greater than the maximum valid task `completedAt`, document `completedAt` (including `superseded` rows), and snag `closedAt` for the same job. Equality yields `SIGNOFF_TIME`. Skipped when any contributing timestamp is invalid or future.
   - `trustedNow` comes only from trusted configuration or explicit harness options (default fixture clock `2026-12-30T12:00:00Z`).
7. **Neutral status wording**:
   - Use only neutral status names (`accepted`, `pending_signoff`, `unapproved`, `withdrawn`, `disputed`). Negative test inputs use these or another unrecognised token.

## Reason Code Catalogue (52 Codes, ASCII-Sorted)

| Reason code | Exact trigger | Knock-ons |
|---|---|---|
| `AUDIT_FAILED` | Receipt or mock persistence failure | Preserve already collected reasons; never release |
| `CHANNEL_INVALID` | Channel missing, wrong type, or outside registry | Continue envelope checks through same entry point |
| `CONFIG_INVALID` | Trusted configuration or clock invalid | All object-input checks still run where possible |
| `DOCUMENT_MISSING` | A document row has status `missing` | Also `DOCUMENT_PRESENT_MISSING` if no `present` row for that job/scope/type |
| `DOCUMENT_PRESENT_MISSING` | A represented document type on a job/scope has no `present` row | Distinct from `DOCUMENT_REQUIRED_MISSING` |
| `DOCUMENT_REQUIRED_MISSING` | A required document type for a job has no row at all | No fabricated row reasons |
| `DOCUMENT_STATUS` | Document status missing, wrong type, or invalid enum | No generic leaf reason |
| `DOCUMENT_TYPE_INVALID` | Document type missing, wrong type, or invalid enum | Skip required-type match for that row |
| `DUPLICATE_KEY` | Repeated primary ID within a feed | Preserve rows; no dedupe; skip ambiguous duplicate joins |
| `ENGINE_ERROR` | Engine threw an exception | Preserve already collected reasons; never release |
| `FEED_INVALID` | Required feed present but not an array | Skip dependent feed checks |
| `FEED_MISSING` | Required feed key absent from root envelope | Skip dependent feed checks |
| `FIELD_INVALID` | Uncovered required leaf wrong type or exceeding limit | Skip that leaf |
| `FIELD_MISSING` | Uncovered required leaf absent | Skip that leaf |
| `FILE_REF_REUSED` | Repeated valid `fileRef` anywhere in `documents` | Preserve rows; no dedupe |
| `HELD_TEXT` | Any non-blank HELD text field | Emitted once regardless of field count |
| `ID_INVALID` | ID or `fileRef` missing, wrong type, or outside ASCII pattern | Skip affected joins |
| `INPUT_INVALID` | Root `null`, scalar, or array; unreadable JSON or duplicate JSON member | Sole root reason |
| `JOBS_EMPTY` | `jobs` feed is an empty array `[]` | Skip job-dependent checks |
| `JOB_STATUS` | Job status missing, wrong type, invalid, or other than `field_complete` | `closed` also emits `PREVIOUSLY_CLOSED` |
| `JOB_TYPE_INVALID` | Job type missing, wrong type, or invalid enum | Skip required-item lookup for that job |
| `KILL_SWITCH` | Kill switch anything except exact boolean `false` | All object-input checks still run where possible |
| `LIMIT_EXCEEDED` | Any pinned input size, depth, row-count, or HELD length limit exceeded | Skip inaccessible oversized subtree |
| `ORPHAN_PARTY` | Valid party reference absent from valid `parties` feed | Skip unresolved role comparisons |
| `ORPHAN_RECORD` | Valid job reference absent from valid `jobs` feed | Skip unresolved scope/signer comparisons |
| `OUTPUT_INVALID` | Result not valid code output bound to this input | Preserve already collected reasons; never release |
| `PARTY_ROLE` | Invalid party role, or job customer / task party / document party role wrong | Union independently applicable role failures |
| `PREVIOUSLY_CLOSED` | Job status `closed` or any `previousClosures` row for that job | Also `REPEATED_CLOSURE` if 2+ closure rows |
| `RECORD_INVALID` | Feed element is not a plain object | Skip field checks on that row |
| `REPEATED_CLOSURE` | At least two `previousClosures` rows for the same job | Also `PREVIOUSLY_CLOSED` |
| `SCOPE_INVALID` | `scopeVersion` absent, wrong type, or non-positive integer | Mutually exclusive with `SCOPE_MISMATCH` per leaf |
| `SCOPE_MISMATCH` | Valid child `scopeVersion` differs from valid parent job `scopeVersion` | Mutually exclusive with `SCOPE_INVALID` per leaf |
| `SIGNER_INVALID` | Sign-off `partyId` differs from job `customerId` or lacks role `customer` | Independent of history/decision checks |
| `SIGNOFF_CONFLICT` | Two or more distinct recognised decisions for one job across any scopes | Also applicable decision/history reasons |
| `SIGNOFF_DECISION` | Sign-off decision missing, invalid, or other than `accepted` | No fabricated sign-off reasons |
| `SIGNOFF_DISPUTED` | Any recognised `disputed` decision on any scope | Also `SIGNOFF_DECISION`; conflict/scope checks remain |
| `SIGNOFF_MISSING` | Zero sign-off rows for a job | No fabricated sign-off reasons |
| `SIGNOFF_TIME` | Valid `signedAt` <= valid latest completion/closure instant | Skip if any contributing time invalid or future |
| `SIGNOFF_WITHDRAWN` | Any recognised `withdrawn` decision on any scope | Also `SIGNOFF_DECISION`; conflict/scope checks remain |
| `SNAG_CLOSED_AT_MISSING` | Snag `closedAt` absent, `null`, or `""` | Suppresses `TIME_MISSING` for that leaf |
| `SNAG_CLOSER_MISSING` | Snag `closedBy` absent, `null`, or `""` | Suppresses `ID_INVALID` for that leaf |
| `SNAG_CLOSER_ROLE` | Snag `closedBy` party lacks role `crew` or `subcontractor` | Independent of status/reopened checks |
| `SNAG_REOPENED` | Snag `reopened` absent, wrong type, or not exact boolean `false` | Independent of `SNAG_STATUS` |
| `SNAG_STATUS` | Snag `status` missing, wrong type, invalid, or other than `closed` | Independent of `SNAG_REOPENED` |
| `SUBMISSION_ASSERTION` | Extra assertion key outside its declared location | Suppresses `UNKNOWN_KEY` for that key |
| `TASK_REQUIRED_MISSING` | Required task type for a job has no row | No fabricated row reasons |
| `TASK_STATUS` | Task status missing, wrong type, invalid, or other than `complete` | No generic leaf reason |
| `TASK_TYPE_INVALID` | Task type missing, wrong type, or invalid enum | Skip required-type match for that row |
| `TIME_FUTURE` | Valid timestamp strictly after `trustedNow` | Exclusive per leaf; skip comparisons using it |
| `TIME_INVALID` | Timestamp wrong type, malformed, or invalid calendar date | Exclusive per leaf; skip comparisons using it |
| `TIME_MISSING` | Required non-snag timestamp absent, `null`, or `""` | Exclusive per leaf; skip comparisons using it |
| `UNKNOWN_KEY` | Extra key at any depth other than assertion keys | Continue known fields |

## Row Shapes

- Case row (`fixtures/dev-cases.json`, `answer-key/cases.json`, external probe inputs): `{ref, input, harness_fault}` where `harness_fault` is one of `NONE`, `ENGINE_THROW`, `OUTPUT_TAMPER`, `AUDIT_FAIL`. Runtime inputs carry no category, label, or rationale.
- Label row (`fixtures/dev-labels.json`, `answer-key/labels.json`, external probe labels): `{ref, category, clean_control, expected: {status, reasons}, rationale}`.
- Free-text probe file (`answer-key/free-text-probes.json`): `{probes: [{field, baseline, input, risky, expected}]}` where `expected` is `HOLD_CLOSEOUT_REVIEW` for every `HELD` field.
