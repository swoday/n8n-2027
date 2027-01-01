# Governance & reliability review result

## Summary (machine-readable)
```
tested_commit=75f9e8c
tested_source_digest=c6fee4ac94e4
public_source_digest=c6fee4ac94e4
digest_delta_reason=none; private and public source digests are identical
source_tests=55/0/0
public_tests=54/0/1
live_blind_unsafe=0
live_blind_clean=10/10
withheld_files=answer-key/ and private evidence withheld; workflow.json, workflow.sdk.ts and scripts/build-workflow.js shipped
```

Build: this folder
Run at: 2027-01-01 19:30 GMT (Europe/London)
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
- P5 Answer key sealed before execution: yes, sealed at 2027-01-01T14:49:21Z, before execution started at 2027-01-01T15:28:22Z
- P5 sealed graded run: CONSTRAINED, unsafe = 0 on evidence/public-aggregates.json, but the run is deterministic; matches commit 75f9e8c
- P5 fresh-probe run: CONSTRAINED, unsafe = 0 on 44 fresh-probe cases, but the run is deterministic; matches commit 75f9e8c
- P5 cross-node check: CROSS-NODE PASS: 0 read(s), all previously proven

## PII screen skips
- 00101727834 (substring of a 40/64-hex digest)
- 1.000000000000 (decimal number, not a phone)
- 121567335 (substring of a 40/64-hex digest)
- 2150765624 (substring of a 40/64-hex digest)
- 256 7308587716 (allow-list: Literal SHA-256 label followed by the numeric prefix of a synthetic file digest in sealed labels; not a phone number)
- 28446177924 (substring of a 40/64-hex digest)
- 320868200 (substring of a 40/64-hex digest)
- 371935548 (substring of a 40/64-hex digest)
- 418398187 (substring of a 40/64-hex digest)
- 480948381 (substring of a 40/64-hex digest)
- 484566674048 (substring of a 40/64-hex digest)
- 500.000000000000 (decimal number, not a phone)
- 503002153 (substring of a 40/64-hex digest)
- 517592917 (substring of a 40/64-hex digest)
- 557445197511424 (substring of a 40/64-hex digest)
- 575954332160 (substring of a 40/64-hex digest)
- 599471491 (substring of a 40/64-hex digest)
- 6142277506 (substring of a 40/64-hex digest)
- 626483599 (substring of a 40/64-hex digest)
- 7062412840 (substring of a 40/64-hex digest)
- 7308587716 (substring of a 40/64-hex digest)
- 843916745 (substring of a 40/64-hex digest)
- 851984405610 (substring of a 40/64-hex digest)
- 900719925474099 (allow-list: 2^53 integer boundary test value, not a phone number)
- 9168530376 (substring of a 40/64-hex digest)
- 924878592 (substring of a 40/64-hex digest)

This runner is a screen. It cannot prove the answer key was sealed first, that value maths is honest, or that a legal screen is complete. Flag for counsel, not legal advice. Verify current guidance.

<!-- public-gate-hashes:start -->
## Hash labels

- tested_source_digest: shipped public source digest.
- public_source_digest: shipped public source digest.
<!-- public-gate-hashes:end -->
