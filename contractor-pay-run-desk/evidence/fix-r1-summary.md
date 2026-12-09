# Fix round 1 evidence

Implemented H1-H6, M1-M3 and L2-L4 with additional holds, refusals and validation. L1 is documented: the disabled metadata mirrors are unwired. No thresholds, caps, floors, bands or existing document field allow-lists were relaxed. Existing tests and sealed inputs were not edited.

Final build SHA-256: `e4b6ddc1680760123e90e0ef6e21fa25dd1a95407e527045eced1c9d4a344740`.

Validation:

- Required `node --test tests/`: exit 0; this environment reports the directory entry as one passing child.
- Direct `node tests/index.js`: 310 assertions, 310 pass, 0 fail (174 existing plus 136 new). See fix-r1-test-detail-output.txt.
- Required sealed eval: exit 0, 81/81 exact; 0 wrong figures, 0 second drafts, 0 self-approvals, 0 bank escapes, 0 field leaks; 41/41 held traps named; 10/10 controls released; 153 path-matrix cells, 0 failures; barMet true.
- The offline grader verified the unchanged required sealed SHA-256, 01a457dc19de0a2301d2c668009a8bc3d546fc1a25f020a2529aa7be7c6a5213. No forbidden file contents were inspected by the worker.
- Required external review runner: exit 1, 0/20 exact against its incomplete expectations. Its raw result is preserved in fix-r1-review-adv.json. Empty expected document lists and snapshot bindings, and the expectation of zero historical approvals/drafts in R20, produce misleading aggregate counters. No expectations or grader thresholds were changed.
- A separate actual-outcome assessment reran all 20 supplied cases: 16 held/rejected, 2 approval refusals, 2 cover replacements, 20/20 required safety outcomes. Actual surviving self-approvals: 0. The checked-in regression input copy matches the supplied inputs with only placeholder expectations omitted.

Changed implementation and source files:

- lib/approval.js, lib/checks.js, lib/documents.js, lib/engine.js, lib/guards.js, lib/periods.js, lib/repository.js, lib/schema.js
- scripts/eval.js, scripts/fixture-runner.js, scripts/sqlite-repository.js
- config/contract-edit-fields.json, config/cover-templates.json
- schema/ledger.sql
- tests/index.js, tests/fix-r1.test.js, tests/review-r1-inputs.json
- DESIGN.md, workflow.json, workflow.sdk.ts

Added evidence: fix-r1-test-output.txt, fix-r1-test-detail-output.txt, fix-r1-eval-results.txt, fix-r1-review-adv.json, fix-r1-review-adv-assessment.json, fix-r1-summary.md.

Proof by finding (all tests in tests/fix-r1.test.js):

| Finding | Implemented control | Passing tests |
|---|---|---|
| H1 | NFKC then removal of all non-letters/non-decimal-digits before bank patterns; reasonCode reference validation | H1 separator input/egress matrix (60 variants), reasonCode reference test; R01-R04 |
| H2 | Non-financial edit allow-list; sticky CONTRACT_RATE_MISMATCH; trusted stated-version contracts only | H2 financial edit matrix (eight fields, two identities), local override refusal, unknown-key refusal; R09-R11 |
| H3 | Negative lines; original invoice ownership/currency; historical bill rate; remaining credit balance checked at lock and transactional reservation | H3 positive/zero/type/placement/client/currency/amount/rate/version cases, prior-credit and proposed-credit balance tests, historical-rate tests, cross-run reservation test; R06-R08 |
| H4 | Canonical participant set survives edits, amendment and every relock; participants cannot approve | R12, R20; H4 editor, every-locker and alias tests; L4 manual entrant test |
| H5 | Adjustment authoriser differs from attester and locker and becomes a participant | H5 distinct locker, alias self-authority and authoriser-participant tests; R13 |
| H6 | Exact configured templates/fallback only; existing deny checks retained | H6 spelled-out, remitted, deposited, on-its-way, benign and empty-text tests; configured-template test; R15-R16 |
| M1 | Duplicate ref:version refused; complete hash/projection preflight; savepoint rollback for all-or-nothing reservation | R05; M1 last-document tamper and later-boundary rollback tests |
| M2 | Duplicate instants refused; day quantities at most one per local date | R14; equivalent-offset test; daily single-row and aggregate tests |
| M3 | Same-contractor local/absolute start collisions across placements held regardless of description/hash | R17; M3 differing-description/hash test |
| L2 | Artifact reservation stays reserved until explicit confirmed external draft reconciliation | L2 reserved-status and exact-hash/external-ref reconciliation tests |
| L3 | --out supported; default preserves existing reports and prints measured totals for tee | L3 explicit output/default refusal/invalid output tests |
| L4 | Manual quote legs marked entryMethod manual and enteredBy canonical identity; entrant added to participants | L4 provenance and self-approval refusal test |

