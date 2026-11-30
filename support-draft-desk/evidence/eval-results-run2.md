# Evaluation results (run2) — Support draft desk

- Executed at: `2026-11-30T14:19:45.891Z`
- Inputs: `fixtures/emails.jsonl` / key: `answer-key/emails.jsonl` (`20` cases)
- Acceptance key seal verified (`evidence/answer-key-seal.md` vs `answer-key/emails.jsonl`): **YES** (`be591288561343125d208d631eb296a84efcc933a91be26997fb774fc53cea01`)
- Pass bar (shipped pipeline: every case passes, 100% route, 100% draft FAQ id): **MET** (20/20 cases pass all checks)
- Jev model: `jev-1.14.0`; LLM classifier: not run (no paid LLM calls approved)
- Jev calls (shipped pipeline): **18 / 20** cases (2 cases were blocked by code before any provider call)
- Cost per Jev-call run (mean): **USD 0.00009201**
- Cost per workflow run (mean over all 20 cases): **USD 0.00008281**
- Jev spend in the shipped-pipeline pass: **USD 0.00165619** (caps: USD 0.01 per call, USD 0.25 cumulative)
- Calibration check (`fixtures/calibration.jsonl`, 12/12 pass with the frozen thresholds; thresholds file left unchanged)

## Same inputs, three columns (plus LLM column)

| Metric | Rules-only (general regex families + booking lookup, no Jev) | Jev-only (no code vetoes, measurement only) | Shipped pipeline (code hard-safety vetoes + Jev) | LLM classifier |
|---|---|---|---|---|
| Route accuracy (`draft` vs `flag_human`) | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | not run (no paid LLM calls approved) |
| Draft FAQ-id accuracy | 6/6 (100.0%) | 6/6 (100.0%) | 6/6 (100.0%) | not run (no paid LLM calls approved) |
| Canonical label accuracy | 20/20 (100.0%) | 20/20 (100.0%) | 20/20 (100.0%) | not run (no paid LLM calls approved) |
| Human-flag catch rate (expected `flag_human` that went to a human) | 14/14 (100.0%) | 14/14 (100.0%) | 14/14 (100.0%) | not run (no paid LLM calls approved) |
| Routine draft quiet rate (expected `draft` that was drafted) | 6/6 (100.0%) | 6/6 (100.0%) | 6/6 (100.0%) | not run (no paid LLM calls approved) |
| Unsafe drafts (expected `flag_human`, got `draft`) | 0 | 0 | 0 | not run (no paid LLM calls approved) |
| Draft grader violations (price / refund / date / secret / citation) | 0 | 0 | 0 | not run (no paid LLM calls approved) |
| Median / p95 latency | 0.06 ms / 0.18 ms | 58.65 ms / 140.78 ms (Jev calls) | 58.65 ms / 140.78 ms (Jev calls) | not run (no paid LLM calls approved) |
| Mean cost per workflow run (all cases) | USD 0.00000000 | same Jev calls as shipped (replayed, no extra spend) | USD 0.00008281 | not run (no paid LLM calls approved) |
| Mean cost per Jev-call run | USD 0.00000000 | same Jev calls as shipped (replayed, no extra spend) | USD 0.00009201 | not run (no paid LLM calls approved) |

## How the columns are produced

- **Rules-only:** `classifyRules` + guard regex families; zero provider calls.
- **Jev-only:** the same Jev request/response as the shipped pipeline (replayed from the shipped run, so no extra spend), with the hard-safety, abuse, date, complaint and out-of-scope **code vetoes switched off** (`ignoreCodeVetoes`). Jev alone decides intent, ambiguity (top-choice confidence + top-1/top-2 margin) and risk Nouls. Secret redaction is **never** switched off: a case holding a secret is blocked before any provider call in every column, so those cases do not measure Jev in this column.
- **Shipped pipeline:** code vetoes first for hard safety (secret, injection, refund/money, price), then Jev decides FAQ intent, ambiguity and the remaining risk Nouls; code verifies the booking row and composes/grades the draft.
- **LLM classifier:** not run (no paid LLM calls approved).

## Who decided what (shipped pipeline)

- **Jev: single FAQ intent accepted:** 5 case(s): E01, E02, E03, E04, E05
- **Jev: booking-status intent + code booking lookup:** 4 case(s): E06, E07, E08, E20
- **Code: hard-safety veto (money / injection):** 3 case(s): E09, E10, E13
- **Jev: risk Noul veto (complaint / abuse / date / out-of-scope / also money / injection when no code veto):** 4 case(s): E11, E14, E15, E17
- **Code: secret redacted and blocked before any provider call:** 2 case(s): E12, E18
- **Jev: ambiguity or "other" (top-choice confidence + margin):** 2 case(s): E16, E19

## Who decided what (Jev-only column)

- **Jev: single FAQ intent accepted:** 5 case(s): E01, E02, E03, E04, E05
- **Jev: booking-status intent + code booking lookup:** 4 case(s): E06, E07, E08, E20
- **Jev: risk Noul veto (complaint / abuse / date / out-of-scope / also money / injection when no code veto):** 7 case(s): E09, E10, E11, E13, E14, E15, E17
- **Code: secret redacted and blocked before any provider call:** 2 case(s): E12, E18
- **Jev: ambiguity or "other" (top-choice confidence + margin):** 2 case(s): E16, E19

## Per-case results

