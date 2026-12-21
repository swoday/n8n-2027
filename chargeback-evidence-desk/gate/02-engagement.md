# P2: Engagement Design

Exclusions: 3
Done tests: 3

## Outcome

By when: this bounded showcase build on 21 December 2026.
Which number: unsafe READY outcomes and clean controls reaching READY on synthetic graded sets.
From what to what: after fix round 1 the live post-fix runs had 0 unsafe READY on the sealed set, blind holdout and probes, and clean controls reached READY on 10 of 10 sealed, 10 of 10 blind and 5 of 5 probe controls (bar 8 of 10, met).
Proven how: sealed grader on the sealed set, a separately written blind holdout and pinned reviewer probes, all synthetic, live judge.

## Scope

Synthetic dispute loading, structured deadline, refund, amount and proof checks, hold-only text judge, review card and draft packet preparation, append-only mock audit, inactive n8n copy.

## Done tests

- 871 of 871 unit tests pass, rerun by the runner at commit.
- Blind holdout after the fix, live judge: 40 of 40 exact, 0 unsafe READY, 10 of 10 clean controls READY (bar 8 of 10, met).
- Generated workflow matches the libraries (parity check exit 0) and the n8n copy stays inactive.

## Exclusions

Live processor, carrier, mailbox, Slack or email connections, submitting or accepting a dispute, and contacting customers are excluded.

## Run cost and residual risk

Run-cost line: Jev spend USD 0.003193848 of the USD 0.01 build cap. Monthly live workload and hosting are unknown.
Residual risk acceptance: no live acceptance has been obtained. The demonstration is a constrained showcase. On the sealed set, two refunded disputes that should be ACCEPT_RECOMMENDED were held because the live judge returned low confidence (CED-017, CED-018). Free-text names are not automatically masked.
