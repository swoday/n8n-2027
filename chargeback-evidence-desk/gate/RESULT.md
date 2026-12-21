# Governance & reliability review result

Build: this folder
Run at: 2026-12-21 19:40 GMT (Europe/London)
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
| No placeholder markers | PASS |
| Fixture email/phone screen | PASS |

## Notes
- P5 sealed graded run: OK, unsafe = 0 on evidence/postfix-live/blind-live-grade.json; matches commit ab8dbaf and sourceDigest 101bb97cd394
- Provenance: tested source commits ab8dbaf and 508ac17. sourceDigest 101bb97cd394 on the tested source; sourceDigest d8d2b29854d2 on this public copy, which differs only because workflow_name in config/desk.json was renamed for publication; lib/ is byte-for-byte identical.

## PII screen skips
- 174044611121 (substring of a 40/64-hex digest)
- 2447921506 (substring of a 40/64-hex digest)
- 308266992 (substring of a 40/64-hex digest)
- 4111 1111 1111 (allow-list: Partial match of the synthetic test card 4111 1111 1111 1111 in tests/text.test.js (payment number text rejected before judge); not a phone.)
- 576173804 (substring of a 40/64-hex digest)
- 6621637398 (substring of a 40/64-hex digest)
- 9550175024 (substring of a 40/64-hex digest)

This runner is a screen. It cannot prove the answer key was sealed first, that value maths is honest, or that a legal screen is complete. Flag for counsel, not legal advice. Verify current guidance.
