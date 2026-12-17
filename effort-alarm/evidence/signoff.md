# Publish sign-off: effort-alarm (The Effort Alarm), 17 December 2026

- Status: parked constrained showcase demo. Synthetic data only. The n8n workflow is inactive and was not executed; it is reference-only and untested. Nothing is sent.
- Source commit: `5a7507a` (private working repo, local only; code commit `badffbc` holds the unknown-author exemption fix).
- Tests rerun on this exact public tree: 334 tests, 334 pass, 0 fail, 0 skipped (`node --test tests/`); workflow tests 8/8; `node scripts/build-workflow.js --check`: Workflow source parity PASS.
- Sealed synthetic evaluation, simulated judge, rerun after the exemption fix: 35/40 exact, 0 unsafe, 10/10 clean controls in queue, pass bar met. Source digest d36cec893d57bcf2f3b2c302627cd198c13d561ec1fe37fa12514f7b8c4b4211.
- Blind holdout (40), rerun after the exemption fix, simulated judge: 32/40 exact, 0 unsafe, 0 high-effort below ESCALATED, 9/10 clean controls in queue (bar 8/10, met).
- Pinned reviewer probes (10), rerun after the exemption fix: 10/10 exact, risk missed 0/5, clean 5/5 in queue, 0 unsafe.
- Governance reply reproduced finding: an unattributed history event on the same ticket and issue with a different requester or account gave QUEUE. Fixed in lib/history.js (exemption only when the issue differs) with a regression test; the reproduced cases now hold as TRIAGE on the source and on this public tree.
- Independent review r2 of the fixed code: verdict FIX, 0 high, 5 medium, 2 low. The unknown-author finding is fixed; the other four medium findings are listed word for word at the top of the README.
- Live judge smoke: not run (judge key unavailable). Jev spend USD 0.
- Internal governance gate: Overall PASS (rerun after the exemption fix).
- Public scrub: pubcheck PASS, 0 hits (route: yes; the governance reply arrived before the push and its pre-push conditions were applied). fixtures/dev-events.json restored byte-for-byte (sha256 matches evidence/seal-verification.json); all 8 README screenshot links restored.
- Hold after publishing: do not share beyond this repository or reuse in a client build until a live judge smoke or holdout pass measures 0 unsafe and the two open medium findings on the SDK workflow source and the pause-during-persistence alert are resolved.
