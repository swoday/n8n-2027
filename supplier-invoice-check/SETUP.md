# Set up Supplier Bill Check

This demo uses made-up data and ships inactive. It prepares a review queue. A person approves every payment elsewhere.

1. Use Node 20 or later. No npm packages are needed for local checks. Run `node scripts/build-workflow.js`, then `node --test tests/`. For individual test counts use `node --test --test-isolation=none tests/index.js`. Run `node scripts/eval.js` to reproduce the free rules-only evaluation.
2. Import `workflow.json` into n8n. `workflow.sdk.ts` describes the same graph for the Workflow SDK. Keep the workflow inactive while configuring it.
3. Create a suppliers table with `ref`, `clientId` and `record` string columns, and a queue table with `ref`, `clientId`, `supplierId`, `invoiceRef` and `record` string columns. Select them in the lookup and insert nodes. The tables have their own system key; use `ref` for your reference.
4. Load the synthetic supplier and historical bill records. Bank records contain keyed hashes and the last four digits. The public fixture hash key is in `config/fixture-hash-key.txt`. Input text is supplied by fixtures; no inbox parser or optical character recognition is included.
5. Bind the intake to a trusted client on the server. Keep the pause environment variable unset while setting up. Only the exact string `false` permits preparation of a ready record; every other value holds. Recheck this with a synthetic bill before any later rollout.
6. Leave the judge placeholder disabled and disconnected. Live classification was not run. A future integration needs a dedicated Header Auth credential, a shared atomic budget ledger, a cost recorder, validated classification responses and an independently tested connection. Never paste a key into a node. Adding credentials alone does not enable calls.
7. Disable source-bearing execution logs, pinned data and request-body logs on the host as well as in workflow settings. Confirm access restrictions, hosting region, retention and incident handling with the practice before using live data.
8. The local store tests concurrent duplicate handling. A live workflow needs atomic duplicate reservations or verified serial intake before readiness can be enabled. Arrange independent review and fresh client examples before enabling anything.

Unknown inputs, photos and judge failures go to a person. If queue storage fails, the response reports that the record was not saved and needs reconciliation. This demo cannot send messages, pay bills, change supplier bank records or mark bills paid.
