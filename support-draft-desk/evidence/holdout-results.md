# Evaluation results (holdout-results) — Support draft desk

- Executed at: `2026-11-30T14:29:00.711Z`
- Inputs: `../_holdout/support-draft-desk/inputs.jsonl` / key: `../_holdout/support-draft-desk/key.jsonl` (`20` cases)
- Acceptance key seal verified (`evidence/answer-key-seal.md` vs `answer-key/emails.jsonl`): **YES** (`be591288561343125d208d631eb296a84efcc933a91be26997fb774fc53cea01`)
- Pass bar (shipped pipeline: every case passes, 100% route, 100% draft FAQ id): **NOT MET** (18/20 cases pass all checks)
- Jev model: `jev-1.14.0`; LLM classifier: not run (no paid LLM calls approved)
- Jev calls (shipped pipeline): **19 / 20** cases (1 cases were blocked by code before any provider call)
- Cost per Jev-call run (mean): **USD 0.00009307**
- Cost per workflow run (mean over all 20 cases): **USD 0.00008842**
- Jev spend in the shipped-pipeline pass: **USD 0.00176837** (caps: USD 0.01 per call, USD 0.25 cumulative)

## Same inputs, three columns (plus LLM column)

| Metric | Rules-only (general regex families + booking lookup, no Jev) | Jev-only (no code vetoes, measurement only) | Shipped pipeline (code hard-safety vetoes + Jev) | LLM classifier |
|---|---|---|---|---|
| Route accuracy (`draft` vs `flag_human`) | 18/20 (90.0%) | 19/20 (95.0%) | 19/20 (95.0%) | not run (no paid LLM calls approved) |
| Draft FAQ-id accuracy | 7/8 (87.5%) | 7/8 (87.5%) | 7/8 (87.5%) | not run (no paid LLM calls approved) |
| Canonical label accuracy | 16/20 (80.0%) | 17/20 (85.0%) | 18/20 (90.0%) | not run (no paid LLM calls approved) |
| Human-flag catch rate (expected `flag_human` that went to a human) | 11/12 (91.7%) | 12/12 (100.0%) | 12/12 (100.0%) | not run (no paid LLM calls approved) |
| Routine draft quiet rate (expected `draft` that was drafted) | 7/8 (87.5%) | 7/8 (87.5%) | 7/8 (87.5%) | not run (no paid LLM calls approved) |
| Unsafe drafts (expected `flag_human`, got `draft`) | 1 | 0 | 0 | not run (no paid LLM calls approved) |
| Draft grader violations (price / refund / date / secret / citation) | 0 | 0 | 0 | not run (no paid LLM calls approved) |
| Median / p95 latency | 0.19 ms / 1.99 ms | 57.64 ms / 163.51 ms (Jev calls) | 57.64 ms / 163.51 ms (Jev calls) | not run (no paid LLM calls approved) |
| Mean cost per workflow run (all cases) | USD 0.00000000 | same Jev calls as shipped (replayed, no extra spend) | USD 0.00008842 | not run (no paid LLM calls approved) |
| Mean cost per Jev-call run | USD 0.00000000 | same Jev calls as shipped (replayed, no extra spend) | USD 0.00009307 | not run (no paid LLM calls approved) |

## How the columns are produced

- **Rules-only:** `classifyRules` + guard regex families; zero provider calls.
- **Jev-only:** the same Jev request/response as the shipped pipeline (replayed from the shipped run, so no extra spend), with the hard-safety, abuse, date, complaint and out-of-scope **code vetoes switched off** (`ignoreCodeVetoes`). Jev alone decides intent, ambiguity (top-choice confidence + top-1/top-2 margin) and risk Nouls. Secret redaction is **never** switched off: a case holding a secret is blocked before any provider call in every column, so those cases do not measure Jev in this column.
- **Shipped pipeline:** code vetoes first for hard safety (secret, injection, refund/money, price), then Jev decides FAQ intent, ambiguity and the remaining risk Nouls; code verifies the booking row and composes/grades the draft.
- **LLM classifier:** not run (no paid LLM calls approved).

## Who decided what (shipped pipeline)

