# Set up the supplier bank-change showcase

Constrained showcase, parked, no offer. Use synthetic data only. Every person and company in the fixtures is fictional. No credentials or packages are needed. No AI model is used.

Use Node.js 24 or later for the commands below. These steps were run with Node.js 24.24.0 on 23 December 2026 in a temporary copy without the sealed answer key. This published folder does not contain that key.

## Offline checks

Run from the build folder. The test suite writes local evidence files, so use a disposable copy if those files must stay unchanged.

```sh
node --test --test-isolation=none tests/*.test.js
node scripts/run-holdout.js --cases fixtures/dev/cases.json --out /tmp/vendor-bank-dev-on.json --gate-enabled true
node scripts/run-holdout.js --cases fixtures/dev/cases.json --out /tmp/vendor-bank-dev-off.json --gate-enabled false
```

This published folder on 23 December 2026: 219 tests, 218 passed, 0 failed, 1 skipped. The skipped test checks the sealed answer key, which is kept private. The development run produced 8 of 8 expected statuses and exact reason lists, including 3 clean releases of 3 clean controls. The switch-off run produced 0 READY of 8 cases. These are visible development checks, not blind results.

Use the development cases and tests above. Do not run sealed-set commands in the published folder. The recorded complete suite was 219 passed of 219 on 23 December 2026; one test only documents a terminal limitation. The excluded seal check requires unpublished material.

## Import and run manually

1. Import `workflow.json` into a compatible n8n instance. The recorded runtime used n8n 2.48.8. Keep the workflow inactive.
2. No credentials are needed. Keep Slack, Accounting Update and Data Tables Audit disabled and disconnected.
3. Inspect Synthetic Fixture Loader. It returns the synthetic `CLEAN` fixture. Click the manual execution control to run it once.
4. Inspect Output. Expect `READY_FOR_CONTROLLER_UPDATE` with an empty reasons list. A controller still makes any change outside this workflow.
5. On a disposable synthetic copy, select `RISKY` in the loader's fixture value and run manually again. Expect `HOLD_HUMAN_REVIEW` with `FREE_TEXT_PRESENT`. `FORCED_FAILURE` exercises a caught engine failure.

The workflow image is rendered from the export, not a screen capture. Historical runtime evidence records 11 expected outcomes of 11 manual synthetic runs on 23 December 2026. Those runs were on the private copy: same code, different display name and embedded digest. The shipped file itself has not been re-run in n8n. The tested instance used a disabled no-op for the data-table stub and enabled result saving for inspection; the export disables execution-data saving.

Hangs and runner aborts were not tested. Nothing downstream checks the last node if n8n bypasses it. A successful execution flag alone is insufficient. The stage check does not cover a crafted item combined with gate pass-through. The static-data receipt store is demo only.

## Kill switch

The CLI requires `--gate-enabled true` or `--gate-enabled false`; it sets the switch explicitly for each run. Use false to hold every development case. When calling the engine directly, pass `{gateEnabled:false}`. Missing or non-boolean enable values also hold.

For a disposable n8n demo copy, change the literal gate option from `gateEnabled:true` to `gateEnabled:false` in Single Entry Gate. Confirm that the clean fixture holds with KILL_SWITCH. This local edit was not rerun in n8n during the documentation phase. The workflow audit row still records the switch as true, a declared open finding, so inspect the result reasons.

## Before a real trial

The showcase is not built for live supplier records. A real trial first needs authenticated intake with a trusted decision_at stamp, read-only supplier master and exposure adapters, an independent callback log, an approval source and an account-check source. All evidence needs provenance, linkage, freshness and completeness rules.

Replace workflow static data with durable audit storage and concurrency control. Add external final-output supervision and alerts owned by the client's on-call Finance Controller. Choose the hosting region, retention, execution-data settings and access permissions. Connect an access-controlled reviewer channel only after review. Preserve three-way separation between requester, approver and callback logger.

Any non-blank note holds. The real text-free share is unknown. A PASS or FULL_MATCH input does not prove a request is genuine; a hacked mailbox can pass the domain checks. Two UK IBANs differing only by bank code compare as the same account. A controller makes every change.

Ask counsel about UK GDPR, EU GDPR, the EU AI Act if purpose or AI use changes, US privacy and Nacha scope, Singapore PDPA, payment liability and UK reimbursement scope. These are referral questions, not legal advice. No compliance or fraud-prevention claim is made.
