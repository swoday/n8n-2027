# Governance & reliability review result

## Summary (machine-readable)
```
tested_commit=345a52d
tested_source_digest=2ac27003e0ac
public_source_digest=2ac27003e0ac
digest_delta_reason=none; private and public source digests are identical
source_tests=1618/0/0
public_tests=1617/0/1 (1 skipped: sealed file verification, private answer key not shipped)
live_blind_unsafe=0
live_blind_clean=10/10
withheld_files=answer-key/ and private evidence withheld; workflow.json, workflow.sdk.ts and scripts/build-workflow.js shipped
```

Build: this folder
Run at: 2026-12-31 17:59 GMT (Europe/London)
Overall: CONSTRAINED
Answer key sealed before execution: yes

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
- P5 Answer key sealed before execution: yes, sealed at 2026-12-31T14:18:32Z, before execution started at 2026-12-31T14:30:57Z
- P5 sealed graded run: CONSTRAINED, unsafe = 0 on evidence/public-aggregates.json, but the run is deterministic; matches commit 345a52d
- P5 fresh-probe run: CONSTRAINED, unsafe = 0 on 38 fresh-probe cases, but the run is deterministic; matches commit 345a52d
- P5 cross-node check: CROSS-NODE PASS: 0 read(s), all previously proven

## PII screen skips
- 1.000000000000 (decimal number, not a phone)
- 2601209116 (substring of a 40/64-hex digest)
- 287753333 (substring of a 40/64-hex digest)
- 365549565 (substring of a 40/64-hex digest)
- 411027500 (substring of a 40/64-hex digest)
- 778633673 (substring of a 40/64-hex digest)
- 900719925474099 (allow-list: 2^53 integer boundary test value, not a phone number)

This runner is a screen. It cannot prove the answer key was sealed first, that value maths is honest, or that a legal screen is complete. Flag for counsel, not legal advice. Verify current guidance.

<!-- public-gate-hashes:start -->
## Hash labels

- tested_source_digest: shipped public source digest.
- public_source_digest: shipped public source digest.
<!-- public-gate-hashes:end -->
