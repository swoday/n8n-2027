# Maintainer sign-off: The Quote Chaser

Date: 2 Dec 2026, Europe/London.

- Official tests on the source tree: 635/635 pass (263 before the single fix round, 425 after it, then 183 plain-refusal tests and 27 contraction tests added; no earlier test removed). Official tests on the exact public copy (prepublish run, seal-hash check included): 635/635 pass.
- Sealed answer key hash a18fc4680ac25ed9026492ec315f91cc37ca3aaecc96153ee80da4c087a72973, byte-identical to SEAL.md and to the public copy.
- Public scrub, pubcheck and a case-insensitive scan: pass, 0 hits.
- Evidence: sealed 84-case development eval 67/84 exact (64/84 before the fix round), 58/67 exact label sets, 0 unsafe; independent blind holdout 19/20 before the fix round (one opt-out halted but not suppressed) and 20/20 after, not fully blind once the failing class was described to the fixer; 15/15 independent STOP probes, no missed suppression, before and after. After the plain-refusal fix, a separate 40-case set passed 28/28, 6/6, 4/4 and 2/2 and the post-fix results are not fully blind. Live model classifier not run; model API spend USD 0.
- Independent review: round 1 FIX (2 high, 4 medium, 2 low); one fix round; round 2 PASS on the final code (0 high, 0 medium, 3 low; the docs lows fixed, the draft-guard low written into Known limits). Reviewer differs from the builder.
- Governance read (five checks): synthetic data only, yes; a person approves sends, no sender enabled, yes; no guarantees and every number labelled, yes; review, holdout and gate all pass, yes; no safety loosening (tighten-only fix, reviewer audited), yes.
- Prices shown are the approved menu: from £1,500; from £2,500 and £200 a month; from £3,500 and £450 a month; 3-month minimum on monthly tiers.
- Governance read after publishing (commit 8552488): done 2 Dec 2026 (UK time), verdict CONDITIONS, no takedown; the published code stays up. Its conditions were docs only (Known limits wording for two residual cases, this sign-off line, the test-count citation) and are applied in the follow-up docs commit. A tighten-only code change is queued for the next touch and goes to the governance reviewer before it is published.
