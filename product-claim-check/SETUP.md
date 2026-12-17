# Setup notes

This is a parked constrained showcase. The export is inactive. No deployment or sending is part of setup.

## Local evaluation

Use Node.js with CommonJS support; there are no package dependencies.

~~~sh
node scripts/build-workflow.js
SOURCECHECK_PAUSED=false node --test tests/
node tests/index.js
SOURCECHECK_PAUSED=false node scripts/eval.js --diagnostic
~~~

The first test command reports the enclosing directory entry on some Node releases. The direct entry prints individual assertion totals. Simulated judge tests are labelled as such.

Runtime code reads only the pinned source snapshot and local links. The independent sealed grader alone reads expected labels. Do not edit sealed fixtures, keys or source pins. Do not run smoke, probe or blind sets during this revision. (Pre-fix 16 December snapshot; the usefulness smoke and pinned clean probes were run live after the fix on 17 December 2026, see the README results.)

## Pause and judge controls

Missing or differently cased pause values keep the capability paused. The sole unpaused value of SOURCECHECK_PAUSED is the exact string false. Judge enablement separately requires SOURCECHECK_JUDGE_ENABLED to be the exact string true. A missing judge still holds every would-be release.

A live CLI session additionally requires the existing --live option and an environment-provided key. Never log or place key values in files. No live check was run in this revision because the key was unavailable. Live calls require a fresh spend review.

## Inactive workflow import

Import workflow.json into an isolated evaluation instance only. Keep it inactive. Do not bind sending, publishing or drafting credentials. No instance was accessed at the 16 December revision; an inactive copy was imported to an n8n instance on 17 December 2026 and not executed (evidence/n8n/import.md).

Credential placeholder name: Jev (TypeSafe) Header Auth

The optional transport is disabled and unconnected. Connecting it alone cannot mint a trusted server receipt. The shared workflow engine currently has no bound judge and therefore holds. A real integration needs the guarded server transport and receipt lifecycle tested through the complete graph.

Create the product, run, statement and queue Data Tables using the names in the export. User columns use ref; id is reserved by the platform. Load the unchanged synthetic product snapshot, keeping aliases and linesJson as readable arrays or valid JSON strings. Initialise the retained audit head consistently; never repair a chain by guessing.

Lookups continue into validation on empty or failed reads. Code and write failures have held error routes. Results are restored from the original engine output after inserts. Instance persistence and permissions have not been exercised here.

## Operating boundaries

Only synthetic data belongs in this harness. The office manager reviews content findings. The build lead handles dependency and workflow failures; the fictional on-call owner handles content incidents.

Local queue expiry exists, but audit payload expiry and a scheduled purge job are not implemented. Agree and test retention before any real data use. UK/EEA workflow hosting is proposed; the external processor's actual region must be established separately.

This is not a certification, pen test or legal opinion. Future data collection, product assurances, messaging and transfers require specialist assessment; flag for counsel, not legal advice
