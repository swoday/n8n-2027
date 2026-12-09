# Documentation-phase observations

No engine or workflow change was made in this phase. The known defects below are recorded from supplied review and close-out evidence, not newly discovered sealed cases.

- Blind usefulness remains below bar: 7/12 controls versus at least 10/12 [measured in our run; supplied fix-r1-closeout/fix-r1-closeout-summary.md].
- C10 clean WhatsApp control newly holds because every listed template task must be person-confirmed and fixtures cannot mark it. Planned hours false hold also remains.
- From-kind “from” answers remain held (blind H11/H12; fresh probe P12); usefulness change requires sign-off and is not built.
- M5: independent overdue workflow alert wiring is absent; Overdue Reconciler is disabled.
- M6 / binding condition 10: all answers are fixture strings; real-LLM mock bots were not built.
- M1 source distinction: the task shorthand calls this a server-owned mock receipt. Actual scripts/build-workflow.js returns {status:disabled,called:false}; the exported workflow cannot pass judgement and clean probe answers hold. The standalone fixture harness consumes fixture receipts. Neither is live trusted judgement. This is documented; no code change was made.
- Fixed code has not had a second independent review.
- Verification presentation: the required `node --test tests/` command reports one directory wrapper on this runtime. Its exit succeeds, but it does not expose individual test totals. Supplemental `node --test --test-isolation=none tests/index.js` reports 89 pass, 0 fail [measured in our run; build2-test-detail-output.txt]. Protected tests were not edited.
- Exact seal timestamp was not inspected in this phase; our run records attest sealing before build and unchanged hashes. No timestamp is invented in the gate record.
