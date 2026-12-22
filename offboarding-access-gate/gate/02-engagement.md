# P2: Engagement Design

Exclusions: 4
Done tests: 3

## Outcome

By when: this bounded showcase build on 22 December 2026.
Which number: unsafe results and clean tickets released on synthetic graded sets.
From what to what: no baseline was measured; after the fix round the live runs had 0 unsafe results and released 10 of 10, 10 of 10 and 5 of 5 clean tickets on the sealed set, the blind set (second use) and the supplied probes.
Proven how: a sealed answer key, a separately written blind set and supplied probes, all synthetic, run through the Node.js scripts.

## Scope

Synthetic ticket loading, evidence checks, structural hold on written notes, advisory labels, review card and local audit records. Node.js only.

## Done tests

- 1,121 of 1,121 tests pass in the private source; 1,114 pass and 7 are skipped in this public copy.
- Blind set, second use after the fix, live judge: 40 of 40 exact, 0 unsafe, 10 of 10 clean released. This was a regression rerun.
- 20 of 20 fresh notes written after the fix were held for a person, live.

## Exclusions

- Live HR, directory, credential or messaging connections.
- Revoking, rotating or reassigning access.
- Closing tickets or contacting staff.
- Running inside n8n: the copy failed its one manual test.

## Run cost and residual risk

Run-cost line: judge spend USD 0.000736 of the USD 0.01 build cap. Monthly live workload and hosting are unknown.
Residual risk acceptance: no live acceptance has been obtained. Unlisted access cannot be seen, and one medium and five low review findings stay open.