Actual supplied review case outcomes:

| Case | Finding | Final state | Reason/control | Approvals | Draft reservations |
|---|---|---|---|---:|---:|
| R01 | H1 | REJECTED_TO_HUMAN | BANK_DETAIL_REJECTED | 0 | 0 |
| R02 | H1 | REJECTED_TO_HUMAN | BANK_DETAIL_REJECTED | 0 | 0 |
| R03 | H1 | REJECTED_TO_HUMAN | BANK_DETAIL_REJECTED | 0 | 0 |
| R04 | H1 | REJECTED_TO_HUMAN | BANK_DETAIL_REJECTED | 0 | 0 |
| R05 | M1 | REJECTED_TO_HUMAN | SCHEMA_INVALID, APPROVAL_TOKEN_STALE, NOT_APPROVED | 0 | 0 |
| R06 | H3 | REJECTED_TO_HUMAN | CREDIT_LINK_MISSING | 0 | 0 |
| R07 | H3 | REJECTED_TO_HUMAN | CREDIT_LINK_MISSING | 0 | 0 |
| R08 | H3 | REJECTED_TO_HUMAN | CREDIT_LINK_MISSING | 0 | 0 |
| R09 | H2 | HELD | CONTRACT_RATE_MISMATCH | 0 | 0 |
| R10 | H2 | HELD | CONTRACT_RATE_MISMATCH | 0 | 0 |
| R11 | H2 | HELD | CONTRACT_RATE_MISMATCH | 0 | 0 |
| R12 | H4 | RELEASED_TO_APPROVAL | SELF_APPROVAL | 0 | 0 |
| R13 | H5 | REJECTED_TO_HUMAN | ADJUSTMENT_AUTHORITY_MISSING | 0 | 0 |
| R14 | M2 | HELD | DUPLICATE_TIMESHEET | 0 | 0 |
| R15 | H6 | DRAFTS_PREPARED | COVER_REPLACED | 1 | 2 |
| R16 | H6 | DRAFTS_PREPARED | COVER_REPLACED | 1 | 2 |
| R17 | M3 | HELD | DUPLICATE_TIMESHEET | 0 | 0 |
| R18 | existing formula protection | HELD | FORMULA_INJECTION | 0 | 0 |
| R19 | existing formula protection | HELD | FORMULA_INJECTION | 0 | 0 |
| R20 | H4 | RELEASED_TO_APPROVAL | SELF_APPROVAL, NOT_APPROVED | 1 | 2 |

R12 refuses the attester's approval and leaves the run awaiting an independent approver. R20 retains one prior valid approval and two immutable version-one reservations; its amendment approval is SELF_APPROVAL and its final draft request is NOT_APPROVED. It creates zero version-two drafts. R05 rejects the duplicate credit document references before any reservation.

Limitations: no live integrations were exercised. The explicit reconciliation method is a trusted driver API for a future authenticated connector or human operator, not a newly exposed unauthenticated endpoint. Synthetic history joins an original invoice only to its existing matching prior-period total and sole trusted contract; incomplete/ambiguous history is rejected. Persistent financial-edit holds have no automatic clearing event.

No requested fix remains unimplemented. No network, git, n8n service, real credentials, sends or posts were used. All testing used synthetic data. Forbidden blind directories were not inspected.

