# Set up the stock-count showcase

The fixed n8n workflow is reference-only and untested. The three recorded manual synthetic n8n runs are from before the fix.


Constrained showcase, parked, no offer. Synthetic data only. Every person and company in the examples is fictional. No credentials or extra Node packages are needed.

Movement export headers were not checked against a live shop export. Map and check them before a real trial. Any non-blank note, memo or Other holds. Title and binName wording is unread, absent from the card, and may still reach READY.

## Offline Node checks

Use a disposable copy. Tests write local evidence, so preserve the retained evidence by running elsewhere. Copy `lib/`, `config/`, `scripts/`, `tests/`, `fixtures/`, `SCHEMA.json`, `LABEL-CONTRACT.md`, `workflow.json` and `workflow.sdk.ts`. Create an empty `evidence/` directory in that copy. Do not include `answer-key/`.

The following commands ran on Node 24 on 29 December 2026:

```sh
NODE_OPTIONS=--test-isolation=none node --test tests/*.test.js
NODE_OPTIONS='--test-isolation=none --require ./tests/runner-compat.cjs' node --test tests/
node scripts/eval.js --dev --gate-enabled true
node scripts/eval.js --dev --gate-enabled false
node scripts/build-workflow.js --gate-enabled true --check
```

Without `answer-key/`, each test command returned 2,517 passes and 1 skip of 2,518 tests, with 0 failures. Only `seals remain immutable; only permitted offline verifier reads them` is skipped automatically when that private folder is absent. The published folder does not contain the key. If a private copy includes `answer-key/`, that test still runs. Skipping it does not establish seal integrity in the public copy. The retained full runner post-fix suite passed 2,518 of 2,518 tests on each command on 29 December 2026, with private seal material available to its offline checker.

The documentation dev check on 29 December 2026 matched status and reasons in 7 of 7 supplied cases, with 0 wrong releases of 7 and 2 clean releases of 2. Switch-off dev returned 0 READY of 7 supplied cases. Its labels describe switch-on results, so agreement with those labels is not expected when disabled. The workflow check found that both inactive exports match source. Run the dev set and tests, not the withheld sealed set.

## Import and run manually

These are reader instructions, not new execution evidence. The fixed workflow was checked offline only. It has not been run in n8n.

1. Import `workflow.json` into n8n. Keep it inactive. No credentials are needed. Keep Slack Stub and Inventory Stub disabled and disconnected.
2. Inspect Workflow Settings after import. Require execution order `v1`, save successful production executions off, save failed production executions off, and save manual executions off. Source values are `executionOrder: v1`, `saveDataSuccessExecution: none`, `saveDataErrorExecution: none`, `saveManualExecutions: false`. Set them manually if the import drops them.
3. Inspect Synthetic Envelope. Its literal `CASE` is `CLEAN`. Run Manual Trigger with synthetic data only. Inspect the final item at Final Output. Expect READY_FOR_STOCK_SIGNOFF with reasons `[]`.
4. In a disposable import, change only `CASE` to `RISKY`. Run manually. Expect HOLD_STOCK_REVIEW with FREE_TEXT. Held wording should be absent from the final card.
5. Change `CASE` to `FORCED_FAILURE`. Run manually. Expect HOLD_STOCK_REVIEW with ENGINE_ERROR. Restore `CLEAN` afterwards. Missing output or a final item without a usable top-level status requires a person to investigate.

READY is not approval to adjust stock. The card notice remains "Proposal only. A person decides and applies every stock change."

The three manual synthetic n8n runs on record, dated 29 December 2026, are **from before the fix**: clean 1 READY of 1 run; risky 1 HOLD with FREE_TEXT of 1 run; forced failure 1 HOLD with ENGINE_ERROR of 1 run at Output. The fixed workflow added Final Output and SDK settings. It was checked offline only.

| Export | SHA-256 |
|---|---|
| Pre-fix workflow used for the recorded n8n runs | `20006988c4980afa341d7ca386f46a8c898d9505d776f024d3c6e1f14881b0dd` |
| Graded private export of the fixed workflow (not included here), checked offline only | `b035e2901dfc1cfd4da4421498caa4227be77c0e32eda66b40090f3285b54b2a` |
| Public file `workflow.json` shipped in this folder, checked offline only | `19c59a330dec34ca19f273b29b4deb2eb4a3b1233e8a4713f80f1a01a0c9fc55` |

Importing the inactive copy did not carry the no-persistence settings over. The source workflow still has them. The fixed SDK now carries them too, but offline parity does not establish instance retention settings. Recheck after every import. n8n receipts are standalone, not a linked history.

## Kill switch

The switch is generated into Synthetic Envelope. Only literal true permits READY. Other values add GATE_DISABLED while other computable checks continue. It is not a live environment switch after import.

For a disposable source copy, run `node scripts/build-workflow.js --gate-enabled false`, then import that regenerated export and keep it inactive. Confirm Synthetic Envelope has `GATE_ENABLED=false`. A clean manual fixture should hold with GATE_DISABLED. This regeneration and n8n run are guidance, not actions taken during documentation. Do not overwrite the retained exports.

Recorded runner post-fix switch-off regression on 29 December 2026 returned 0 READY of 40 sealed cases and 0 READY of 40 blind cases. The documentation switch-off dev check returned 0 READY of 7 supplied cases on the same date.

## Before a real trial

Connect authenticated count-sheet intake, a complete timestamped movement export, the authorised item catalogue, location list and staff role register. Establish real source headers and interval completeness. Bind stock approval to actual authority. Add an upstream byte limit, durable audit storage, controlled access, final-output supervision and an owned failure queue. Connect the stock approver's channel while retaining human approval and application of every change. These connections are proposed and untested here.

The 1 MB check does not bound canonicalisation or hashing work. The final guard itself is trusted; if it fails, the offline test evidence does not prove a further hold. Wrong-type containers retain UNKNOWN_KEY for their contents. Receipt hashes are unkeyed and anyone with write access can recompute them. Only the local runner links records. Supplied records do not establish real counts, authenticity, completeness or staff identity.

A person approves every READY and applies every stock change. READY is not approval to adjust stock. Choose retention and hosting region with the client. Real staff names require UK GDPR review. Flag accounting, valuation, audit, VAT and HMRC questions for the client's accountant and counsel. This is never legal or accounting advice, and not an audit, valuation, VAT or HMRC opinion. No AI model is used at run time. No judge.
