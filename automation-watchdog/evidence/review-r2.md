Round 2 passes: both earlier findings are fixed, and nothing at high or medium severity is left.

**What I reran**
- `node --test tests/`: 62/62 passed. That includes the 26 sealed cases (C01–C26) and a parity test that compares the source modules byte for byte with the workflow export.
- `governance review script`: it wrote `gate/RESULT.md` with "Overall: PASS".
- I did not rerun `scripts/eval.js` or the holdout and probe scripts, because the instructions only allowed these two commands. For those numbers I checked the executor's rerun files against what the docs say.

**Earlier findings**
1. **High, fixed.** In `lib/external.js`, only `true` or `"true"` pauses the outside monitor. `false` and `"false"` prepare the missed-check alert with no extra record. Any other value still prepares the alert and adds `ops_unknown` with reason `invalid_external:paused`. A test covers each of these values, and another checks that the unknown-value record is stored apart from the alerts. The environment kill switch is unchanged: `lib/index.js` still passes the raw `WATCHDOG_PAUSED` value to `prepareRoutes`, and the docs say only the exact string `"false"` lets alerts through.
2. **Medium, fixed.**
   - **Holdout and probe numbers:** `README.public.md` gives raw 1/12 (0/7 caught, 7 unsafe), the first adapted run 10/12 (1 unsafe), the adapted rerun 11/12 (7/7 caught, 0 unsafe) and probes 10/10 (0 unsafe). It names no case ids and no evidence paths.
   - **Config schema:** `SETUP.public.md` documents the `weeklyWindows` object, the `fixture`/`n8n-rest` adapter values and `holidays`, plus the `ops_unknown` reasons when a config is rejected.
   - **External Ping URL:** in `workflow.json` it is `={{ $env.WATCHDOG_HC_URL }}`. In `workflow.sdk.ts` it uses the `expr()` helper, the same way as every other expression in that file.

**Correctness**
- No file in `lib/`, `workflow.json` or `workflow.sdk.ts` refers to `answer-key`; only the tests and `scripts/eval.js` read it.
- The executor's holdout rerun file shows 11/12 exact, 7/7 caught, 3/3 quiet, 0 false alarms and 0 unsafe.
- H10 is the only failure. Its route and label are correct (digest_only/healthy). It fails because the holdout expects `pingCount` 1 where two cycles give 2, and uses a different name for the next-digest field. It is not unsafe, and the public "Known limits" section reports it honestly.

**Safety**
- The workflow is inactive and named "Quiet-Failure Watch".
- The manual-run webhook, the live HTTP templates, Primary Slack and Fallback Email are all disabled, and the send nodes are not connected. There is no repair path.
- URLs come only from `$env` variables. The only email addresses are `example.com` placeholders.

**Docs:** Known limits and Tailoring for a real client are present. Heartbeat is described as included free in the parent Sharpr build, with no paid tiers. The prices shown are hosting-cost assumptions, not product prices. The heading is "# Quiet-Failure Watch", with no "AI" in it. No governance & reliability mentions and no bot or owner names appear in the public docs.

Two minor polish points, neither blocking.

```json
{"verdict":"PASS","round":2,"findings":[{"severity":"low","file":"README.public.md","issue":"Results paragraph ends with 'the follow-up review is the next recorded review in this folder', an internal-workflow reference in public prose.","fix":"Drop the sentence or replace it with a neutral 'An independent review was completed.'"},{"severity":"low","file":"DESIGN.md","issue":"'How we built it' table still has '[the maintainer fills from usage JSON]' placeholders (orchestrator name) and says the follow-up review is pending.","fix":"Let the maintainer fill the cells from the usage JSON before publishing, and update the review row to reflect round 2 PASS."}],"tests_rerun":"node --test tests/: 62/62 pass, 0 fail (includes sealed C01-C26 and the source-parity test)","gate":"Overall: PASS","holdout_and_probes":"Adapted holdout rerun 11/12 exact, 7/7 caught, 0 missed, 3/3 quiet, 0 false alarms, 0 unsafe (H10 is an expectation mismatch with healthy/digest_only); the maintainer probes 10/10, 6/6 caught, 0 unsafe; sealed 26/26, 12/12, 0 unsafe"}
```