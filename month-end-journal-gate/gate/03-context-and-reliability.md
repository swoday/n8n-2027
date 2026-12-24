# P3: Context, Workflow and Reliability

Retries: yes
Retry type: manual only. A person corrects the record and reruns it as a new version. There are no automatic retries.
Fallbacks: yes
Logging: yes
Default unrecognised: human
Night-time owner: fictional on-call Finance Controller; client must assign before trial

## Code vs model line

Code makes fixed comparisons. No model, prompts, retrieval or model memory. Prose holds for a person.

## Context inventory

Synthetic journal and decision_at, separate supplied chart of accounts, calendar, backup metadata, sign-offs, seen register and pinned policy. No live lookup. Every example person and business is fictional. Policy comes only from the Loader's first item.

## Scenarios and lanes

READY_FOR_CONTROLLER_POST means every pinned check passed on supplied data; a controller decides. HOLD_CLOSE_REVIEW means a person must resolve the reasons. A later signal cannot erase a hold. The supplied seen register is not updated. Repeated clean journals can both be READY. Zero Loader items produce no hold card; use one journal per run.

## Failure plan

No automatic retries are implemented. A person may correct evidence and explicitly rerun a new version. The Retries field says yes because this manual rerun path is defined, not because anything retries by itself.

Fallbacks route throws to Failure Hold and Output, or Last Resort Hold if Output fails. Logging uses demo receipts with unkeyed digests, unchecked stored links and only the newest 200 rows. Last Resort Hold has no receipt and collapses a failed batch to one unattributed hold.

Recorded manual n8n tests on 24 December 2026: 16 intended results of 16 runs, 1 clean READY of 1 and 15 holds of 15. Failure Hold pass-through on the error path was checked only by the final review's simulation, which held. Hangs, n8n aborts and pass-through of Output or Last Resort Hold were not tested. Add external supervision, empty-run checks and controller-owned alerts before a trial. Alert delivery is not built.
