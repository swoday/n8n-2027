# Set up the payroll showcase

Constrained showcase, parked, no offer. Use synthetic data only. Every example person and company is fictional. No credentials or extra Node packages are needed.

## Offline checks

Use a disposable copy because tests write local evidence. These commands ran on Node.js 24.24.0 on 25 December 2026:

```sh
NODE_OPTIONS=--test-isolation=none node --test tests/*.test.js
node scripts/eval.js --dev --gate-enabled true
node scripts/eval.js --dev --gate-enabled false
```

This published folder on 25 December 2026: 1,793 tests, 1,792 passed, 0 failed, 1 skipped. The skipped test checks the sealed answer key, which is kept private, so do not run the sealed set or scripts/verify-seals.js here. The private copy passed 1,793 of 1,793 on the same date.

Synthetic dev evaluation matched status and reasons in 8 of 8 cases and released 2 of 2 clean controls. Switch-off evaluation returned 0 READY of 8. Its expected labels describe switch-on decisions, so reason agreement with those labels is not expected when disabled.

## Import and run manually

1. Import `workflow.json` into n8n. Keep it inactive. No credentials are needed. Keep all three disconnected stubs disabled.
2. Inspect Synthetic Fixture Loader. Its literal FIXTURE is CLEAN. Run Manual Trigger with synthetic data only.
3. Inspect Output. Expect READY_FOR_PAYROLL_SUBMIT and no reasons. The finance manager still decides and submits separately.
4. In a disposable import, change FIXTURE to RISKY. Expect HOLD_PAYROLL_REVIEW with FREE_TEXT_PRESENT.
5. FORCED_FAILURE exercises an engine exception. Expect HOLD_PAYROLL_REVIEW with ENGINE_ERROR at Output.

Recorded manual synthetic runtime tests on 25 December 2026 gave 21 intended outcomes of 21 runs: 1 clean READY of 1 clean run and 20 holds of 20 hold runs. Those runs were on the private copy: same code, different display name and embedded digest. The shipped file itself has not been re-run in n8n. The recorded instance used a disabled no-op for the audit stub and saved execution data for inspection. The export requests no execution-data saving; inspect imported settings yourself.

## Kill switch

The exported switch is fixed at generation time. Changing the environment or config after import does not change it. In a disposable copy, generate a disabled export with `node scripts/build-workflow.js --gate-enabled false`, then import that inactive copy. This command ran offline on 25 December 2026; the file it writes was not run in n8n. Both Gate and Output must use the same false value. A clean manual fixture should hold with KILL_SWITCH. DEMO_RUN is a fixed reference, not a distinct reference per execution. Recorded fresh switch-off probes on 25 December 2026 returned 0 READY of 40; the docs dev check returned 0 READY of 8.

## Before a real trial

Connect authenticated intake with a trusted decision_at stamp, employee register, timesheets, punch summaries, prior pay, bank-change checks, payroll tax signal and bound sign-offs. Add a durable seen-line register, audit store and controlled finance-manager review queue. Agree overtime cap and the 15 percent variance limit with the payroll adviser. Require distinct preparer, approver, overtime approver, bank checkers and employee. A finance manager submits every pay run.

Every non-blank note or payslip message holds; real workload is unknown. A checked bank change without an IBAN can be READY. A person checks account details. IBAN checks cover format, length and check digits, not ownership. All context is supplied. The unkeyed receipt log is demo only. Add final-output supervision and an assigned finance-manager or on-call operations alert owner. Hangs, n8n aborts and terminal pass-through were not tested in n8n.

Pay and bank data are personal data. The client chooses retention and hosting region. Refer UK GDPR, EU GDPR, EU AI Act, US rules and Singapore PDPA to the client's payroll adviser and counsel. This is never legal, tax or payroll advice. No compliance claim or fraud-prevention claim is made. Standalone demand is unproven; native payroll tools already show pre-run variances.
