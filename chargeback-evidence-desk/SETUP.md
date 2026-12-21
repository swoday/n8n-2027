# Setup: Chargeback Evidence Desk

Synthetic demo. Keep the workflow inactive. Do not connect a processor, send messages or submit disputes.

1. In n8n, import `workflow.json`. The workflow is named "Chargeback Evidence Desk" and ships inactive.
2. Leave all credentials unbound. The disabled Slack, send, submit, data table and judge nodes are stubs. The inactive n8n copy and the disabled stubs are reference-only and untested.
3. Load the demo pair `demo/input.json` and `demo/register.json`. The original development fixtures do not match the sealed register.
4. Run the tests from this folder: `node --test tests/`. Expected: 870 passed, 0 failed, 1 skipped (sealed key withheld).
5. Check the seals: `node scripts/verify-seals.js`. This runs only on the private source copy, where `answer-key/` is present. In this public copy the sealed key is withheld, so the command exits 1.
6. Kill switch: set `CHARGEBACK_JUDGE_ENABLED=false` (or `CHARGEBACK_INTAKE_ENABLED=false`, or `CHARGEBACK_PACKET_PERSISTENCE_ENABLED=false`, or `CHARGEBACK_SEND_ENABLED=true`). Every case is then held with KILL_SWITCH.
7. The workflow's server judge is off by default. Turning it on needs `CHARGEBACK_SERVER_JUDGE_ENABLED=true`, the safety switches and a server-side key. Do not put a key in the workflow.
