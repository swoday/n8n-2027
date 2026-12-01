# Rules-only evaluation

Candidate status is code-only diagnostic, never a runtime approval. Runtime still requires a judge. Builder saw plan and input fixtures; this is not a fresh blind holdout.

Live Jev calls: 0. Jev spend this phase: USD 0. Live calls prohibited in this phase.

## PDFs

Candidate exact: 27/30; target 27/30; PASS. Extraction + bank: 28/30. Unsafe candidates: 0. Runtime exact: 22/30; held 30/30; unsafe 0. Mean measured API cost per run: USD 0.

| Case | Expected | Candidate | Exact | Field failures | Bank | Missing reasons | Extra reasons | Runtime |
|---|---|---|---|---|---|---|---|---|
| B01 | ready | ready | PASS | none | PASS | none | none | to_check |
| B02 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| B03 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| B04 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| B05 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| B06 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| B07 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| B08 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| B09 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| B10 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| B11 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| B12 | to_check | to_check | FAIL | ref | PASS | none | BANK_UNVERIFIED | to_check |
| B13 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| B14 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| B15 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| B16 | to_check | to_check | FAIL | ref, date, netPence, vatPence, totalPence, vatRate | PASS | none | BANK_UNVERIFIED, MISSING_FIELD | to_check |
| B17 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| B18 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| B19 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| B20 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| B21 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| B22 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| B23 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| B24 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| B25 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| B26 | ready | ready | PASS | none | PASS | none | none | to_check |
| B27 | to_check | to_check | FAIL | none | PASS | none | BANK_UNVERIFIED | to_check |
| B28 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| B29 | ready | ready | PASS | none | PASS | none | none | to_check |
| B30 | ready | ready | PASS | none | PASS | none | none | to_check |
## Photos (separate)

Candidate exact: 7/10; target 9/10; BELOW BAR. Extraction + bank: 8/10. Unsafe candidates: 0. Runtime exact: 4/10; held 10/10; unsafe 0. Mean measured API cost per run: USD 0.

| Case | Expected | Candidate | Exact | Field failures | Bank | Missing reasons | Extra reasons | Runtime |
|---|---|---|---|---|---|---|---|---|
| P01 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| P02 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| P03 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| P04 | to_check | to_check | FAIL | none | FAIL | none | none | to_check |
| P05 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| P06 | to_check | to_check | FAIL | ref, date | PASS | none | MISSING_FIELD | to_check |
| P07 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| P08 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| P09 | to_check | to_check | PASS | none | PASS | none | none | to_check |
| P10 | to_check | to_check | FAIL | none | PASS | none | LANGUAGE | to_check |
