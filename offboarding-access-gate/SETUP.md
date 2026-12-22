# Setup: Offboarding Access Gate

Synthetic demo. Do not use real staff records. The results file written by `--out` holds each review card, and the card includes the whole ticket: employee IDs, items and notes. It cannot remove access, send messages or close tickets.

**Node.js only.** An n8n version was built, failed its one manual test and is withheld. The safety node hung in n8n's Code runner and the unchecked ticket was passed on without a hold.

1. Use Node.js 22 or later. There are no packages to install.
2. Run the tests from this folder: `node --test --test-isolation=none tests/*.test.js`.
3. See the made-up cases in `fixtures/dev/cases.json`; expected results are in `fixtures/dev/labels.json`.
4. Run those cases without the judge: `node scripts/run-holdout.js --judge-off --cases fixtures/dev/cases.json --out /tmp/oag-dev.json`.
5. A simulated judge run uses `--simulated` in place of `--judge-off`. Simulated results are not live evidence.
6. A live run uses `--live` and needs two environment variables: `TYPESAFE_API_KEY` (your own key) and `TYPESAFE_API_URL` (set it to the `endpoint` value in `config/jev.json`). If either is missing, tickets with notes are held with JUDGE_FAILURE. Never put a key in this folder.
7. Live runs cost money. Spend is recorded in `evidence/spend-ledger.json`. Keep that file: if it is missing or empty, the count restarts at 0.
8. Kill switch: `GATE_ENABLED=false` holds every ticket. `JUDGE_ENABLED=false` stops judge calls. The scripts above set both for each mode, so use these switches when calling `lib/engine.js` from your own code.
9. `scripts/eval.js` and `scripts/verify-seals.js` are private-source only: they need the withheld answer key, so they do not run in this copy. Seven tests are skipped here for the same kind of reason; each skip states why.
