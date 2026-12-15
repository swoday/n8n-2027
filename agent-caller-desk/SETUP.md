# Inspect the parked caller desk

Hazel & Thread Studio is fictional. Use synthetic data only. Every control is mocked. Tier 3 is unsafe until replies are authenticated. No live n8n Code node test established access to the required Node built-ins.

## Local checks

Use Node.js 20 or later (runtime baseline from the build brief) and Bash in a disposable copy of the source directory. No package installation, credentials or network access are needed. Leave the pause variable unset. The tests inject their own mock settings.

```bash
unset AGENTDESK_PAUSED
node --test tests/kill-switch.test.js tests/identity.test.js tests/holds.test.js tests/variants.test.js tests/workflow.test.js tests/parity.test.js
```

Check the failure count and inspect any mismatch. This subset checks pause behaviour, authority, holds, wording and export integrity. It cannot reproduce the private evaluation. 

## Inspect the workflow

- In an isolated n8n editor, import `workflow.json` from file. Leave it inactive. Check for automatic credential bindings and remove any before proceeding. Do not execute it.
- Follow Manual Trigger through Load Synthetic Batch to Evaluate Batch and Audit Result. Error paths end at Person Queue. The batch embeds the synthetic register and fixtures. The local engine reads `config/templates.json` for prepared wording. No external answer library is needed.
- Keep table, classifier and delivery nodes disabled and disconnected. Create no credentials. The optional Header Auth slot is unused. No external model result was measured.
- Inspect a routine own-slot lookup, an unknown request and a combined move and STOP in the local tests. Expect a limited draft, a referral and suppression respectively.

## Pause and recovery

Unset `AGENTDESK_PAUSED` or set it to `true`. Only the exact string `false` permits local processing when staff pause is clear. The pause tests check that business effects stop while protective suppression remains possible.

Leave delivery disconnected. Refer failures to the studio on-call owner. Reconcile any unsaved suppression before restart. Let stranded holds expire and request a fresh hold. A real deployment would require authenticated transport, durable storage and target tests rejecting a substituted contact, closed fee window, invalid token and paused action.
