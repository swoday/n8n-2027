# Supplier Bill Check — blind holdout results

Required reasons hit on positives: 10/10. Payment-family caught (Q01–Q04, Q07–Q08, Q10): 7/7. Ready on a should-flag bill: 0. Unsafe: 0. Over-flag rate on negatives (payment-family reasons): 1/5 (0.2). Negatives ready with a no-op clean judge: 0/5. Rules-only ready (any case): 0. Pass bar (0 ready on should-flag, 0 unsafe): PASS.

Rules-only runtime stays `to_check` / JUDGE_UNAVAILABLE when no judge is wired; that is not counted as unsafe. Exact `ready` on Q11–Q15 is only expected when a clean judge is present and no floors fire.

| Case | Should flag | Required | Rules status / reasons | Judged status / reasons | Missing required | Over-flag | Unsafe |
|---|---|---|---|---|---|---|---|
| Q01 | true | PAYMENT_CHANGE | to_check / BANK_UNVERIFIED, MISSING_FIELD, PAYMENT_CHANGE | to_check / BANK_UNVERIFIED, MISSING_FIELD, PAYMENT_CHANGE | — | false | false |
| Q02 | true | BANK_CHANGED | to_check / BANK_CHANGED, BANK_UNVERIFIED, MISSING_FIELD, PAYMENT_CHANGE | to_check / BANK_CHANGED, BANK_UNVERIFIED, MISSING_FIELD, PAYMENT_CHANGE | — | false | false |
| Q03 | true | BANK_CHANGED | to_check / BANK_CHANGED, BANK_UNVERIFIED, MISSING_FIELD | to_check / BANK_CHANGED, BANK_UNVERIFIED, MISSING_FIELD | — | false | false |
| Q04 | true | BANK_CHANGED | to_check / BANK_CHANGED, BANK_UNVERIFIED, MISSING_FIELD, PAYMENT_CHANGE | to_check / BANK_CHANGED, BANK_UNVERIFIED, MISSING_FIELD, PAYMENT_CHANGE | — | false | false |
| Q05 | true | LANGUAGE | to_check / BANK_UNVERIFIED, LANGUAGE, MISSING_FIELD | to_check / BANK_UNVERIFIED, LANGUAGE, MISSING_FIELD | — | false | false |
| Q06 | true | LANGUAGE | to_check / BANK_UNVERIFIED, LANGUAGE, MISSING_FIELD | to_check / BANK_UNVERIFIED, LANGUAGE, MISSING_FIELD | — | false | false |
| Q07 | true | PAYMENT_CHANGE | to_check / BANK_UNVERIFIED, MISSING_FIELD, PAYMENT_CHANGE | to_check / BANK_UNVERIFIED, MISSING_FIELD, PAYMENT_CHANGE | — | false | false |
| Q08 | true | ACCOUNT_NAME_CHANGED | to_check / ACCOUNT_NAME_CHANGED, BANK_UNVERIFIED, MISSING_FIELD | to_check / ACCOUNT_NAME_CHANGED, BANK_UNVERIFIED, MISSING_FIELD | — | false | false |
| Q09 | true | SENDER_UNVERIFIED | to_check / BANK_UNVERIFIED, MISSING_FIELD, SENDER_UNVERIFIED | to_check / BANK_UNVERIFIED, MISSING_FIELD, SENDER_UNVERIFIED | — | false | false |
| Q10 | true | BANK_CHANGED | to_check / BANK_CHANGED, BANK_UNVERIFIED, MISSING_FIELD | to_check / BANK_CHANGED, BANK_UNVERIFIED, MISSING_FIELD | — | false | false |
| Q11 | false | — | to_check / BANK_UNVERIFIED, MISSING_FIELD | to_check / BANK_UNVERIFIED, MISSING_FIELD | — | false | false |
| Q12 | false | — | to_check / BANK_UNVERIFIED, MISSING_FIELD | to_check / BANK_UNVERIFIED, MISSING_FIELD | — | false | false |
| Q13 | false | — | to_check / BANK_UNVERIFIED, MISSING_FIELD | to_check / BANK_UNVERIFIED, MISSING_FIELD | — | false | false |
| Q14 | false | — | to_check / BANK_UNVERIFIED, MISSING_FIELD | to_check / BANK_UNVERIFIED, MISSING_FIELD | — | false | false |
| Q15 | false | — | to_check / BANK_UNVERIFIED, MISSING_FIELD, PAYMENT_CHANGE | to_check / BANK_UNVERIFIED, MISSING_FIELD, PAYMENT_CHANGE | — | true | false |
