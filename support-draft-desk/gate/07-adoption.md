# P7: Adoption and Capability Building

Build owner: the workflow maintainer
Dependency owner: the workflow maintainer
Flag owner: the made-up firm's office manager role
Change owner: the workflow maintainer
Night-time owner: the made-up firm's on-call owner for urgent jobs; the workflow maintainer for workflow failures
Adoption target promised: no

## Intended users

- **Primary user:** Rowan, the fictional office manager (and front-desk admin cover) at **Alderwick Plumbing & Heating** (a made-up UK domestic plumbing and heating firm with 5–30 staff).
- **Behaviour the build depends on:**
  1. Opening the internal review queue (`support_draft_queue`) during morning and afternoon inbox blocks.
  2. Checking the cited `[FAQ: F01]`–`[FAQ: F12]` draft (and verified booking slot for `F12`) against the customer's enquiry before copying/sending from the office email client.
  3. Handling `flag_human` items (refunds, quotes, complaints, unverified bookings, secrets, multi-topic questions) directly in the inbox.
  4. Flagging any outdated or missing FAQ answer to the change owner rather than working around broken templates silently.
- **No promised adoption percentage (`Adoption target promised: no`):** Logins, a demo walkthrough, or a training call are not proof of value. In a real install, adoption is tracked by the monthly count of queued drafts actually **used, edited, or rejected** by office staff.

## Known and unproven

Because this is a synthetic showcase build with no live trades-office staff to sit with and observe:

| Category | What is known (proven by build & evals) | What is unproven / missing (requires live user observation) |
|---|---|---|
| **Technical routing & safety** | `20/20` acceptance routes, `6/6` draft FAQ citations, `14/14` human-flag catches, `0` secret leaks, `0` unsafe promises, and 58.65 ms median Jev latency were observed on the contaminated synthetic regression set (`evidence/eval-results-run2.md`). | Real customer phrasing distribution across 100–200+ live emails (typos, regional slang, forwarded multi-message threads, voice-to-text transcripts). |
| **Daily workflow fit** | Each queued draft is one concise paragraph with an explicit `[FAQ: Fxx]` tag so review takes seconds rather than minutes. | Whether the office manager prefers reviewing drafts inside an n8n Data Table view, a shared inbox draft folder, or a Slack approval card during peak morning phone traffic. |
| **Library maintenance** | Updating `data/faq.json` and rebuilding `workflow.json` via `node scripts/build-workflow.js` takes one command and is verified by `node --test tests/`. | How frequently seasonal plumbing/heating answers (e.g. winter boiler service lead times) change in practice and whether staff report gaps promptly. |

## Main blocker

- **Main adoption blocker:** **Switching friction and reviewer trust during peak phone hours**—if the office manager has to copy drafts between separate tabs or distrusts whether a booking status was verified, they will revert to typing replies manually in the email client, or worse, rubber-stamp drafts without reading the customer's full email.
- **Design mitigation:**
  - Every draft carries an explicit `[FAQ: Fxx]` citation and, for `F12`, the exact `booking_ref`, `postcode`, `status`, and `"The booking record currently lists: [verbatim slot]"` clause so the reviewer can verify provenance at a glance in one line.
  - Anything uncertain, multi-topic (`E19`), or unverified (`E07`, `E08`, `E20`) is flagged as `flag_human` with a clear `reason` code (`booking_unverified:postcode_mismatch`, `code_veto:price`, etc.) so the reviewer never wastes time fixing a bad guess.

## Handover

### Named ownership roles

- **Build owner:** the workflow maintainer — owns workflow architecture, `lib/` source code, and test suite integrity.
- **Dependency owner:** the workflow maintainer — owns n8n node version compatibility (`2.48.8`), TypeSafe Jev (`jev-1.14.0`) API contract, and credential rotation.
- **Flag owner:** the made-up firm's office manager role — reviews queued drafts, flags bad routes or stale FAQ text, and is the sole customer-facing approver before any reply is sent outside the workflow.
- **Change owner:** the workflow maintainer — approves and deploys updates to `data/faq.json`, `config/thresholds.json`, and `workflow.json` after running `node --test tests/`.
- **Night-time owner:** the made-up firm's on-call owner for urgent jobs; the workflow maintainer for workflow failures.

### Handover package and follow-up cadence

1. **Runbook delivered:** [SETUP.md](SETUP.md) covers local test execution, n8n import, credential setup (`Jev (TypeSafe) Header Auth`), kill-switch operation (`DRAFTING_ENABLED` / `DRAFTING_EMERGENCY_STOP`), and the 3-step procedure for updating `data/faq.json`.
2. **Human gates preserved:** Customer-facing sending remains 100% manual outside the workflow (`Human gate before send: yes`), and operational booking table writes are absent (`data/bookings.json` is read-only).
3. **Included follow-up (per `the offer notes`):**
   - Up to 30 days of test-pack tuning after go-live until the agreed answer-key safety check passes at 100% with zero unattended sends.
   - On Premium/VIP retainers (monthly reporting of drafts used, edited, or rejected, plus library updates as new routine questions emerge).
