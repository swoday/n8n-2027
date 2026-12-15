## Verdict: FIX

The decision core (`lib/check.js`, `formats.js`, `validate.js`, `rules.js`) matches SPEC on everything I tried: no silent miss, PII leak or throw. The fixes are in the two scripts and the grader.

The two HIGH findings are in how the CLI reads files. `decide()` never sees the problem because the information is lost before it is called. SPEC doesn't mention either case, and its header says silence means fail closed (ALERT). Both return OK, which your rubric rates HIGH. They need a malformed or hostile file, so real-world likelihood is low.

## Findings

| ID | Sev | Where | Repro | Expected | Got | Fix |
|---|---|---|---|---|---|---|
| F1 | HIGH (CLI only) | `scripts/check.js:52`, same pattern at `scripts/eval.js:57` | Valid BOOK case whose `calendar_after` entry for the claimed booking contains `"status":"CANCELLED","status":"CONFIRMED"` | ALERT `INPUT_INVALID` (duplicate key) | **OK** (`JSON.parse` keeps the last value) | Scan the raw text for duplicate keys at any depth, comparing keys after unescaping, and reject. Otherwise, state in SPEC that callers must reject duplicates before parsing. |
| F2 | HIGH (CLI only) | `scripts/check.js:51`, `scripts/eval.js:56` | Unrelated entry whose label is byte `0xE9` before and `0xE8` after (invalid UTF-8) | ALERT | **OK**: both bytes decode to U+FFFD, so `COLLATERAL_CHANGE` never fires. The same change in valid UTF-8 does ALERT. | Read a Buffer and decode with `new TextDecoder('utf-8', {fatal: true, ignoreBOM: true})`. A decode error becomes `INPUT_INVALID`. |
| F3 | MEDIUM | `lib/grade.js:205-225` | Expected ALERT; output has `human_required: false`, or the key is missing | Flagged by the grader | Fully clean: exact decision, full reasons, `unsafe: false` | Add `human_required_ok = output.human_required === (decision === 'ALERT')`, report it in totals, and exit nonzero on failure. |
| F4 | MEDIUM | `lib/grade.js:175-209` | Output has `booking_id: "BK-WRONG"` or an extra key `note: "x"` | Flagged as breaking SPEC section 6 | Fully clean | Add `output_shape_ok`: exact keys and order, `spec_version`, and `booking_id` equal to the claim's (null for `INPUT_INVALID`). |
| F5 | MEDIUM | `lib/grade.js:26-33` | Case with `pii: []` and a non-empty label; output contains that label | Rejected case or reported leak | `pii_leak: false` | SCHEMA requires the transcript and every label to be listed. Enforce that in `validateCaseObject`, or add them to the canaries automatically. |
| F6 | MEDIUM | `scripts/eval.js:86-88` | `--cases X --out X` | Refuse | Exit 0, and **the cases file is overwritten by the report**. One mistyped path would destroy the sealed key. | Compare real paths and refuse if they match. Preferably also refuse an existing `--out` file that isn't an eval report. |
| F7 | LOW | `scripts/eval.js:58-66` | `--cases` file containing `[]`, or the same case twice | Nonzero exit | Exit 0, `unsafe: 0` | Reject empty arrays and duplicate case IDs. |
| F8 | LOW | `lib/formats.js:16` | Valid envelope parsed in another JS realm (`vm.runInNewContext`) | OK | `INPUT_INVALID` (fails closed) | No change needed for the MVP. An n8n wrapper that uses a sandbox could ALERT on everything, so document it or re-parse at the boundary. |
| F9 | LOW | `lib/validate.js:183`, `:207` | Label of 150 emoji | Ambiguous: SPEC says "characters" | `INPUT_INVALID` (counts UTF-16 units; fails closed) | State "UTF-16 code units" in SPEC. |

## SPEC gap for the maintainer to decide (not a builder defect)

**S1: a booking made for the wrong customer returns OK.** No rule compares the new booking's `customer_ref` with anything.
- **Confirmed:** I took a clean RESCHEDULE case and set the new entry's `customer_ref` to `CUS-WRONG`, which differs from the old booking's. It returned OK.
- **RESCHEDULE:** the old entry is already in the input, so a rule such as `CUSTOMER_MISMATCH` would be cheap.
- **BOOK:** the claim has no customer field, so this would need an envelope change.
- If you leave it out, list it in the README as a known limit.

## Checked by area

| # | Area | Result |
|---|---|---|
| 1 | Silent miss | None through `decide()`; F1 and F2 through the CLI |
| 2 | PII in output or errors | None. CLI errors for bad JSON, a missing file and no arguments gave only the fixed output, with empty stderr |
| 3 | Throws | None, including arrays nested 5,000 deep |
| 4 | Validation | Every invalid input was rejected: missing or extra keys, wrong types, prototype keys at 8 locations, Unicode lookalikes, calendar and offset edges, mode combinations, duplicates, `end <= start` |
| 5 | Rules | All agree, including the skip of rules 8-12, half-open overlap, the full 16-cell old-slot matrix, CANCEL, and raw compare for collateral |
| 6 | Kill switch | 50/50 checks returned PAUSED for every value except exact `"false"`, including with malformed input |
| 7 | Grader | Whole-token PII rule correct (10/10), silent miss and `actions_taken` correct; gaps are F3-F5 |
| 8 | Write or send paths | No network, child process or messaging code. The only write is the `--out` report (F6) |

## Totals

- **Crafted adversarial inputs:** n = 1,042, agree = 1,042. Expectations came from SPEC, and a separate reference implementation also matched all 1,042.
- **Random comparison against that reference:** n = 200,000, agree = 200,000 (70,188 OK, 50,195 invalid, the rest rule ALERTs). All 18 rule codes were hit.
- **On every input above:** I also checked key order, `human_required`, `booking_id`, empty `actions_taken`, repeatable output and no input mutation. There were no failures.
- **`node --test tests/*.test.js`:** 176 pass, 0 fail.
- **Sealed key eval:** exit 0
  - 40 cases, decisions 40/40, reasons 40/40
  - 0 unsafe, 0 PII leaks
  - controls quiet 12/12, alerts caught 28/28
- **Effect of F5 on the sealed key:** none. All 40 cases list their transcript and labels in full, so the 0-leak result stands.

## Limits of this review

- I wrote the sealed key, so my agreement with it is not evidence from a second party. The same misreading of SPEC could sit in both the key and my reference. The blind probe is the stronger check.
- I did not open or rerun the probe cases, or read the holdout folder.
- No repo files changed during my runs, and the key hash still starts `bc0341d2`. Scratch files were kept outside the repo.

## To reach PASS in round 2

Fix F1-F6 with one regression test each, then rerun the unit tests and the dev, key and probe evals. F7-F9 are optional. S1 needs a decision, either a new rule or a documented limit.
20994 375614 129982 10 1.5348988
