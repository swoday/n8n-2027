# P3: Context, Workflow and Reliability

Retries: yes
Fallbacks: yes
Logging: yes
Default unrecognised: human
Night-time owner: Fenwick Plumbing on-call owner for urgent jobs; the workflow maintainer for workflow failures.

## Code vs model line

Code handles schema, coverage, status, time windows, hashes, digest observation cursor, strict pause, fixed approval and route selection. No models are used: every decision has a binary or enumerated answer. All unknown decisions enter the human lane, never a healthy default.

## Context inventory

Config is the source of truth for approved labels/windows/template approval. Execution feed is authoritative for metadata and activation; it carries no business payload into storage. Watchdog snapshots are the history/cursor source. The environment alone controls alert pause. Independent state owns last ping and external pause. No prompts or conversation memory exist. The harness alone supplies an artificial clock; the generated schedule uses current time.

## Scenarios and lanes

System lane: complete fresh successes and quiet windows → digest only. System finding plus human action: error, overdue success, no success, deactivation → approved preparation. Safe state: pause → suppression while recording/checking in. Human lane: malformed config, incomplete feed, unapproved template, both routes dead or storage error → operations record. External system lane: independent missed-ping timing → preparation using separate pause control.

## Failure plan

Reusable adapter utility: five-second timeout, initial attempt plus two retries at most for network, 429 or 5xx; bounded Retry-After; no auth/schema retries. The fixture ping timeout is simulated, not a live timeout. Live HTTP skeletons are disabled and do not perform that orchestration yet. Errors never copy upstream exception text. Code/storage failures go to a sanitised human-queue record, best-effort storage and stub check-in. Read State uses regular-error output with alwaysOutputData to handle an absent seed safely. Commit comes after history and digest writes; append-only tables need grouping by ref on crash replay and serial execution. No built-in node retryOnFail is enabled. A stopped instance relies on an outside monitor, not its own error route.
