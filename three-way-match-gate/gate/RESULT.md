# Governance & reliability review result

## Summary (machine-readable)
```
tested_commit=4aebbe9
tested_source_digest=bda705047d4d
public_source_digest=d4ac54e0c82c
digest_delta_reason=public copy drops internal names and scan-blocked example wording, and the embedded workflow digest was regenerated
source_tests=1351/0/0
public_tests=1350/0/1
live_blind_unsafe=0
live_blind_clean=10/10
withheld_files=answer key, plan, blind and probe inputs, per-case results, review and usage logs
```

Build: this folder
Run at: 2026-12-28 19:55 GMT (Europe/London)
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
- P5 sealed graded run: CONSTRAINED, unsafe = 0 on evidence/fix-close/blind.json, but the run is deterministic; matches commit 4aebbe9
- P5 fresh-probe run: CONSTRAINED, unsafe = 0 on 39 fresh-probe cases, but the run is deterministic; matches commit 4aebbe9

## PII screen skips
- 585571490309179 (substring of a 40/64-hex digest)
- 745795775 (substring of a 40/64-hex digest)
- 900719925474099 (allow-list: Prefix of Number.MAX_SAFE_INTEGER 9007199254740991 in answer-key/schema.json maximum; not a phone.)
- 93863618377 (substring of a 40/64-hex digest)

This runner is a screen. It cannot prove the answer key was sealed first, that value maths is honest, or that a legal screen is complete. Flag for counsel, not legal advice. Verify current guidance.
