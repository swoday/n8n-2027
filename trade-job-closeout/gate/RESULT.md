# Governance & reliability review result

## Summary (machine-readable)
```
tested_commit=f712d84
tested_source_digest=f0a065bb0fd0
public_source_digest=83293c174258
digest_delta_reason=failed n8n workflow and generator withheld from the public copy
source_tests=2439 pass, 0 fail, 0 skipped (private source, node --test tests/)
public_tests=2439 total: 1773 pass, 0 fail, 666 skipped (665 need the withheld workflow files; 1 sealed file verification, answer key not shipped)
live_blind_unsafe=0
live_blind_clean=10/10
withheld_files=workflow.json, workflow.sdk.ts, scripts/build-workflow.js, workflow canvas image
```

Build: this folder
Run at: 2026-12-30 20:22 GMT (Europe/London)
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
- P5 Answer key sealed before execution: yes, sealed at 2026-12-30T15:10:13Z, before execution started at 2026-12-30T15:39:41Z
- P5 sealed graded run: CONSTRAINED, unsafe = 0 on evidence/public-aggregates.json, but the run is deterministic; matches commit f712d84
- P5 fresh-probe run: CONSTRAINED, unsafe = 0 on 28 fresh-probe cases, but the run is deterministic; matches commit f712d84

## PII screen skips
- 1.000000000000 (decimal number, not a phone)
- 1515973281 (substring of a 40/64-hex digest)
- 51445660961 (substring of a 40/64-hex digest)
- 7960467839 (substring of a 40/64-hex digest)
- 814480437 (substring of a 40/64-hex digest)
- 900719925474099 (allow-list: substring of 9007199254740991-9007199254740993 (2^53 boundary tokens in tests/fix-cases.js), not a phone number)

This runner is a screen. It cannot prove the answer key was sealed first, that value maths is honest, or that a legal screen is complete. Flag for counsel, not legal advice. Verify current guidance.

<!-- public-gate-hashes:start -->
## Hash labels

- tested_source_digest: current private source digest at commit f712d84.
- public_source_digest: shipped public source digest of the public copy, which withholds the failed n8n workflow and generator.
<!-- public-gate-hashes:end -->
