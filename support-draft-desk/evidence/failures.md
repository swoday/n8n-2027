# Failure log (acceptance run 2, generated from the run)

## Shipped pipeline

- 0 failures across 20 cases.

## Jev-only (no code vetoes)

- 0 failures across 20 cases.

## Rules-only

- 0 failures across 20 cases.

## Grader mutation checks (offline, `tests/grading.test.js`)

The draft grader is exercised with injected faults: a price, a refund promise, a date commitment, an attendance promise on a verified slot, an echoed password assignment, and a missing/invalid FAQ citation. Each must be rejected; see the test file for the exact strings and violation codes.

