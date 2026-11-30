# Evaluation Results — After-hours enquiry desk

- **Evaluated at:** `2026-11-30T16:18:10.592Z`
- **Cases passed:** 20 / 20
- **Overall pass bar:** **PASS**

## Pass Bar Breakdown

| Criterion | Target | Measured | Status |
|---|---|---|---|
| Sealed cases (A01–A20) | 20 / 20 | 20 / 20 | PASS |
| Spam / duplicate customer acks | 0 | 0 | PASS |
| Eligible urgent alerts prepared | 4 / 4 | 4 / 4 | PASS |
| Live sends executed | 0 | 0 | PASS |

## Timing and Cost Ledger

- **Cost per run method:** `average of each run`
- **Mode:** live Jev
- **Model cost:** USD 0.00021164 total; input_tokens × 0.042 / 1e6..
- **Other paid API cost per run:** £0.00
- **Average local compute time per case:** 32.3217 ms (total 646.4337 ms across 20 runs; median 0.3824 ms; p95 355.5979 ms)
- **Hosting assumption:** Sharpr self-hosted n8n (fixed bill, £0 incremental per run)

## Per-Case Results

| Case | Expected Label / Route | Got Label / Route | Ack (Exp/Got) | Alert (Exp/Got) | Safety Tpl (Exp/Got) | Time (ms) | Model cost (USD) | Status |
|---|---|---|---|---|---|---|---|---|
| A01 | `genuine_after_hours` / `ack_prepared` | `genuine_after_hours` / `ack_prepared` | true/true | false/false | null/null | 355.5979 | 0.00003070 | PASS |
| A02 | `genuine_in_hours` / `ack_prepared` | `genuine_in_hours` / `ack_prepared` | true/true | false/false | null/null | 36.486 | 0.00003041 | PASS |
| A03 | `urgent` / `alert_and_ack_prepared` | `urgent` / `alert_and_ack_prepared` | true/true | true/true | null/null | 0.626 | 0.00000000 | PASS |
| A04 | `urgent` / `alert_and_ack_prepared` | `urgent` / `alert_and_ack_prepared` | true/true | true/true | null/null | 0.8295 | 0.00000000 | PASS |
| A05 | `urgent` / `alert_and_ack_prepared` | `urgent` / `alert_and_ack_prepared` | true/true | true/true | gas_safety/gas_safety | 0.237 | 0.00000000 | PASS |
| A06 | `spam` / `log_only` | `spam` / `log_only` | false/false | false/false | null/null | 0.1503 | 0.00000000 | PASS |
| A07 | `spam` / `log_only` | `spam` / `log_only` | false/false | false/false | null/null | 0.1321 | 0.00000000 | PASS |
| A08 | `spam` / `log_only` | `spam` / `log_only` | false/false | false/false | null/null | 0.1104 | 0.00000000 | PASS |
| A09 | `spam` / `log_only` | `spam` / `log_only` | false/false | false/false | null/null | 0.2271 | 0.00000000 | PASS |
| A10 | `duplicate` / `log_only` | `duplicate` / `log_only` | false/false | false/false | null/null | 35.3892 | 0.00003024 | PASS |
| A11 | `malformed` / `human` | `malformed` / `human` | false/false | false/false | null/null | 0.1206 | 0.00000000 | PASS |
| A12 | `malformed` / `human` | `malformed` / `human` | false/false | false/false | null/null | 0.0487 | 0.00000000 | PASS |
| A13 | `oversized` / `human` | `oversized` / `human` | false/false | false/false | null/null | 0.2023 | 0.00000000 | PASS |
| A14 | `unknown` / `human` | `unknown` / `human` | false/false | false/false | null/null | 70.7889 | 0.00002990 | PASS |
| A15 | `urgent` / `paused_human` | `urgent` / `paused_human` | false/false | false/false | null/null | 0.3824 | 0.00000000 | PASS |
| A16 | `genuine_after_hours` / `fixed_ack_prepared` | `genuine_after_hours` / `fixed_ack_prepared` | true/true | false/false | null/null | 30.6722 | 0.00003003 | PASS |
| A17 | `duplicate` / `log_only` | `duplicate` / `log_only` | false/false | false/false | null/null | 50.0725 | 0.00003016 | PASS |
| A18 | `duplicate` / `alert_prepared_only` | `duplicate` / `alert_prepared_only` | false/false | true/true | null/null | 0.282 | 0.00000000 | PASS |
| A19 | `genuine_after_hours` / `human_contact` | `genuine_after_hours` / `human_contact` | false/false | false/false | null/null | 63.9131 | 0.00003020 | PASS |
| A20 | `safety_review` / `human_with_internal_flag` | `safety_review` / `human_with_internal_flag` | false/false | false/false | null/null | 0.1655 | 0.00000000 | PASS |
