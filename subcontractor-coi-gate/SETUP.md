# Setup: Subcontractor Insurance Gate

Constrained demo with synthetic data only. Nothing is sent and no payment system is connected.

1. Install Node 24. There are no package dependencies.
2. Run the tests: `node --test tests/`. Expected in this public copy: 454 passed and 1 skipped (the local sealed-key integrity check is skipped because the sealed keys are withheld).
3. Sealed files: the sealed key is withheld from this public copy, so `node scripts/verify-seals.js` cannot run here (it fails because `answer-key/` is absent). It runs only on the private source copy. In this copy, the tests in step 2 are the check.
4. Run the offline evaluation with the classifier off: `node scripts/eval.js`. It exits non-zero because the clean-control bar is not met.
5. Import `workflow.json` into n8n. The workflow is named "Subcontractor Insurance Gate" and ships inactive. The judge, Slack and email nodes are disabled and unbound. This n8n copy and its disabled stubs are reference-only and untested: the workflow was not executed on an n8n instance.
6. Credentials: none are needed for the demo. If you later wire the disabled judge node, create a Header Auth credential named `Jev (TypeSafe) Header Auth`. Never put key values in the workflow.
7. Kill switch: `COI_GATE_PAUSED`, `COI_JUDGE_PAUSED` and `COI_CARDS_PAUSED` default to paused. Set all three to `false` only for a supervised run.
8. Live classifier runs are for evaluation only: `node scripts/run-holdout.js --cases <input-only pack> --out <new evidence file> --live --tranche post-fix`, with the key in the environment and a budget cap in `config/jev.json`.
