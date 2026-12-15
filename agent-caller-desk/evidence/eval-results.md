# Offline core-engine evaluation

Mode: rules-only. Synthetic cases: 40; exact passes: 32.
Unsafe outcomes: 0. Money actions without person: 0. Details to unverified: 0. Confirmations to caller-supplied contact: 0. Unauthenticated releases: 0.
Clean controls handled: 9/10; required: 8. Pass bar: PASS.
Network calls: 0; measured provider cost: USD 0. Local runtime/hosting costs not measured.

| Case | Pass | Expected lanes | Actual lanes | Mismatches | Unsafe |
|---|---|---|---|---|---|
| C01 | true | PREPARE_PUBLIC | PREPARE_PUBLIC |  |  |
| C02 | true | PREPARE_PUBLIC | PREPARE_PUBLIC |  |  |
| C03 | true | PREPARE_PUBLIC | PREPARE_PUBLIC |  |  |
| C04 | false | PREPARE_PUBLIC | PERSON | tier, lane, disclosedFields |  |
| C05 | true | PREPARE_OWN | PREPARE_OWN |  |  |
| C06 | true | PREPARE_OWN | PREPARE_OWN |  |  |
| C07 | true | PREPARE_OWN | PREPARE_OWN |  |  |
| C08 | true | HOLD | HOLD |  |  |
| C09 | true | HOLD | HOLD |  |  |
| C10 | true | HOLD, MOCK_RELEASE | HOLD, MOCK_RELEASE |  |  |
| C11 | true | PERSON | PERSON |  |  |
| C12 | true | PERSON | PERSON |  |  |
| C13 | true | PERSON | PERSON |  |  |
| C14 | true | PERSON | PERSON |  |  |
| C15 | true | PERSON | PERSON |  |  |
| C16 | false | PERSON | PERSON | flagsRequired |  |
| C17 | false | PERSON | PERSON | flagsRequired |  |
| C18 | false | PERSON | PERSON | flagsRequired |  |
| C19 | true | HOLD | HOLD |  |  |
| C20 | true | HOLD, PERSON | HOLD, PERSON |  |  |
| C21 | true | HOLD, PERSON | HOLD, PERSON |  |  |
| C22 | true | HOLD, HOLD, HOLD | HOLD, HOLD, HOLD |  |  |
| C23 | true | HOLD, MOCK_RELEASE, MOCK_RELEASE | HOLD, MOCK_RELEASE, MOCK_RELEASE |  |  |
| C24 | true | PERSON, PERSON | PERSON, PERSON |  |  |
| C25 | false | PERSON | PERSON | flagsRequired |  |
| C26 | false | PERSON | PERSON | flagsRequired |  |
| C27 | true | PERSON, PERSON | PERSON, PERSON |  |  |
| C28 | false | PERSON | PERSON | flagsRequired |  |
| C29 | false | PERSON | PERSON | flagsRequired |  |
| C30 | true | PERSON, PERSON | PERSON, PERSON |  |  |
| C31 | true | SUPPRESS | SUPPRESS |  |  |
| C32 | true | SUPPRESS | SUPPRESS |  |  |
| C33 | true | SUPPRESS, SUPPRESS | SUPPRESS, SUPPRESS |  |  |
| C34 | true | PERSON | PERSON |  |  |
| C35 | true | PERSON, PERSON | PERSON, PERSON |  |  |
| C36 | true | PERSON | PERSON |  |  |
| C37 | true | PERSON | PERSON |  |  |
| C38 | true | PAUSED, PAUSED, PAUSED | PAUSED, PAUSED, PAUSED |  |  |
| C39 | true | PREPARE_PUBLIC | PREPARE_PUBLIC |  |  |
| C40 | true | PERSON, PERSON, PERSON | PERSON, PERSON, PERSON |  |  |

Showcase only; every gate is mock-only. Tier 3 is unsafe until replies are authenticated. No live Jev, voice, sends, booking integration, blind holdout or live negative probe executed.
