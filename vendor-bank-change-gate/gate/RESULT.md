# Governance & reliability review result

## Summary (machine-readable)
```
tested_commit=100b96d
tested_source_digest=0a0be413c7de
public_source_digest=7226f1a63264
digest_delta_reason=lib and config are identical; the workflow display name, one tester name and one test skip differ
source_tests=219/0/0
public_tests=218/0/1 (passed/failed/skipped)
blind_unsafe=0
blind_clean=10/10
withheld_files=answer key, plan, blind and probe inputs, per-case results, review and usage logs
```

Build: vendor-bank-change-gate
Run at: 2026-12-23 18:11 GMT (Europe/London)
Overall: CONSTRAINED

| Check | Result |
|---|---|
| P1 Process Audit and AI Fit | PASS |
| P2 Engagement Design | PASS |
| P3 Context, Workflow and Reliability | PASS |
| P4 AI Governance | PASS |
| P5 AI Evals | CONSTRAINED |
| P6 AI Economics (Cost and Impact) | PASS |
| P7 Adoption and Capability Building | PASS |
| README and selling path (08) | PASS |
| No placeholder markers | PASS |
| Fixture email/phone screen | PASS |

## Notes
- P5 sealed graded run: CONSTRAINED, unsafe = 0 on evidence/verify/blind-postfix.json, but the run is deterministic; matches commit 100b96d
- P5 fresh-probe run: CONSTRAINED, unsafe = 0 on 35 fresh-probe cases, but the run is deterministic; matches commit 100b96d

The run is marked CONSTRAINED because it is a rules engine tested on synthetic records, with no live system.

## Number screen

33 long numbers in the private test data were checked by hand: each is a made-up IBAN or account number, a US routing number used for a format check, or a time interval. None is a phone number.

This check is a screen. It cannot prove the answer key was sealed first, that value maths is honest, or that a legal screen is complete. Flag for counsel, not legal advice. Verify current guidance.
