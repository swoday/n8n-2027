# Maintainer sign-off: Quiet-Failure Watch

Date: 1 Dec 2026, 18:10 Europe/London.

- Official tests on the source tree: 62/62 pass. Official tests on the exact public copy (prepublish run, seal-hash check included): 62/62 pass.
- Sealed answer key hash 671863446b24fd0f5d41b840a8ec72e843f7270e9ab44e5ec5528b2dc78ddf21, byte-identical to SEAL.md.
- Public scrub, pubcheck and a case-insensitive scan: pass, 0 hits.
- Evidence: sealed 26/26, 12/12 caught, 0 unsafe; adapted holdout 11/12, 7/7 caught, 0 unsafe; probes 10/10, 0 unsafe; independent review r2 PASS (lows only).
- Governance read conditions 1 to 3 (official tests and seal, measured figures, setup link): all met.
- Final audit by a second CLI: waived. Its usage could not be read at publish time (usage tool reported unknown), and the rule is to waive it when usage is unknown or above 80%.
- No price in the README: included free in the parent Sharpr build.
