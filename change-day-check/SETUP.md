# Set up the Change-Day Check demo

This is a constrained demo, parked as a product. Read the open findings in the public README first. No real personal data or live destinations.

Use Node.js with CommonJS and the built-in test runner; there are no npm dependencies. Run:

```sh
node --test tests/
node --test --test-isolation=none tests/index.js
```

The directory command may report only its wrapper on this runtime. The explicit command reports individual tests. Both ran successfully; **89/89 individual tests passed** [measured in our run; build2-test-detail-output.txt].

Import `workflow.json` into your own n8n as an inactive workflow. Keep the disabled HTTP, Data Table, messaging, mock-agent and Overdue Reconciler nodes disabled and credentials unbound. No live judge or model calls are needed. Do not enter secrets in the export.

For any future implementation, use dedicated credentials by name only: `Jev (TypeSafe) Header Auth` is the intended judge placeholder, not a bound credential in this export. Alert and vendor credential names must be agreed per adapter; none are required here.

Leave `CHANGE_DAY_ENABLED` unset to pause any deployment. The synthetic harness supplies its own exact enable value and mock context. Do not enable an imported workflow to reproduce local tests.

The Northbay Digital on-call owner owns urgent holds; the build maintainer owns workflow failures. Select UK/EEA hosting before live use. Register accuracy, person authorisation, durable state, independent overdue alerts, live-channel equivalence and provider contracts all need validation. A person releases holds and approves any future send; nothing is sent here.

Do not use the sealed grading material as runtime input. These setup steps run builder tests only. The fixed code has not had a second independent review.
