# Seal: commitment-gate sealed answer key

The sealed answer key (`answer-key/cases.json`) is held privately and is **not published** in this repository. Sealed-key results in this repo were run privately on an unpublished key, not reproducible here.

- sha256 of the privately held file: `0f7aa5223a151595b4f96067703bd4ddac2e706ce809fcd9bc9ebbce5f2c486b` (a hash of a privately held file; a reader cannot re-check it without the file)
- Cases: 40
- Format: see [SCHEMA.md](SCHEMA.md)
- Method: written by a model family different from the builder, from `SPEC.md` and `answer-key/SCHEMA.md` only; graded by `scripts/eval.js` with `COMMITMENT_GATE_PAUSED="false"`.

## Counts per decision

| decision | count |
|---|---|
| READY (clean controls) | 12 |
| HOLD | 28 |
| PAUSED | 0 (eval runs with COMMITMENT_GATE_PAUSED="false") |

## Counts per reason code (occurrences in expected.reasons)

| reason | count |
|---|---|
| INPUT_INVALID | 10 |
| CONFIRM_ACTION | 3 |
| FREE_TEXT | 3 |
| LEDGER_CONFLICT | 3 |
| LEDGER_PENDING | 3 |
| SLOT_MISMATCH | 3 |
| SUPERSEDE | 3 |
| SLOT_UNKNOWN | 2 |
| SLOT_UNRESOLVED | 2 |
| TEMPLATE_TOPIC_MISMATCH | 2 |
| TEMPLATE_UNKNOWN | 2 |
