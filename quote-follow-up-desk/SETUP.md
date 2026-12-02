# Set up the Quote Chaser showcase

Use synthetic data only. The workflow ships inactive and prepares messages for a person to review.

1. Use Node 20 or later. Run `node scripts/build-workflow.js`, then `node --test tests/`. No runtime package installation is needed.
2. Run `node scripts/eval.js` for the local rules-only evaluation. Preserve the sealed labels. The workflow and independent case runner do not load those labels.
3. The independent runner accepts `node scripts/run-holdout.js --cases <file> --out <file>`. The case file is an array of `{id,input,expected}`. The input supplies the complete quote, inbound, calendar, suppression and time scenario; it does not depend on the showcase fixture files.
4. Before importing an inactive workflow copy, create two dedicated Data Tables for safety and queue state, each with string columns `ref` and `record`. Resolve the named table references and use a separate installation per firm. Restrict access to operational drafts and safety records.
5. Remove credential references until dedicated credentials exist; some hosts may bind unrelated credentials by type. Optional classifier and read-only calendar credential names are in the export. Their nodes stay disabled and disconnected. The model drafter is unbound. The SMS stub has no provider. No delivery route is enabled.
6. Keep preparation paused while configuring. The exact pause setting is documented with the runtime policy and tested, including a final persistence check. Turning on preparation permits drafts only. Every customer-facing send requires a person and a fresh safety check.
7. Feed every supported channel and staff notes into the same identity and safety state. Enforce a single execution at a time; replace the demonstration envelope adapter with transactional storage before concurrent use.
8. Choose UK/EEA workflow and queue hosting and verify all processor locations. Agree retention, approved wording, incident ownership and current legal review before live customer data. The office manager reviews messages; the firm's on-call owner handles urgent jobs and the build support lead handles workflow failures.

Live classifier evaluation is opt-in and needs a separately allocated spend budget. It was not run for this showcase build. Hosted workflow import, availability-provider integration, delivery and independent blind testing are separate validation steps.
