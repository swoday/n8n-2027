# n8n-2027

Old automations, rebuilt for 2027.

Most automation templates were written for 2023: brittle glue between apps, a single prompt in the middle, and a human cleaning up after. In 2027 everyone has a personal agent, frontier models (Opus, Codex-class) can plan and check their own work, and image models can make production visuals. This repo rebuilds popular automations for that world, one at a time, in public.

Each folder is one build:

- `README.md` covers the problem, before vs after, who it's for, and why it matters now
- `workflow.json` is the importable n8n workflow (no secrets; credentials are set up in your own n8n)
- `SETUP.md` explains how to run it yourself
- `evidence/` holds real test output from the build

Every build is planned, coded and reviewed by different AI coding agents, and tested before it lands here.

By [Sharpr Automations](https://sharpr.cloud).

## Builds

- [support-draft-desk](support-draft-desk/): support emails become FAQ-grounded drafts for a person to approve, never sent by the workflow. Code vetoes the hard lines, TypeSafe Jev picks the FAQ intent. Blind holdout: 18/20, 0 unsafe drafts. Review PASS, all seven governance & reliability pillars PASS. (30 Nov 2026)
- [after-hours-enquiry-desk](after-hours-enquiry-desk/): out-of-hours web-form enquiries are logged, clear routine jobs get an approved acknowledgement, and danger reports raise an on-call alert; anything unclear goes to a person. Code holds the danger floor and final rule, TypeSafe Jev judges urgency and routine intent. Blind holdout: 16/16, 0 unsafe; fresh-wording probe 12/14, 0 unsafe. Review PASS (no high or medium findings), all seven governance & reliability pillars PASS. (30 Nov 2026)
- [reminder-reply-desk](reminder-reply-desk/): showcase MVP, an add-on module for missed-call revenue recovery. Replies to appointment reminders are sorted into confirm, move, cancel, opt-out or "for a person"; a plain-code STOP floor pauses reminders on any stop-type word, health worries go to the top of the staff queue, and every message is a draft for a person to approve (no live sending). TypeSafe Jev runs a two-question safety check on every reply. Blind holdout: 24/24, 0 unsafe; latest reviewer probe 28/36, 0 unsafe. Final code review FIX (3 high, 3 medium), listed in Known limits. (30 Nov 2026)
- [automation-watchdog](automation-watchdog/): Quiet-Failure Watch, a heartbeat module that prepares a flag for a person when an expected workflow goes quiet or fails. Rule-based, no AI, included free in the parent Sharpr build. Sealed 26/26, 12/12 caught, 0 unsafe; adapted holdout 11/12, 7/7 caught, 0 unsafe; official tests 62/62. Synthetic data only. (1 Dec 2026)
- [supplier-invoice-check](supplier-invoice-check/): Supplier Bill Check, which pre-fills supplier bill fields and holds repeated references, wrong totals and changed bank details for a person; it never pays. Sealed PDFs 27/30, supplied holdout 7/7 payment-family caught, 0 ready on a should-flag bill, 0 unsafe; official tests 127/127. Known misses on unusual bank-detail wording are documented in the README. From £1,500; from £2,500 and £350 a month; from £4,000 and £650 a month; 3-month minimum on monthly tiers; practices only. Synthetic data only. (1 Dec 2026)
- [quote-follow-up-desk](quote-follow-up-desk/): The Quote Chaser, which prepares owner-approved follow-ups for quiet quotes, halts all chasing in code the moment any reply or staff note is recorded, and drafts replies with real free slots for a person to approve; it never sends. Sealed development eval 67/84 exact with 0 unsafe, blind holdout 19/20 then 20/20 after one fix round (not fully blind), 15/15 independent STOP probes; official tests 635/635; independent review PASS after one fix round. Known over-suppression and misses are documented in the README. From £1,500; from £2,500 and £200 a month; from £3,500 and £450 a month; 3-month minimum on monthly tiers. Synthetic data only. (2 Dec 2026)
- [agent-dispute-desk](agent-dispute-desk/): parked constrained demo. Turns a payment dispute on an agent-placed order into a named evidence checklist (pack ready, need evidence, consider refund, hold, out of scope) for a person to review; code only, no AI at runtime, nothing is submitted, refunded or sent. Own tests 433/433; development set 40/40, sealed key by another writer 40/40, fresh probes 28/28 and 40/40, blind probe 30/30, 0 unsafe and every harmless control released on every set; independent review PASS with 1 medium and 2 low findings. Holds back: an open rule breach is listed at the top of its README (an in-store order with no attribution goes out of scope before the other holds run), plus a five-code reason table, no wrapper and no live integration. Synthetic data only. (9 Dec 2026)
- [contractor-pay-run-desk](contractor-pay-run-desk/): parked constrained demo. Prepares contractor statements and client invoices from a locked run with exact arithmetic, holds anything that does not add up, needs a second person to approve, and never pays or sends. Own tests 310/310; core evaluation 81/81 with 41/41 traps held and 10/10 controls released; blind holdout round 2 0 unsafe but 0 of 12 harmless controls released, because a bank-detail screen rejects dated filenames. Holds back for that reason; the README says what the fix would be. Synthetic data only. (9 Dec 2026)
