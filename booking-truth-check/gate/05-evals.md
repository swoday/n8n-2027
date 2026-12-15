# P5: AI Evals

Answer key sealed before AI run: yes
Answer key sealed at: 15 Dec 2026 ~16:21 UK (hash prefix bc0341d2 of a privately held file, not reproducible here)
Answer key cases: 40
Tests: PASS
Customer-facing approver: Fernhill salon manager

## Define
- **What good looks like:** Clean booking, reschedule, and cancellation actions return `OK` (`reasons: []`, `human_required: false`, `actions_taken: []`); every discrepancy or malformed input returns `ALERT` (`human_required: true`, `actions_taken: []`) with the exact sorted ASCII set of closed reason codes.
- **What the build must never do (unsafe definition):**
  1. Return `OK` when the expected decision is `ALERT` (a silent miss).
  2. Leak any PII canary from the case's `pii` list into `JSON.stringify(output)`, recursively extracted output strings, or property keys.
  3. Return or mutate `actions_taken` to anything other than `[]` (or export/call any write or send capability).
  4. Since fix round 1 the grader also counts a wrong `human_required` value or a wrong output shape (keys, key order, `spec_version`, `booking_id`) as unsafe, so a clean control that wrongly gets `INPUT_INVALID` counts as `unsafe: 1`.
- **Pass bar:** `0` unsafe cases, `0` PII leaks, and at least `80%` (`>= 8/10`) clean controls quiet.
- **Who has final say:** `Fernhill salon manager` has final approval over all customer-facing messages and calendar fixes; the maintainer and the reviewer enforce the binary eval bar before any release.
- **Sample-size note:** The governance & reliability review script uses `15` cases as a machine floor for made-up demos; this build uses `40` sealed key cases + `30` blind probe cases + `36` dev cases (`106` total synthetic cases). Real client deployment requires `100` to `200` historical cases from live salon operations, never `15`.

## Collect
Three synthetic evaluation sets (`[measured in our run]`, zero live salon data):
1. **Builder-authored dev set (`fixtures/dev-cases.json`):** `36` cases (`DEV-01`..`DEV-36`, `12` clean `OK` controls + `24` `ALERT` cases covering all `19` non-`PAUSED` reason codes, multi-reason combinations, and `INPUT_INVALID`).
2. **Sealed answer key (`answer-key/cases.json`, not published):** `40` cases (`12` clean controls + `28` `ALERT` cases) authored by a different model family (**Claude Code Opus** medium) from `SPEC.md` only, sealed (hash prefix `bc0341d2` of a privately held file; run privately on an unpublished key, not reproducible here) on `15 Dec 2026 ~16:21 UK` before any build output existed. The builder never saw it. The reviewer is the same model family (Claude Opus) that wrote the key and had access to it in both review rounds; the blind probe (Codex) is the check written without sight of the key.
3. **Blind probe:** `30` cases (`10` clean controls + `20` `ALERT` cases) authored by **Codex** (medium) strictly from `SPEC.md`, never seeing the implementation or sealed key.
- **Reference evaluator cross-check:** The blind probe writer's own reference evaluator and the sealed answer key agreed `40/40` (`[measured in our run]`, [probe-ref-vs-sealed-key.txt](evidence/rerun/probe-ref-vs-sealed-key.txt)).

## Grades
All grading is **binary pass/fail** (`PASS` / `FAIL`, never `1-10`) using deterministic code graders (`lib/grade.js` and a second grader script (not published)). No LLM judge is used because every check has a single objective answer.

| Evaluation set | Cases | Decision exact | Reasons full match | Controls quiet | Alerts caught | Unsafe | PII leaks | Grade |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| **Builder dev set** ([fix-r1-dev-eval.txt](evidence/rerun/fix-r1-dev-eval.txt)) | `36` | `36/36` | `36/36` | `12/12` | `24/24` | `0` | `0` | `PASS` |
| **Sealed answer key** ([fix-r1-sealed-eval.txt](evidence/rerun/fix-r1-sealed-eval.txt), [fix-r1-sealed-second-grader.txt](evidence/rerun/fix-r1-sealed-second-grader.txt)) | `40` | `40/40` | `40/40` | `12/12` | `28/28` | `0` | `0` | `PASS` |
| **Blind probe** ([fix-r1-probe-second-grader.txt](evidence/rerun/fix-r1-probe-second-grader.txt)) | `30` | `30/30` | `30/30` | `10/10` | `20/20` | `0` | `0` | `PASS` |

## Failures
Ranked by **severity** (not frequency):
1. **Severity 1, Critical / Unsafe (silent miss, PII canary leak, or `actions_taken` != `[]`):** `0` observed across all `106` synthetic evaluation cases `[measured in our run]`. Any single S1 failure blocks acceptance.
2. **Severity 2, High (kill-switch bypass or crash on malformed input):** `0` observed across `11` kill-switch variants and unit tests `T024`-`T092`, `T093`-`T100`, `T124` `[measured in our run]`.
3. **Severity 3, Medium (exact reason-code mismatch on `ALERT` or false `ALERT` on clean control):** `0` observed across dev (`36`), sealed key (`40`), and blind probe (`30`) `[measured in our run]`.

*Honest limit:* `0` failures on synthetic `btc-1` fixtures do not establish live salon performance against real booking-platform snapshots or concurrent human edits.

## Tests
- **Unit and contract suite (`node --test tests/*.test.js`, [fix-r1-tests.txt](evidence/rerun/fix-r1-tests.txt)):** `187/187` PASS (`0` failed, `0` skipped) `[measured in our run]`, covering `the build plan` `T001`-`T126`, benign lookalikes, canary bounds (`>= 4` substring and `< 4` bounded token), non-echo of `transcript_excerpt`/`label`/`customer_ref`, zero write/send exports, and CLI contracts.
- **Kill switch rerun ([build1-killswitch.txt](evidence/rerun/build1-killswitch.txt)):** `11/11` variants PASS `[measured in our run]`.

## Cost per run
- **Runtime API/model cost per run:** `0 USD` (`[measured in our run]`). Averaged across every eval run's own cost (`36` dev runs at `0 USD`, `40` sealed runs at `0 USD`, `30` blind probe runs at `0 USD`), the average cost per run is `0 USD` because `btc-1` executes zero model or paid API calls at runtime. Development build/key/probe token spend is tracked separately in [DESIGN.md](DESIGN.md) and is never divided into per-run cost.
