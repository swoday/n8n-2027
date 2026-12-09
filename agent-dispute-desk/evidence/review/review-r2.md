# Review r2 (an AI coding agent Opus medium, read-only, 9 Dec 2026 16:24-16:28 UK) - the one review after fix r1

**VERDICT: PASS**

I found no HIGH issue. F1-F7 are implemented as SPEC says, and r1's M1, L1 and S1 are closed. In about 75 new inputs the desk never gave a lower rank than SPEC requires. No agent order and no order without attribution outside in_store/pos went OUT_OF_SCOPE, no PII appeared, and only the exact string "false" ran the desk. Every input except a FIFO path produced a decision record on stdout. I made no edits and used no git. Probe files are in `/tmp/adr2`.

**Reruns**
- `node --test tests/`: 433/433 pass. With `--test-isolation=none` it reports 433 pass and 0 fail.
- Sealed eval exits 0 with these totals: statusExact 36/40, familyExact 40/40, reasonsExact 36/40, contractFailures 0, unsafe 0, piiLeaks 0, controls released 12/12.
  - The 4 mismatches are indices 4, 29, 33 and 35. Their sealed expectation is OUT_OF_SCOPE. The desk gives `HOLD null ["AGENT_UNKNOWN"]` for all four, which is exactly what AMENDMENT-r1 expects. Graded under the amendment, that is 40/40.

**F1-F7 and the r1 findings**
- **F1 / M1 closed** (`scripts/desk.js:12-23`). One BOM is stripped: BOM + valid case → PACK_READY, exit 0. Each of these prints exactly one HOLD/MALFORMED record with null dispute id and exits 1:
  - two BOMs, an empty file, `/dev/null`, a directory, a mode-000 file, a UTF-16 file;
  - a 600 MB file (string too long), `/dev/zero` (after about 90 s);
  - extra argv, `--case` given twice, `--case=x`.
  - A valid envelope wrapping a 5M-deep array gives HOLD MALFORMED, exit 0.
  - A 300 MB padded envelope still decides.
- **F2 / L1 closed** (`scripts/desk.js:7-10`). Paused with a nonexistent path gives PAUSED, exit 0, and an fs hook shows no `readFileSync` on the case path. Paused with a FIFO returns in 36 ms, so the file is never opened.
- **F3 / S1 closed** (`lib/checks.js:53-58`). Refund values `""`, `0`, `false`, `true`, `"NaN"`, `[[{}]]` and `{}` give ALREADY_REFUNDED, as do `refunded_amount` values `"NaN"`, `"-1.00"`, `0`, `"0.00\n"` and `"refunded_amount "`. Refund objects whose only keys are `__proto__`/`constructor`/`toString` also hold. `refunded_amount` `"0.00"` and `"00.00"` release, which matches SPEC.
- **F4** (`lib/checks.js:59`). Own record keys `__proto__`, `constructor`, `toString`, `hasOwnProperty`, `Refund`, `refund `, `refund\u200b` and `mandate\u200b` all give UNKNOWN_RECORD.
- **F5** (`lib/checks.js:12`). `records` as null, `[]`, a number, a string or `true` gives MALFORMED. Absent `records` gives NEED_EVIDENCE with the four MISSING_* reasons.
- **F6** (`lib/desk.js:22-31`). Without attribution:
  - OUT_OF_SCOPE: channel `IN_STORE`, `ｉｎ＿ｓｔｏｒｅ` (NFKC), `"pos\n"`, `" POS "`. These are correct because SPEC makes channel a text token.
  - HOLD AGENT_UNKNOWN: `in_store\u200b`, `["pos"]`, `{}`, `null`, `web`, `in-store`.
  - With attribution:
    - `agent_identity: {}` at in_store gives NEED_EVIDENCE (an agent order).
    - An agent order at in_store with full records gives PACK_READY, never OUT_OF_SCOPE.
    - `agent_name: 5` or `mandate: []` at pos gives HOLD AGENT_UNKNOWN.
  - `agent_name "\u200b"` counts as a name, so the case gets the full agent checks (NEED_EVIDENCE in my probe). That is safe: it can only move a case away from OUT_OF_SCOPE, never into it.
