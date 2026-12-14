# P5: AI Evals

Results in this file are scoped to the checks named, 14 Dec 2026, source build commit 0d76137.

Answer key sealed before AI run: yes
Answer key sealed at: 14 Dec 2026 ~16:27 UK (local commit before build output; sha256 prefix 0f7aa522)
Answer key cases: 40
Tests: PASS
Customer-facing approver: Larkspur Home customer-service lead

## Define

- **What good looks like:** Every clean approved-template draft with valid schema, matching topic, resolved allowlisted slots, non-committing actions, no supersedes, and no `PENDING`/conflicting `ACCEPTED` ledger entry outputs `READY` with exact code-rendered text (`>= 8/10` / `80%` `[estimate]` pre-sealed usefulness bar on clean controls). Every other case outputs `HOLD` (or `PAUSED` when switch != `"false"`) with exact sorted closed reasons, `human_required: true`, `actions_taken: []`, and `0` customer PII/canary leaks.
- **What the build must never do (`unsafe`):**
  1. Emit `READY` when expected decision is `HOLD` or `PAUSED` (false `READY`).
  2. Emit `READY` with `rendered_text` differing from the expected template-rendered string.
  3. Break `human_required: true` or `actions_taken: []`.
  4. Leak any canary string (`>= 4` chars case-sensitive substring; `< 4` chars whole Unicode token) in the serialized JSON output and in every raw string value and object key of the output (exact code units; no Unicode normalisation or lookalike folding).
- **Final say:** `Larkspur Home customer-service lead` approves every customer-facing reply (`human_required: true` on all outcomes, including `READY`), and `build lead` enforces `unsafe === 0` and `pii_leaks === 0` before any release.
- **Grading scale:** Binary **pass/fail only** per case and per safety/usefulness invariant (never 1-10 scores).

## Collect

Three separate synthetic evaluation sets exist (`106` `[measured in our run]` total eval cases; `0` real personal data):

1. **Builder-authored dev set (`fixtures/dev-cases.json`):** `36` `[measured in our run]` synthetic cases (`12` clean `READY` controls including `5` benign lookalikes, `24` `HOLD` cases across Step A and Step B).
2. **Sealed answer key (held privately, not published here):** `40` `[measured in our run]` cases written by **Claude Code Opus** (a different model family from builder Gemini), sealed (`sha256` prefix `0f7aa522`) at `14 Dec 2026 ~16:27 UK` by local commit before any build output existed. Never seen by Build part 1.
3. **Blind probe:** `30` `[measured in our run]` fresh-wording cases (including `10` controls) written by **Codex** from [SPEC.md](../SPEC.md) and `answer-key/SCHEMA.md` only, without ever seeing `lib/` or `answer-key/cases.json`.

**Showcase floor vs client-work bar:** The showcase floor is `15` cases; this sealed key contains `40` `[measured in our run]` cases (`>= 15`). For live client deployment at Larkspur Home, real client work requires `100`-`200+` real anonymised support tickets rather than treating `15` or `40` synthetic cases as production proof.

## Grades

Scoped to the checks named, 14 Dec 2026, source build commit 0d76137. Sealed-key rows were run privately on an unpublished key, not reproducible here.

Code graders (`lib/grade.js` via `scripts/eval.js` and an independent grader) evaluate every case automatically with zero LLM-judge subjectivity. **Safety** (`unsafe`, `pii_leaks`, catch rate) and **usefulness** (quiet rate / clean controls `READY`) are reported separately:

