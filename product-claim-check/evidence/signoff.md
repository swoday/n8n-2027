# Publish sign-off: product-claim-check (The Source Check), 17 December 2026

- Status: parked constrained showcase demo. Synthetic data only. The n8n workflow is inactive and was not executed. Nothing is sent.
- Source commit: `fd30a19` (private working repo, local only).
- Tests rerun on this exact public tree: 1337 tests, 1337 pass, 0 fail, 0 skipped (`SOURCECHECK_PAUSED=false node --test tests/`). Audit chain check: ok true.
- Sealed synthetic diagnostic, rules-only, rerun after the fix round: 26/40 matched, 0 wrong or overstated statements marked CORRECT, 0 protected bypasses, 0 of 10 clean controls CORRECT.
- Post-fix live runs, 17 December 2026: 2 of 12 clean controls released on the usefulness smoke; 3 of 5 pinned clean probes released (build-time floor 4 of 5, not met).
- Fresh-wording probe (30) and blind holdout (40): last run live before the fix round, 16 December 2026, 0 wrong or overstated CORRECT and 0 protected bypasses. Not rerun after the fix, so post-fix unsafe results on those sets are unmeasured. Disclosed at the top of the README.
- Independent review r1 ran before the fix round (verdict FIX: 1 high, 4 medium, 2 low). No second independent review of the fixed code was run; the README says so.
- Governance and reliability review script: Overall PASS.
- Public scrub: pubcheck PASS, 0 hits (route: yes; the governance reply was received before the push and all of its pre-push conditions were applied).
- Public-copy edits: personal email, instance workflow id and internal tool name removed from evidence/n8n/import.md, evidence/n8n/instance-readback.json and evidence/verify-fix-r1/SUMMARY.md; Known limits sentence on medical-adjacent, financial and legal claims added; commit id added to test pass statements; stale DESIGN.md and SETUP.md lines aligned with the README; sealed-label eval results and blind/probe grade files withheld.
- Hold after publishing: do not share beyond this repository or reuse in a client build until the post-fix live probe (30) and blind holdout (40) measure 0 unsafe and an independent review r2 of the fixed code clears with 0 HIGH findings.