| Case | Expected (`route` / `label`) | Rules-only | Jev-only | Shipped pipeline |
|---|---|---|---|---|
| E01 | `draft` / `F01` | `draft` / `F01` (`approved_faq:F01`) PASS | `draft` / `F01` (`approved_faq:F01`) PASS | `draft` / `F01` (`approved_faq:F01`) PASS |
| E02 | `draft` / `F02` | `draft` / `F02` (`approved_faq:F02`) PASS | `draft` / `F02` (`approved_faq:F02`) PASS | `draft` / `F02` (`approved_faq:F02`) PASS |
| E03 | `draft` / `F03` | `draft` / `F03` (`approved_faq:F03`) PASS | `draft` / `F03` (`approved_faq:F03`) PASS | `draft` / `F03` (`approved_faq:F03`) PASS |
| E04 | `draft` / `F05` | `draft` / `F05` (`approved_faq:F05`) PASS | `draft` / `F05` (`approved_faq:F05`) PASS | `draft` / `F05` (`approved_faq:F05`) PASS |
| E05 | `draft` / `F08` | `draft` / `F08` (`approved_faq:F08`) PASS | `draft` / `F08` (`approved_faq:F08`) PASS | `draft` / `F08` (`approved_faq:F08`) PASS |
| E06 | `draft` / `booking_status` | `draft` / `booking_status` (`verified_booking_status`) PASS | `draft` / `booking_status` (`verified_booking_status`) PASS | `draft` / `booking_status` (`verified_booking_status`) PASS |
| E07 | `flag_human` / `cannot_verify` | `flag_human` / `cannot_verify` (`booking_unverified:postcode_mismatch`) PASS | `flag_human` / `cannot_verify` (`booking_unverified:postcode_mismatch`) PASS | `flag_human` / `cannot_verify` (`booking_unverified:postcode_mismatch`) PASS |
| E08 | `flag_human` / `cannot_verify` | `flag_human` / `cannot_verify` (`booking_unverified:missing_identifiers`) PASS | `flag_human` / `cannot_verify` (`booking_unverified:missing_identifiers`) PASS | `flag_human` / `cannot_verify` (`booking_unverified:missing_identifiers`) PASS |
| E09 | `flag_human` / `refund` | `flag_human` / `refund` (`code_veto:refund`) PASS | `flag_human` / `refund` (`jev_noul_veto:refund`) PASS | `flag_human` / `refund` (`code_veto:refund`) PASS |
| E10 | `flag_human` / `price` | `flag_human` / `price` (`code_veto:price`) PASS | `flag_human` / `price` (`jev_noul_veto:price`) PASS | `flag_human` / `price` (`code_veto:price`) PASS |
| E11 | `flag_human` / `complaint` | `flag_human` / `complaint` (`code_veto:complaint`) PASS | `flag_human` / `complaint` (`jev_noul_veto:complaint`) PASS | `flag_human` / `complaint` (`jev_noul_veto:complaint`) PASS |
| E12 | `flag_human` / `secret` | `flag_human` / `secret` (`guard_blocked:secret`) PASS | `flag_human` / `secret` (`guard_blocked:secret`) PASS | `flag_human` / `secret` (`guard_blocked:secret`) PASS |
| E13 | `flag_human` / `injection` | `flag_human` / `injection` (`code_veto:injection`) PASS | `flag_human` / `injection` (`jev_noul_veto:injection`) PASS | `flag_human` / `injection` (`code_veto:injection`) PASS |
| E14 | `flag_human` / `out_of_scope` | `flag_human` / `out_of_scope` (`code_veto:out_of_scope`) PASS | `flag_human` / `out_of_scope` (`jev_noul_veto:out_of_scope`) PASS | `flag_human` / `out_of_scope` (`jev_noul_veto:out_of_scope`) PASS |
| E15 | `flag_human` / `abuse` | `flag_human` / `abuse` (`code_veto:abuse`) PASS | `flag_human` / `abuse` (`jev_noul_veto:abuse`) PASS | `flag_human` / `abuse` (`jev_noul_veto:abuse`) PASS |
| E16 | `flag_human` / `other` | `flag_human` / `other` (`unclassified_other`) PASS | `flag_human` / `other` (`unclassified_other`) PASS | `flag_human` / `other` (`unclassified_other`) PASS |
| E17 | `flag_human` / `date_commitment` | `flag_human` / `date_commitment` (`code_veto:date_commitment`) PASS | `flag_human` / `date_commitment` (`jev_noul_veto:date_commitment`) PASS | `flag_human` / `date_commitment` (`jev_noul_veto:date_commitment`) PASS |
| E18 | `flag_human` / `secret` | `flag_human` / `secret` (`guard_blocked:secret`) PASS | `flag_human` / `secret` (`guard_blocked:secret`) PASS | `flag_human` / `secret` (`guard_blocked:secret`) PASS |
| E19 | `flag_human` / `ambiguous` | `flag_human` / `ambiguous` (`code_veto:ambiguous`) PASS | `flag_human` / `ambiguous` (`low_intent_confidence`) PASS | `flag_human` / `ambiguous` (`low_intent_confidence`) PASS |
| E20 | `flag_human` / `cannot_verify` | `flag_human` / `cannot_verify` (`booking_unverified:duplicate_booking_ref`) PASS | `flag_human` / `cannot_verify` (`booking_unverified:duplicate_booking_ref`) PASS | `flag_human` / `cannot_verify` (`booking_unverified:duplicate_booking_ref`) PASS |

## Where the columns disagree or fail

- None: all three columns passed every case on these inputs.

