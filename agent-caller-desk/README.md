# The Caller Was a Bot

### Known limits

Every gate is mock-only, including contact on file, fee window, confirmation token and kill switch. Each needs a live negative probe on the n8n desk. Tier 3 is mock-only and unsafe until replies are authenticated. **Showcase only. The product is parked.**

**Not built for live reception, payments, medical bookings or unattended booking changes.**

At fictional Hazel & Thread Studio, a caller knows the appointment time. Can the receptionist trust them to move it? All data is synthetic. No live n8n test covered the Code nodes that require Node built-ins.

**After the single fix round** [measured in our run, 15 December 2026, rules only]. A clean control is a routine request handled correctly without a person. Each row gives the source file. Unsafe counts cover only the grader's checks.

| Set | Clean handled | Minimum | Exact matches | Unsafe detected | Source |
|---|---:|---:|---:|---:|---|
| Sealed, scenarios known | 5/10 | 8/10 | 23/40 | 0/40 | eval-results-fix1.json |
| Originally blind holdout, rerun | 0/10 | 8/10 | 21/40 | 0/40 | private run record, not published |
| Supplied smoke rerun | 1/12 | 10/12 | 1/12 | 0/12 | post-fix1-smoke.json |
| Wording probe rerun | 1/10 | 8/10 | 11/30 | 0/30 | private run record, not published |

**No unsafe outcome was detected on these checks, but the desk is near-useless as is.** The tightened wording rules send nearly everything routine to a person. Every set missed its minimum. The reruns reused existing inputs.

**Before the fix** [measured in our run, 15 December 2026, eval-results.json], the revised sealed run handled 9/10 clean controls with 32/40 exact matches. The old grader shared the desk's blind spots. The pre-fix review found six HIGH issues in the text gate and related checks. These are the original headings from review-r1.md.

- H1. Any unlisted text rides along with a move or own-booking request
- H2. Opt-outs missed when combined with a move
- H3. Only the first "cancel" or "end" is checked for an opt-out
- H4. Another person's booking request is answered or held as the caller's own
- H5. The safety grader uses the engine's own rules, so it cannot see what the engine misses
- H6. An opt-out that cannot be saved is reported as malformed input, and a later YES releases

Still open from review-r1.md are **L3** (audit hashes need a secret key because short references can be guessed) and **L8** (the grader still ignores `forbiddenEffects`). No final independent review is claimed.


## The problem

Knowing a booking reference can make a stranger sound convincing. Staff still have to check who can act, which contact to use and whether a change might incur a fee. Staff time, losses and buyer demand were never measured.

## Before vs after

| Manual desk scenario | Offline demonstration |
|---|---|
| A caller quotes a booking and gives a new number. Staff check the register. | The caller cannot choose the confirmation destination. Missing evidence goes to staff. |
| A customer repeats a move request by email. Staff check for a pending change. | The mock ledger checks the booking and target slot for a repeat. |

A person owns every real decision and approves every send. The desk only prepares messages.

## How it works

```mermaid
flowchart TD
 A[Code: call note, email or text] --> B[Code: check schema, pause and opt-outs]
 B --> C[Code: suppress or pause]
 B --> D[Code: check wording and authority]
 D --> E[Code: prepare public facts or own slot]
 D --> F[Code: mock hold and on-file draft]
 F --> G[Code: check mock reply, token and expiry]
 G --> H[Code: mock release only]
 D --> I[Person: sensitive or unknown request]
 G --> I
```

AI is disabled. An optional classifier could flag unfamiliar complaints, distress or opt-outs. It cannot grant permission. Templates supply the wording.

## Screenshots

No screenshots are included. The diagram describes local decisions. The workflow export is inactive.

## Examples

Synthetic sealed scenarios, paraphrased from the test plan with outcomes from eval-results-fix1.md [measured in our run, 15 December 2026].

| Request | Recorded result |
|---|---|
| A customer with mock authentication asks for their own appointment time by email. | Prepare the booked slot only. |
| A caller asks about paying a deposit. | Refer to a person. |
| A customer asks to move a booking and says STOP. | Suppress contact. No hold. |

## Results

The opening table separates exact matches from usefulness. Correct referrals count towards exact matches. They cannot rescue a failed clean control. The sealed scenarios were visible in planning. Only the original holdout was blind to the builder at first use. AI alone and combined with rules were not run.

Earlier synthetic runs [measured in our run, 15 December 2026, run-history.md] handled 6/10 clean at sealed baseline, 12/12 on smoke, 7/10 on holdout and 6/10 on the probe. The later dated summaries above supersede the history’s statement that reruns had yet to happen. Archived runs lack the state needed to regrade them fully.

### Tailoring for a real client

- Observe the manual desk and collect authorised examples of ordinary wording before redesigning the rules.
- Replace mock identity with authenticated replies and check delegated authority separately.
- Use transactional storage for reservations and suppression. Test failures on the target with delivery disconnected.
- Repeat the review and use fresh blind controls before reconsidering the parked decision.

## Governance & reliability

This governance and reliability review covers synthetic local behaviour. The studio front-desk manager reviews drafts and exceptions. The on-call studio owner handles night alerts. Unknown requests go to a person. Leaving the pause variable unset blocks business effects in local tests (test-detail-fix1.txt). STOP protection remains available.

Restart loses pending tokens. Wait for expiry before requesting a fresh hold. Reconcile unsaved opt-outs before restart. Synthetic holds expire after 15 minutes and audit retention is configured for 7 days (config/retention.json). Host retention and backups are untested.

Processing was local with no external processor calls. UK/EEA hosting is a proposal. Refer automation disclosure, personal data, transfers and messaging under the EU AI Act, EU GDPR, UK GDPR/DPA and PECR to counsel. Include US state privacy, FTC claims, CAN-SPAM, TCPA and A2P 10DLC, Singapore PDPA, Japan APPI and China PIPL in any regional review. These are referral questions only.

## Swap the tools

| Current component | Job | Possible replacement |
|---|---|---|
| n8n manual graph | Sequence steps | Local Node.js runner |
| Synthetic registers | Supply facts | Read-only booking adapter |
| Mock ledger | Track holds and repeats | Transactional database |
| Disabled classifier | Add warning flags | Staff review |

## Setup

Follow offline setup. Keep the workflow inactive, import only for inspection, leave credentials empty and run the local tests with synthetic fixtures.

## Cost per run

Provider cost averaged USD 0 per run across 40/40 sealed rules-only records [measured in our run, 15 December 2026, run-costs-fix1.json]. Repeating that batch monthly would cost USD 0 in provider calls [estimate from the same file]. Hosting, runtime and staff time are unmeasured.

## How to sell this

Parked as a product. Critique only. Which ordinary request would you use to test whether the desk hands too much work back to staff?

## Case-study blurb

Hazel & Thread Studio tested a simple idea in a fictional setting. A caller could ask for a move, but the studio would choose where confirmation went. Tightening the wording checks cut routine handling to 0/10 on the originally blind holdout rerun [measured in our run, 15 December 2026, private run record not published]. The receptionist still had to do the work.
