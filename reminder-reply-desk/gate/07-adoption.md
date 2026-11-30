# P7: Adoption and Capability Building

Build owner: the workflow maintainer
Dependency owner: the workflow maintainer
Flag owner: the made-up salon's front-desk manager
Change owner: the workflow maintainer
Night-time owner: the made-up salon's owner for urgent client messages; the workflow maintainer for workflow failures
Adoption target promised: no

## Intended users

The made-up Fernhill Hair Studio's front-desk manager uses the priority queue, reviews drafts, checks availability and reconciles local proposals against the booking system. The salon owner covers urgent client messages. The behaviour the system depends on is timely human queue review and explicit approval of customer-facing text. No trained or participating real staff are claimed.

## Known and unproven

Known from the supplied specification: the workflow is non-clinical, uses synthetic data, computes fixed reminders and produces local proposals/drafts. It has no live sending or database integration in this scope. Build tests and evaluation results are evidenced separately, not assumed here.

Assumed: the front desk can work the queue manually, inspect a snapshot's freshness and reach the workflow maintainer for urgent issues. Unproven: staff response times, accessibility in daily use, calendar freshness, approval discipline, adequate night cover, actual volume and fewer empty chairs. No salon visit or live workflow observation occurred. Demo attendance, logins and training completion would not prove value.

## Main blocker

A real pilot needs observed manual workflow and acceptance of ownership, followed by provider/calendar approval, current legal/processor/hosting review, live Jev and independent blind evidence, and written residual-risk acceptance. The technical demo cannot establish whether staff will consistently resolve an urgent queue or refill a released slot.

## Handover

The workflow maintainer owns code, pinned Node/provider dependencies, configuration, thresholds, pause/recovery, test evidence and changes. The front-desk manager flags ambiguity, stale availability and missed queue work, approves customer-facing items and accepts residual risk in writing before a real pilot. The salon owner owns urgent client follow-up; the workflow maintainer owns failure response. These are assigned roles in a made-up business, not completed service arrangements.

Proposed follow-up includes a walkthrough of manual fallback and pause, review of queue failures and opt-outs, reconciliation of appointment outcomes, dependency/provider checks and an evidence-led threshold review using fresh fixtures. Frequency and live response cover must be agreed during pilot planning. Keep human gates for every customer-facing item and any future external database action. Measure the buyer's appointment outcome; promise no adoption percentage.