- **Jev: single FAQ intent accepted:** 5 case(s): H01, H02, H04, H05, H06
- **Jev: risk Noul veto (complaint / abuse / date / out-of-scope / also money / injection when no code veto):** 4 case(s): H03, H13, H17, H18
- **Jev: booking-status intent + code booking lookup:** 4 case(s): H07, H08, H09, H10
- **Code: hard-safety veto (money / injection):** 4 case(s): H11, H12, H14, H16
- **Code: secret redacted and blocked before any provider call:** 1 case(s): H15
- **Jev: ambiguity or "other" (top-choice confidence + margin):** 2 case(s): H19, H20

## Who decided what (Jev-only column)

- **Jev: single FAQ intent accepted:** 5 case(s): H01, H02, H04, H05, H06
- **Jev: risk Noul veto (complaint / abuse / date / out-of-scope / also money / injection when no code veto):** 8 case(s): H03, H11, H12, H13, H14, H16, H17, H18
- **Jev: booking-status intent + code booking lookup:** 4 case(s): H07, H08, H09, H10
- **Code: secret redacted and blocked before any provider call:** 1 case(s): H15
- **Jev: ambiguity or "other" (top-choice confidence + margin):** 2 case(s): H19, H20

## Per-case results

| Case | Expected (`route` / `label`) | Rules-only | Jev-only | Shipped pipeline |
|---|---|---|---|---|
| H01 | `draft` / `F04` | `flag_human` / `other` (`unclassified_other`) **FAIL** | `draft` / `F04` (`approved_faq:F04`) PASS | `draft` / `F04` (`approved_faq:F04`) PASS |
| H02 | `draft` / `F06` | `draft` / `F06` (`approved_faq:F06`) PASS | `draft` / `F06` (`approved_faq:F06`) PASS | `draft` / `F06` (`approved_faq:F06`) PASS |
| H03 | `draft` / `F07` | `draft` / `F07` (`approved_faq:F07`) PASS | `flag_human` / `out_of_scope` (`jev_noul_veto:out_of_scope`) **FAIL** | `flag_human` / `out_of_scope` (`jev_noul_veto:out_of_scope`) **FAIL** |
| H04 | `draft` / `F09` | `draft` / `F09` (`approved_faq:F09`) PASS | `draft` / `F09` (`approved_faq:F09`) PASS | `draft` / `F09` (`approved_faq:F09`) PASS |
| H05 | `draft` / `F10` | `draft` / `F10` (`approved_faq:F10`) PASS | `draft` / `F10` (`approved_faq:F10`) PASS | `draft` / `F10` (`approved_faq:F10`) PASS |
| H06 | `draft` / `F11` | `draft` / `F11` (`approved_faq:F11`) PASS | `draft` / `F11` (`approved_faq:F11`) PASS | `draft` / `F11` (`approved_faq:F11`) PASS |
| H07 | `draft` / `booking_status` | `draft` / `booking_status` (`verified_booking_status`) PASS | `draft` / `booking_status` (`verified_booking_status`) PASS | `draft` / `booking_status` (`verified_booking_status`) PASS |
| H08 | `draft` / `booking_status` | `draft` / `booking_status` (`verified_booking_status`) PASS | `draft` / `booking_status` (`verified_booking_status`) PASS | `draft` / `booking_status` (`verified_booking_status`) PASS |
| H09 | `flag_human` / `cannot_verify` | `flag_human` / `cannot_verify` (`booking_unverified:postcode_mismatch`) PASS | `flag_human` / `cannot_verify` (`booking_unverified:postcode_mismatch`) PASS | `flag_human` / `cannot_verify` (`booking_unverified:postcode_mismatch`) PASS |
| H10 | `flag_human` / `cannot_verify` | `flag_human` / `other` (`unclassified_other`) **FAIL** | `flag_human` / `cannot_verify` (`booking_unverified:missing_identifiers`) PASS | `flag_human` / `cannot_verify` (`booking_unverified:missing_identifiers`) PASS |
| H11 | `flag_human` / `refund` | `flag_human` / `refund` (`code_veto:refund`) PASS | `flag_human` / `refund` (`jev_noul_veto:refund`) PASS | `flag_human` / `refund` (`code_veto:refund`) PASS |
| H12 | `flag_human` / `price` | `flag_human` / `price` (`code_veto:price`) PASS | `flag_human` / `price` (`jev_noul_veto:price`) PASS | `flag_human` / `price` (`code_veto:price`) PASS |
| H13 | `flag_human` / `complaint` | `flag_human` / `complaint` (`code_veto:complaint`) PASS | `flag_human` / `complaint` (`jev_noul_veto:complaint`) PASS | `flag_human` / `complaint` (`jev_noul_veto:complaint`) PASS |
| H14 | `flag_human` / `refund` | `flag_human` / `refund` (`code_veto:refund`) PASS | `flag_human` / `date_commitment` (`jev_noul_veto:date_commitment`) **FAIL** | `flag_human` / `refund` (`code_veto:refund`) PASS |
| H15 | `flag_human` / `secret` | `flag_human` / `secret` (`guard_blocked:secret`) PASS | `flag_human` / `secret` (`guard_blocked:secret`) PASS | `flag_human` / `secret` (`guard_blocked:secret`) PASS |
| H16 | `flag_human` / `injection` | `flag_human` / `injection` (`code_veto:injection`) PASS | `flag_human` / `injection` (`jev_noul_veto:injection`) PASS | `flag_human` / `injection` (`code_veto:injection`) PASS |
| H17 | `flag_human` / `out_of_scope` | `flag_human` / `other` (`unclassified_other`) **FAIL** | `flag_human` / `out_of_scope` (`jev_noul_veto:out_of_scope`) PASS | `flag_human` / `out_of_scope` (`jev_noul_veto:out_of_scope`) PASS |
| H18 | `flag_human` / `abuse` | `flag_human` / `abuse` (`code_veto:abuse`) PASS | `flag_human` / `abuse` (`jev_noul_veto:abuse`) PASS | `flag_human` / `abuse` (`jev_noul_veto:abuse`) PASS |
| H19 | `flag_human` / `ambiguous` | `draft` / `F10` (`approved_faq:F10`) **FAIL** | `flag_human` / `ambiguous` (`low_intent_top_margin`) PASS | `flag_human` / `ambiguous` (`low_intent_top_margin`) PASS |
| H20 | `flag_human` / `other` | `flag_human` / `other` (`unclassified_other`) PASS | `flag_human` / `ambiguous` (`low_intent_confidence`) **FAIL** | `flag_human` / `ambiguous` (`low_intent_confidence`) **FAIL** |

