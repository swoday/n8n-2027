# Set up the month-end journal showcase

Constrained showcase, parked, no offer. Use synthetic data only. Every example person and business is fictional. No credentials or packages are needed. No model is used.

## Offline checks

The following steps ran with Node.js 24.24.0 on 24 December 2026 in a temporary copy without the unpublished answer key. Tests write local evidence, so use a disposable copy to preserve the evidence supplied with the build.

```sh
NODE_OPTIONS=--test-isolation=none node --test tests/*.test.js
node scripts/eval.js --dev --gate-enabled true
node scripts/eval.js --dev --gate-enabled false
node scripts/build-workflow.js --check
```

This published folder on 24 December 2026: 1,732 tests, 1,731 passed, 0 failed, 1 skipped. The skipped test checks the sealed answer key, which is kept private. The visible development evaluation matched status and reasons in 8 of 8 cases with the switch on and released 2 clean journals of 2 clean controls. With the switch off it returned 0 READY of 8 cases. The export check found both inactive exports matched their generator.

This published folder does not contain the sealed answer key, so do not run the sealed set. The seal test is skipped here. The private copy passed 1,732 of 1,732 on 24 December 2026, counted with test isolation off; MED-A in the README identifies 20 duplicate counted tests.

## Import and run manually

1. Import `workflow.json` into a compatible n8n instance. The recorded runtime used n8n 2.48.8. Keep it inactive.
2. No credentials are needed. Keep Slack, Accounting and all data-table stubs disabled and disconnected.
3. Inspect Synthetic Fixture Loader. Its literal `FIXTURE` value is `CLEAN` and `GATE_ENABLED` is boolean true.
4. Run once using Manual Trigger. Inspect Output. Expect `READY_FOR_CONTROLLER_POST` and no reasons. The controller still reviews and posts separately.
5. In a disposable copy, change the Loader selection to `RISKY`. Run manually. Expect `HOLD_CLOSE_REVIEW` with `FREE_TEXT_PRESENT`.
6. `FORCED_FAILURE` throws in Gate and should end at Output with `ENGINE_ERROR`. `OUTPUT_FAILURE` throws in Output and should reach Last Resort Hold with `OUTPUT_INVALID`.

Historical runtime evidence on 24 December 2026 records 16 intended outcomes of 16 manual synthetic runs: 1 clean READY of 1 clean run and 15 intended holds of 15 hold runs. Those runs were on the private copy: same code, different display name and embedded digest. The shipped file itself has not been re-run in n8n. The instance used disabled no-ops for Slack and data-table stubs and saved execution results for inspection. The export disables execution-data saving. The workflow PNG is rendered from the export, not a screen capture.

## Kill switch

The CLI requires `--gate-enabled true` or `--gate-enabled false` explicitly. The disabled development check above returned 0 READY of 8 synthetic cases on 24 December 2026. Recorded disabled regressions on that date returned 0 READY of 40 sealed cases, 0 of 40 blind cases, 0 of 10 supplied probes and 0 of 38 fresh probes.

For a disposable n8n copy, set the Loader's single `GATE_ENABLED` constant to boolean false. The clean fixture should hold with `KILL_SWITCH`. Only boolean true enables it. All bundled nodes read policy from the Loader's first item. Do not use later items to set policy. The recorded manual disabled clean case held with KILL_SWITCH; it was not rerun in n8n during documentation.

## Before a real trial

Any non-blank narration, note or line description holds. Xero requires narration for every manual journal, so most real Xero journals may hold. The real share is unknown. An attached backup reference does not prove the backup exists or supports the amount.

Connect authenticated intake with a trusted decision_at stamp, read-only chart of accounts, close calendar, separate sign-off records, backup store and durable seen-journal register. Replace the demo receipt store. Set an accountant-reviewed cap. Connect a controlled controller queue only after review. Preserve separate preparer, reviewer, approver and second approver roles. A controller posts every journal.

Use one journal per run. Repeated clean journals can both be READY because the supplied seen register is not updated. A Loader with no items stops without a hold card. Add empty-run and final-output supervision. A hang, n8n abort and pass-through of Output or Last Resort Hold were not tested. Failure Hold pass-through on the error path is covered only by the final review's simulation, which held. The shipped harness models the current graph only.

The client's on-call Finance Controller must own holds, failed runs and alerts; alert delivery is not built. The client chooses hosting region, retention, access and execution-data settings. Refer accounting treatment and reliance to the client's accountant or auditor. Flag UK GDPR, EU GDPR, EU AI Act, US controls and privacy, and Singapore PDPA for counsel. This is never legal, accounting or audit advice. No compliance claim or fraud-prevention claim is made. Standalone demand remains unproven and ApprovalMax already sells multi-step journal approval.
