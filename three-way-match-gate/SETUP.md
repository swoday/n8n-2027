# Set up the three-way match showcase

Constrained showcase, parked, no offer. Synthetic data only. Every person and company is fictional. No credentials or extra Node packages are needed.

## Offline Node checks

Use a disposable copy. Tests write local evidence, so do not run them against retained evidence. Copy the source, config, scripts, tests, dev fixtures, schema, label contract and workflow exports into that copy. Do not include withheld keys. These commands ran on Node 24.24.0 on 28 December 2026:

```sh
NODE_OPTIONS=--test-isolation=none node --test tests/*.test.js
NODE_OPTIONS='--test-isolation=none --require ./tests/runner-compat.cjs' node --test tests/
```

Without `answer-key/`, each command returned 1,350 passes and 1 failure of 1,351 tests. The only failure was `sealed inputs remain pinned (offline verifier only)`. That test requires the absent seal file. The published folder will not contain the withheld key, so run these public-copy commands instead:

```sh
NODE_OPTIONS=--test-isolation=none node --test --test-skip-pattern='^sealed inputs remain pinned' tests/*.test.js
NODE_OPTIONS='--test-isolation=none --require ./tests/runner-compat.cjs' node --test --test-skip-pattern='^sealed inputs remain pinned' tests/
node scripts/eval.js --dev --gate-enabled true
node scripts/eval.js --dev --gate-enabled false
node scripts/build-workflow.js --check --gate-enabled true
```

Each filtered test command returned 1,350 passes of 1,350 executed tests on 28 December 2026. No test definitions changed. The recorded post-fix full suite with private sealed material passed 1,351 of 1,351 tests on each unfiltered command on the same date. Filtering the missing-key test does not establish seal integrity in the public copy.

The documentation dev check on 28 December 2026 matched status and reasons in 8 of 8 supplied cases, with 0 wrong releases of 8 and 2 clean releases of 2. Switch-off dev returned 0 READY of 8 supplied cases. Its labels describe switch-on results, so exact agreement with those labels is not expected when disabled. The workflow check reported that the inactive workflow and SDK match source. Run dev and tests, not the sealed set.

## Import and run manually

These are instructions for a reader, not new n8n execution evidence. The fixed workflow was checked offline only.

1. Import `workflow.json` into n8n. Keep it inactive. No credentials are needed. Keep Slack Stub, Accounting Stub and Synthetic Data Table disabled and disconnected.
2. Inspect Synthetic Fixture Loader. Its literal `FIXTURE` is `CLEAN`. Run Manual Trigger using synthetic data only.
3. Inspect the final Output item. Expect `READY_FOR_AP_APPROVAL` and reasons `[]`. A person still checks and approves the bill.
4. In a disposable import, change only `FIXTURE` to `RISKY`. Run manually. Expect `HOLD_AP_REVIEW` with `FREE_TEXT_PRESENT`.
5. Change `FIXTURE` to `FORCED_FAILURE`. Run manually. Expect a visible `HOLD_AP_REVIEW` with `ENGINE_ERROR` at Output. Restore `CLEAN` afterwards.

The three manual synthetic runs on record, dated 28 December 2026, are **from before the fix**: clean 1 READY of 1 run, risky 1 HOLD of 1 run, and forced engine failure 1 HOLD of 1 run at Output. The fixed workflow has not been run in n8n. The older SDK lacked execution-data settings. The fixed JSON and SDK both include them, but the SDK comparison uses stubbed functions and a real import of the fixed settings is unproven.

After any future import, inspect execution settings: `executionOrder: v1`, `saveDataSuccessExecution: none`, `saveDataErrorExecution: none`, `saveManualExecutions: false`. Manual-trigger static data may not persist between runs. Offline chain tests do not establish host persistence.

## Kill switch

The switch is generated into Synthetic Fixture Loader. Only literal true permits READY. Other values hold while the remaining checks continue. It is not a live environment switch after import.

In a disposable source copy, run `node scripts/build-workflow.js --gate-enabled false`, then import the regenerated copy and keep it inactive. Confirm the loader uses false. A clean manual fixture should hold with `KILL_SWITCH`. This regeneration and manual run are guidance, not commands rerun during documentation. Do not overwrite the retained exports.

Recorded post-fix switch-off regression on 28 December 2026 returned 0 READY of 40 sealed cases and 0 READY of 40 blind cases. The documentation switch-off dev check returned 0 READY of 8 supplied cases on that date.

## Before a real trial

Connect authenticated intake, the approved PO source, linked receipt exports, complete prior bills, the seen-invoice register and authenticated role records. Agree price tolerance with the client's accountant. Map actual headers and test mandatory text first. Add durable audit storage, an external chain anchor, an AP approver's review queue, final-output supervision and owned failure alerts. Choose retention, access and hosting region with the client. These connections are proposed and untested here.

A repeated receipt reference holds with FIELD_INVALID and an incomplete received sum. Legitimate split rows with the same reference therefore need manual review. A prior bill on the same PO line with a different item code holds with ITEM_MISMATCH. An unreadable receipt reference also suppresses the received-quantity comparison. Frozen reason descriptions omit those added triggers; DESIGN records them.

Line descriptions are not read, so a description mismatch is not caught. Words inside invoice numbers, supplier names, references, role IDs and item codes are unread. The card does not list the last two fields. Any non-blank notes, memo or Other holds. Supplied snapshots do not establish completeness, freshness, authenticity or identity. No fraud detection is provided.

If Output fails after an audit row is written, the last retained row can say READY while the final result holds. The final item governs. Treat a final item without top-level status, or no output at all, as requiring manual review. A failed audit write and last-resort hold cannot promise a retained row. Node throw, pass-through and forged-result paths remain offline checks rather than real n8n evidence.

A person approves every READY. READY is not approval to pay. Real invoices can contain supplier and staff data. Flag UK GDPR, EU GDPR, processor terms, transfers and relevant regional rules for the client's counsel. Accounting controls, audit, VAT and HMRC questions belong with the client's accountant and counsel. This is never legal or accounting advice, and is not accounting, audit, VAT or HMRC advice.