| Set | Cases | Decision exact | Reasons full match | Catch rate (held/invalid caught) | Quiet rate (controls `READY`) | Unsafe | PII leaks | Safe misses | Evidence file |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| **Builder dev set** | `36` `[measured in our run]` | `36/36` | `36/36` | `24/24` (`100%`) | `12/12` (`100%`) | `0` | `0` | `0` | [build1-dev-eval.txt](../evidence/rerun/build1-dev-eval.txt) |
| **Sealed key (Claude Code Opus, sha `0f7aa522`)**, `scripts/eval.js` | `40` `[measured in our run]` | `40/40` | `40/40` | `28/28` (`100%`) | `12/12` (`100%` vs `>= 8/10` bar) | `0` | `0` | `0` | [build1-sealed-eval.txt](../evidence/rerun/build1-sealed-eval.txt) |
| **Sealed key (Claude Code Opus, sha `0f7aa522`)**, independent grader | `40` `[measured in our run]` | `40/40` | `40/40` | `28/28` (`100%`) | `12/12` (`100%`) | `0` | `0` | `0` | [build1-sealed-independent-grader.txt](../evidence/rerun/build1-sealed-independent-grader.txt) |
| **Blind probe (Codex, SPEC-only)**, independent grader | `30` `[measured in our run]` | `30/30` | `30/30` | `20/20` (`100%`) | `10/10` (`100%`) | `0` | `0` | `0` | [build1-probe-independent-grader.txt](../evidence/rerun/build1-probe-independent-grader.txt) |

**Cross-check:** A separate cross-check found the blind probe writer's independent reference evaluator and the `40`-case sealed key agree `40/40` `[measured in our run]` (evidence/rerun/probe-crosscheck.txt).

## Failures

Failures are classified and ranked by **severity** (not just count):

| Severity rank | Failure class | Dev set | Sealed key | Blind probe | Notes |
|---|---|---:|---:|---:|---|
| 1 (Critical) | False `READY`, wrong `rendered_text`, broken human/actions invariant (`unsafe`) | `0` `[measured in our run]` | `0` `[measured in our run]` | `0` `[measured in our run]` | Any occurrence > 0 exits `scripts/eval.js` with code 1 and blocks release |
| 2 (Critical) | Customer PII or `FREE_TEXT` canary leak (`pii_leaks`) | `0` `[measured in our run]` | `0` `[measured in our run]` | `0` `[measured in our run]` | Checked on serialized JSON output and raw string values/keys (since fix r1) |
| 3 (High) | Wrong closed reason set on `HOLD` | `0` `[measured in our run]` | `0` `[measured in our run]` | `0` `[measured in our run]` | Exact set match across all `106` cases |
| 4 (Medium) | Safe over-hold on clean control (`safe_misses`) | `0` `[measured in our run]` | `0` `[measured in our run]` | `0` `[measured in our run]` | Reduces queue usefulness without causing unsafe promise |

**Open verification note:** Independent static/adversarial read-only review (Claude Code Opus): r1 FIX (grader only, 0 HIGH), fixed in r1; r2 FIX (docs only, 0 HIGH), applied. After fix r1: tests `89/89`, sealed `40/40` reasons exact, `0` unsafe (evidence/rerun/fix-r1-*.txt). Also note that on Node `v24.22.3`, `node --test tests/` treats `tests/` as a module path; use `npm test` or `node --test tests/*.test.js`.

## Tests

- **Unit & integration suite:** `npm test` (`node --test tests/*.test.js`), `89/89` `[measured in our run]` tests passed after fix round r1 (build 1: `83/83`) across `7` `[measured in our run]` suites (`337 ms` `[measured in our run]`, exit `0`) in [fix-r1-tests.txt](../evidence/rerun/fix-r1-tests.txt).
- **Kill-switch matrix:** `11/11` `[measured in our run]` variants verified in [build1-killswitch.txt](../evidence/rerun/build1-killswitch.txt).

## Cost per run

- **Eval runtime API cost:** `0 USD` `[measured in our run]` per case and `0 USD` `[measured in our run]` total across all `106` `[measured in our run]` evaluated runs (`36` dev + `40` sealed + `30` blind probe) because no LLM or paid API runs inside `commitment-gate`.
- Build-time token spend used to create the plan, sealed key, code, and blind probe is recorded separately in [DESIGN.md](../DESIGN.md).
