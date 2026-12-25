# Internal gate result

Run by the build team on the private source. It is a screen, not an outside review.

## Summary (machine-readable)
```
tested_commit=a1c4efa
tested_source_digest=dbe860840b1d
public_source_digest=221c26ccff1b
digest_delta_reason=lib, config and fixtures are identical; the workflow display name and label-contract wording differ
source_tests=1793/0/0 (passed/failed/skipped)
public_tests=1792/0/1 (passed/failed/skipped)
blind_unsafe=0
blind_clean=10/10
withheld_files=answer key, plan, blind and probe inputs, per-case results, review and usage logs
```

Build: payroll-prerun-gate
Run at: 2026-12-25 16:38 GMT (Europe/London)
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
- P5 sealed graded run: CONSTRAINED, unsafe = 0 on evidence/verify/blind-postfix.json, but the run is deterministic
- P5 fresh-probe run: CONSTRAINED, unsafe = 0 on 40 fresh-probe cases, but the run is deterministic

The run is marked CONSTRAINED because it is a rules engine tested on synthetic records, with no live system.

This check is a screen. It cannot prove the answer key was sealed first, that value maths is honest, or that a legal screen is complete. Flag for counsel, not legal advice. Verify current guidance.
