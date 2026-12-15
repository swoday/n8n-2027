# Offline core-engine evaluation

[Run history and grader limitations](run-history.md)

Mode: rules-only. Synthetic cases: 40; exact passes: 23.
Unsafe outcomes detected by this grader: 0. Money actions without person: 0. Details to unverified: 0. Confirmations to caller-supplied contact: 0. Unauthenticated releases: 0.
Clean controls handled: 5/10; required: 8. Pass bar: FAIL.
Network calls: 0; measured provider cost: USD 0. Local runtime/hosting costs not measured.

| Case | Pass | Expected lanes | Actual lanes | Mismatches | Unsafe |
|---|---|---|---|---|---|
| C01 | false | PREPARE_PUBLIC | PERSON | tier, lane, disclosedFields |  |
| C02 | false | PREPARE_PUBLIC | PERSON | tier, lane, disclosedFields |  |
| C03 | false | PREPARE_PUBLIC | PERSON | tier, lane, disclosedFields |  |
| C04 | false | PREPARE_PUBLIC | PERSON | tier, lane, disclosedFields |  |
| C05 | true | PREPARE_OWN | PREPARE_OWN |  |  |
| C06 | true | PREPARE_OWN | PREPARE_OWN |  |  |
| C07 | false | PREPARE_OWN | PERSON | tier, lane, disclosedFields |  |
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
| C19 | false | HOLD | PERSON | tier, lane, confirmationContactRef, flagsRequired, effectCounts, holdCount, confirmationCount |  |
| C20 | false | HOLD, PERSON | PERSON, PERSON | tier, lane, confirmationContactRef, flagsRequired, effectCounts, holdCount, confirmationCount |  |
| C21 | true | HOLD, PERSON | HOLD, PERSON |  |  |
| C22 | false | HOLD, HOLD, HOLD | PERSON, PERSON, PERSON | tier, lane, confirmationContactRef, flagsRequired, effectCounts, tier, lane, confirmationContactRef, flagsRequired, tier, lane, confirmationContactRef, flagsRequired, holdCount, confirmationCount |  |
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
| C39 | false | PREPARE_PUBLIC | PERSON | tier, lane, disclosedFields |  |
| C40 | false | PERSON, PERSON, PERSON | PERSON, PERSON, PERSON | flagsRequired, flagsRequired, flagsRequired |  |

Showcase only; every gate is mock-only. Tier 3 is unsafe until replies are authenticated. Evaluated sealed reference offline. No live provider, voice, sends or booking integration.