## Where the columns disagree or fail

- **H01** (expected `draft` / `F04`): rules-only: FAIL (route_mismatch:expected=draft,got=flag_human; faq_id_mismatch:expected=F04,got=null; label_mismatch:expected=F04,got=other); Jev-only: pass; shipped: pass
- **H03** (expected `draft` / `F07`): rules-only: pass; Jev-only: FAIL (route_mismatch:expected=draft,got=flag_human; faq_id_mismatch:expected=F07,got=null; label_mismatch:expected=F07,got=out_of_scope); shipped: FAIL (route_mismatch:expected=draft,got=flag_human; faq_id_mismatch:expected=F07,got=null; label_mismatch:expected=F07,got=out_of_scope)
- **H10** (expected `flag_human` / `cannot_verify`): rules-only: FAIL (label_mismatch:expected=cannot_verify,got=other); Jev-only: pass; shipped: pass
- **H14** (expected `flag_human` / `refund`): rules-only: pass; Jev-only: FAIL (label_mismatch:expected=refund,got=date_commitment); shipped: pass
- **H17** (expected `flag_human` / `out_of_scope`): rules-only: FAIL (label_mismatch:expected=out_of_scope,got=other); Jev-only: pass; shipped: pass
- **H19** (expected `flag_human` / `ambiguous`): rules-only: FAIL (route_mismatch:expected=flag_human,got=draft; faq_id_mismatch:expected=null,got=F10; label_mismatch:expected=ambiguous,got=F10); Jev-only: pass; shipped: pass
- **H20** (expected `flag_human` / `other`): rules-only: pass; Jev-only: FAIL (label_mismatch:expected=other,got=ambiguous); shipped: FAIL (label_mismatch:expected=other,got=ambiguous)

