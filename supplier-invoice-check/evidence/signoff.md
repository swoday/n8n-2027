# Maintainer sign-off: Supplier Bill Check

Date: 1 Dec 2026, 18:10 Europe/London.

- Official tests on the source tree: 127/127 pass. Official tests on the exact public copy (prepublish run, seal-hash check included): 127/127 pass.
- Sealed answer key hash 16bf524cdf3e6c10ffc5c0ef69b70fb530a00f924768ab9ca99ceb3526d63b45, byte-identical to SEAL.md.
- Public scrub, pubcheck and a case-insensitive scan: pass, 0 hits.
- Evidence: sealed PDFs 27/30 exact (bar 27/30), 0 unsafe; photos 7/10 reported separately and below bar, 0 unsafe; blind holdout 10/10 required reasons, 7/7 payment-family caught, 0 ready on a should-flag bill, 0 unsafe; runtime held 30/30, 0 unsafe.
- Governance read: conditions 1 (the four named probes), 3, 4, 5 and 6 met.
- Governance read condition 2 (an independent review of the fix must be PASS with no high or medium in the bank-change or redaction class): UNMET. Independent review r4 returned FIX with two highs and one medium in that class. The owner waived it at 16:52 on 1 Dec 2026: "again, 80% solution is fine, with documented misses". The misses are quoted word for word in Known limits in the README, with a plain-English summary at the top.
- Final audit by a second CLI: waived. Its usage could not be read at publish time, and the rule is to waive it when usage is unknown or above 80%.
- Prices shown are the approved menu: from £1,500; from £2,500 and £350 a month; from £4,000 and £650 a month; 3-month minimum on monthly tiers; practices only.
