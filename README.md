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
