# Governance & reliability review result

## Summary (machine-readable)
```
tested_commit=2e63cb2
tested_source_digest=144f1b07f69f
public_source_digest=42c6748c066b
digest_delta_reason=public scrub replaced punctuation and removed one example applied-state phrase from SCHEMA.json and LABEL-CONTRACT.md, and updated the embedded workflow digest; lib/ unchanged
source_tests=2518/0/0
public_tests=2517/0/1
live_blind_unsafe=0
live_blind_clean=10/10
withheld_files=answer key, plan, blind and probe inputs, per-case results, review and usage logs
```

Build: this folder
Run at: 2026-12-29 18:22 GMT (Europe/London)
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
- P5 sealed graded run: CONSTRAINED, unsafe = 0 on evidence/verify/blind-postfix.json, but the run is deterministic; matches commit 2e63cb2
- P5 fresh-probe run: CONSTRAINED, unsafe = 0 on 27 fresh-probe cases, but the run is deterministic; matches commit 2e63cb2

## PII screen skips
- 069958343 (substring of a 40/64-hex digest)
- 101011210 (substring of a 40/64-hex digest)
- 114688424 (substring of a 40/64-hex digest)
- 5016755951 (substring of a 40/64-hex digest)
- 551924595 (substring of a 40/64-hex digest)
- 686330627 (substring of a 40/64-hex digest)
- 71766989857843 (substring of a 40/64-hex digest)

This runner is a screen. It cannot prove the answer key was sealed first, that value maths is honest, or that a legal screen is complete. Flag for counsel, not legal advice. Verify current guidance.