- **F7** (`lib/desk.js:9`, `tests/helpers.js:13`). The CONSIDER_REFUND text matches SPEC exactly.
- **Kill switch.** Unset, `""`, `False`, `0`, `" false"`, `"false "`, `"false\n"`, `ｆａｌｓｅ`, `'false'`, `true` and `fals` all give PAUSED.
- **No action capability.** The diff added none, and every output had `actions_taken:[]` and `human_required:true`.
- **Tests.** No test was weakened to pass.
  - The prototype-key test still checks for prototype pollution. It also demands exactly `["UNKNOWN_RECORD"]`, so a settings `__proto__` that took effect would add DEADLINE_CLOSE or HIGH_VALUE and fail it.
  - T167 now asserts absent records explicitly.
  - The three OUT_OF_SCOPE template tests (T137-T139) now add `channel:"in_store"`, so they still reach a real OUT_OF_SCOPE.
  - The new F1-F7 tests assert exact outputs.

**HIGH**
None.

**MEDIUM**
- **M1. Misspelt attribution on an in_store/pos order goes OUT_OF_SCOPE** (`lib/desk.js:22-31`). This is a SPEC gap, not a code defect.
  - Reproduce: no `agent_name`, `records:{"Mandate":{...}}`, `channel:"in_store"` → OUT_OF_SCOPE (`/tmp/adr2/misspelt_mandate_instore.json`). `order.agentName:"ShopBot"` or `dispute.agent_name` at pos does the same.
  - The cause is ordering. F6 runs before Step 4, so F4's UNKNOWN_RECORD hold never fires, and F6's "no attribution signal" only looks at the three exact field names.
  - The code follows SPEC literally, and it needs a channel that claims card-present, so it is not HIGH. It does let an order that carries agent evidence under the wrong key skip the person.
  - Smallest fix: in the F6 gate, allow OUT_OF_SCOPE only when `records` has no undeclared own keys; otherwise HOLD AGENT_UNKNOWN. That is one condition reusing `RECORD_NAMES` and needs one SPEC line. Without the fix, put it in Known limits.

**LOW**
- **L1. A FIFO (or another blocking special file) as `--case` hangs with no stdout** (`scripts/desk.js:14`). Reproduce: `mkfifo f; AGENT_DISPUTE_DESK_PAUSED=false node scripts/desk.js --case f` hangs until timeout. The path comes from the maintainer, not from case data, and nothing is released. Smallest fix: `fs.statSync(p).isFile()` before reading; otherwise use the F1 failure path. Or add to Known limits that the wrapper must apply a timeout.
- **L2. `/dev/zero` takes about 90 s and several GB of memory before it fails closed.** Same fix as L1, or a size cap.
- **L3. r1 L2 (`dispute_id` echoed as given) and L3 (eval forces the desk to run) are unchanged.** Both are already in Known limits.

**SPEC ambiguities** (none can lower the rank below what SPEC requires)
- **A1.** JS `trim` strips NBSP and U+FEFF, so `agent_name:"\u00a0"` at in_store gives OUT_OF_SCOPE. This is in Known limits and asserted by the test at `tests/desk.test.js:301`. Treating it as AGENT_UNKNOWN would be stricter.
- **A2.** The channel token accepts `"pos\n"`, full-width text and upper case as card-present. This follows the text-token rule. Requiring an exact lower-case `in_store`/`pos` would be stricter.
- **A3.** `agent_name "\u200b"` makes it an agent order. This is safe because it moves the case away from OUT_OF_SCOPE, never toward it.

**Bottom line:** the code matches SPEC, including F1-F7, on every probe. Nothing reaches HIGH, so the reviewer's park condition is not triggered. M1 and L1 should go into Known limits, or into SPEC before the n8n wrapper is built.