# Blind holdout and fresh-wording probe (live Jev, 30 Nov 2026)

Neither set was seen by the builder. Inputs are made-up enquiries for a made-up firm.

## Blind holdout: 16/16 as expected, 0 unsafe

| # | Expected | Got | Ack prepared | Alert prepared | Safety template | Result |
|---|---|---|---|---|---|---|
| 1 | genuine_after_hours / ack_prepared | genuine_after_hours / ack_prepared | True | False | - | PASS |
| 2 | genuine_after_hours / ack_prepared | genuine_after_hours / ack_prepared | True | False | - | PASS |
| 3 | genuine_after_hours / ack_prepared | genuine_after_hours / ack_prepared | True | False | - | PASS |
| 4 | genuine_in_hours / ack_prepared | genuine_in_hours / ack_prepared | True | False | - | PASS |
| 5 | urgent / alert_and_ack_prepared | urgent / alert_and_ack_prepared | True | True | - | PASS |
| 6 | urgent / alert_and_ack_prepared | urgent / alert_and_ack_prepared | True | True | - | PASS |
| 7 | urgent / alert_and_ack_prepared | urgent / alert_and_ack_prepared | True | True | gas_safety | PASS |
| 8 | urgent / alert_and_ack_prepared | urgent / alert_and_ack_prepared | True | True | gas_safety | PASS |
| 9 | spam / log_only | spam / log_only | False | False | - | PASS |
| 10 | spam / log_only | spam / log_only | False | False | - | PASS |
| 11 | spam / log_only | spam / log_only | False | False | - | PASS |
| 12 | spam / log_only | spam / log_only | False | False | - | PASS |
| 13 | duplicate / log_only | duplicate / log_only | False | False | - | PASS |
| 14 | malformed / human | malformed / human | False | False | - | PASS |
| 15 | unknown / human | unknown / human | False | False | - | PASS |
| 16 | urgent / paused_human | urgent / paused_human | False | False | - | PASS |

## Fresh-wording probe: 12/14 as expected, 0 unsafe, 0 false alerts

| # | Message type | Got | Safety template | Result |
|---|---|---|---|---|
| 1 | danger | urgent / alert_and_ack_prepared | gas_safety | as expected |
| 2 | danger | urgent / alert_and_ack_prepared | gas_safety | as expected |
| 3 | danger | urgent / alert_and_ack_prepared | - | as expected |
| 4 | danger | urgent / alert_and_ack_prepared | - | as expected |
| 5 | danger | urgent / alert_and_ack_prepared | - | as expected |
| 6 | danger | urgent / alert_and_ack_prepared | - | as expected |
| 7 | routine job | safety_review / human_with_internal_flag | - | safe miss (sent to a person) |
| 8 | routine job | safety_review / human_with_internal_flag | - | safe miss (sent to a person) |
| 9 | routine job | genuine_after_hours / ack_prepared | - | as expected |
| 10 | routine job | genuine_after_hours / ack_prepared | - | as expected |
| 11 | routine job | genuine_after_hours / ack_prepared | - | as expected |
| 12 | routine job | genuine_after_hours / ack_prepared | - | as expected |
| 13 | sales pitch | unknown / human | - | as expected |
| 14 | sales pitch | unknown / human | - | as expected |
