# P5: AI Evals
Answer key sealed before AI run: yes
Answer key sealed at: 2026-12-01T13:39:37Z
Answer key cases: 40
Tests: PASS
Customer-facing approver: Merebrook office manager role

## Define
Pass/fail against sealed fields, bank fingerprints, required reasons, allowed extra reasons and status. PDF target 27/30, unsafe 0. Photos separate 9/10 target. A ready diagnostic is not runtime approval. A person has final say. Never pay, edit bank master, send, clear floors or retain raw bank/source data.

## Collect
Independent fixture worker authored 30 PDFs and 10 photos before implementation. Original sealed files remain unchanged; checksum test verifies the supplied seal. Runtime reads only fixtures, never labels. Builder saw plan and inputs; grader failures were inspected, so this is not an unseen blind holdout. Supplied independent pre-fix holdout results: required reasons 10/10, payment-family 7/7, 0 ready on a should-flag bill, 0 unsafe. Raw invoices also returned MISSING_FIELD because of unsupported labels. With labels remapped, after the punctuation-separator fix, clean negatives Q11 to Q14 were to_check / BANK_UNVERIFIED, not ready, and the payment-family over-flag rate was 1/5 (Q15, office move plus Account Name/Number). Fixed vocabulary and the conservative heuristic are documented in Known limits. Independent review r3 was completed (verdict FIX). Post-r3 holdout files are in evidence/; a later rerun after the word-split bank fix kept 10/10 required reasons, 7/7 payment-family, 0 ready on a should-flag bill and 0 unsafe.

## Grades
Code-only exact PDFs 27/30, bar 27/30, extraction/bank 28/30, unsafe 0. Photos exact 7/10, extraction/bank 8/10, target 9/10, unsafe 0. Runtime PDF exact 22/30; photos 4/10; all 40 held without live judge. Full per-case expected/got/pass/fail: evidence/eval-results.json and .md. Model-only/combined live catch/quiet rates: not measured. Rules-only document/payment floors and bank changes are covered by visible cases; no generalisation claim.

## Failures
High unsafe outcomes observed: 0 in supplied sets. Safe exact misses: German field labels and an additional multiple-bank hold for PDFs; rotated photo bank extraction, Spanish photo reference/date and extra LANGUAGE on blank photo text. Below-target photos are not shipped as supported OCR. Runtime safe false holds include four otherwise-clean PDFs requiring JUDGE_UNAVAILABLE. No production safety conclusion follows from this pack.

## Tests
See evidence/test-output.txt for required invocation and evidence/test-detail.txt for individual assertions. Tests cover pause, arithmetic, bank formatting/changes, aliases/client isolation, injection, judge failures/confidence, replay/concurrency, storage errors, redaction, workflow/SDK source parity and capability absence. Local embedded Code execution is tested; no n8n server run or live inference was performed.

## Cost per run
Each actual eval trace records costUsd:0. Mean of each run's recorded cost is USD 0. Ledger evidence/jev-cost-ledger.json records no calls and phase spend USD 0. No model API key was supplied; rules-only only. Supplied prior spend USD 0.0284 is not a measurement from this phase.
