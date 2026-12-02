# Answer Key Seal — The Quote Chaser (`quote-follow-up-desk`)

- Sealed by: Forge fixture worker (agy)
- Sealed before any implementation run: yes
- Isolation rule: Never edit `answer-key/` after sealing; runtime code (`lib/`, `workflow.json`, `workflow.sdk.ts`) never reads `answer-key/`.

## Counts
- PLAN cases covered: 66 (`Q01`–`Q50` = 50, `S01`–`S08` = 8, `D01`–`D08` = 8)
- Executable scenarios in `answer-key/cases.json`: 84 (`reply`: 50, `schedule`: 22, `draft`: 12)
- Runtime input scenarios in `tests/fixtures/inputs.json`: 84 (1-to-1 input parity, zero `expected`/`why` fields)

## Checksums (sha256)
- `answer-key/cases.json`: `a18fc4680ac25ed9026492ec315f91cc37ca3aaecc96153ee80da4c087a72973`
