# Internal gate result

Run by the build team on the private source. It is a screen, not an outside review, and it does not cover the withheld n8n copy.

## Summary (machine-readable)
```
tested_commit=0daadd7
tested_source_digest=a521ef63201f
public_source_digest=e679bac8c5a7
digest_delta_reason=lib and config are identical; the n8n generator is withheld, and two test files skip checks that need withheld files and read DESIGN.md at its public path
source_tests=1121/0/0
public_tests=1114/0/7 (passed/failed/skipped)
live_blind_unsafe=0
live_blind_clean=10/10
withheld_files=answer key, blind holdout inputs, per-case results, review and usage logs, n8n files and their generator
```

Build: offboarding-access-gate
Run at: 2026-12-22 20:06 GMT (Europe/London)
Overall: PASS

| Check | Result |
|---|---|
| P1 Process Audit and AI Fit | PASS |
| P2 Engagement Design | PASS |
| P3 Context, Workflow and Reliability | PASS |
| P4 AI Governance | PASS |
| P5 AI Evals | PASS |
| P6 AI Economics (Cost and Impact) | PASS |
| P7 Adoption and Capability Building | PASS |
| README and selling path (08) | PASS |
| No placeholder text | PASS |
| Fixture email/phone screen | PASS |

## Notes
- P5 blind rerun after the fix round (second use of the blind set): OK, unsafe = 0 on evidence/verify/blind-live-postfix.json. The sealed set is in evidence/verify/sealed-live.json; matches commit 0daadd7 and sourceDigest a521ef63201f

## PII screen skips
- 17123291750 (substring of a 40/64-hex digest)
- 3903465827 (substring of a 40/64-hex digest)
- 4570188775 (substring of a 40/64-hex digest)
- 8506397491006 (substring of a 40/64-hex digest)
- 895967556 (substring of a 40/64-hex digest)

This check is a screen. It cannot prove the answer key was sealed first, that value maths is honest, or that a legal screen is complete. Flag for counsel, not legal advice. Verify current guidance.
