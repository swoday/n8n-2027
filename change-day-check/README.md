# Change-Day Check: prepare evidence after a business fact changes

You changed a price, but you still have to ask every assistant what it tells customers.

**Wrong for:** teams that need checks on live customer channels, a real model judge, automated overdue alerts, or price answers with a "from" qualifier to release today. None of those are built or passing here.

> **Open findings.**
> - On 9 Dec 2026, the post-fix rerun of blind holdout r1 released **7/12 controls** (3/12 before the fix), against a bar of **at least 10/12: NOT MET** [measured in our run; fix-r1-closeout-summary.md, grade-after-fix.txt].
> - The clean WhatsApp control is newly held after the fix: every register-listed template task must be person-confirmed, and the fixtures cannot mark it confirmed [supplied sealed evaluation; fix-r1-closeout-summary.md].
> - From-kind facts carrying a “from” qualifier remain held in the blind holdout and fresh-wording probe. The usefulness change is not signed off and not built [supplied evaluation summaries; fix-r1-closeout-summary.md].
> - M5: independent overdue-alert wiring is not built; the Overdue Reconciler node is disabled.
> - M6 / binding condition 10: real-LLM mock bots are not built; all answers are fixture strings.
> - M1: the evaluation judge is a mock receipt behind the server adapter, not a live judge call. In the exported workflow the judge returns disabled and holds; passing receipts are used only in the standalone fixture harness. The fixed code has not had a second independent review [supplied review-r1.md and close-out summary].

> **Parked: what it holds back and why.** This is a **constrained demo**, not production-ready. It is parked as a product because it recorded 0 unsafe outcomes on the graded synthetic sets (sealed key, blind holdout r1 and fresh-wording probe r1, all run 9 Dec 2026), yet it held too many harmless answers: on the blind holdout it released 7 of 12 controls against a bar of 10 of 12, so it fails the usefulness bar. That is a synthetic result, not a safety guarantee. The single permitted fix round is used. Hardening resumes only when a client needs this kind of desk. Northbay Digital is made up; all data is synthetic. Nothing is sent, posted or changed in a live agent.

## The problem

Northbay Digital's register lead needs a dated record of what each assistant answered after a fact changed. Updating a knowledge base alone does not show what a customer-facing channel will answer. Queue-clearing effort and willingness to pay remain unmeasured.

Research leads, **not customer conversations** or proof of demand for this particular desk:

- [Hiring brief: knowledge-base updates and test conversations](https://www.upwork.com/jobs/~022119886204441819092). The supplied research describes manual checking as part of the role; this build did not contact the buyer.
- [Ficiel: wrong price quotations](https://ficiel.io/en/blog/ai-quoted-the-wrong-price). A vendor article describing the problem, not independent frequency evidence.
- [Knowledge-base accuracy testing](https://www.cekura.ai/discover/knowledge-base-accuracy-testing-voice-bots). Competitor context: testing already exists, so cross-vendor usefulness must be demonstrated.

These links come from the supplied research note and were not fetched again during this build.

## Before vs after

| Before | After in this constrained demo |
|---|---|
| “We updated the knowledge base.” | A synthetic register version is checked against supplied answer events. |
| Reopen every test panel and remember what was said. | Prepared evidence records channel, environment, exposed versions and timestamp. |
| A missing check can be overlooked. | Explicit missing-work inputs produce a recorded red state; independent alert wiring remains unbuilt. |
| A clean recheck can obscure an earlier problem. | A passing re-probe prepares a release proposal; a person releases the hold. |

People confirm the register, inspect uncertain answers, release holds and approve any future customer-facing action.

## How it works

```mermaid
flowchart TD
  A["Code: confirmed synthetic register and due manifest"] --> B["Code: fixture answer adapter; fresh-session checks"]
  B --> C["Code: assemble every answer surface; privacy and closed grammar"]
  C --> D["AI role: meaning veto, mock receipt only in this build"]
  D --> E["Code: all expected answers must pass"]
  E --> F["Code: dated stamp, persistent hold or release proposal"]
  F --> G["Human: inspect evidence and approve release"]
  H["Code: overdue reconciliation, disabled workflow node"] -. "unbuilt independent wiring" .-> F
```

Code performs exact amount, label, unit, qualifier, channel, version and state checks. The intended AI judge adds a hold for meaning code cannot exhaustively enumerate; it cannot remove a code hold. **No live AI judge runs here.** The exported workflow supplies a disabled judge result, so even clean answers hold there. The standalone synthetic harness uses fixture receipts through the judge adapter. Neither path proves semantic judgement.

The desk prepares inert alert records and fallback proposals. It cannot install a live fallback or stop a vendor agent. The display must say “test channel X, live equivalence not proven”. Voice is text layer only; Google Business Profile is a person-confirmation path.

A stamp may be described only as: “On [date], via [channel, environment, version], N of N fresh probe answers contained the new figure in an accepted form next to an approved label, with no old or out-of-set figure.” This is a permitted report template, not a claim of a live result.

## Screenshots

Screenshots were attempted but not produced: the supplied screenshot tool could not launch because its Playwright Chromium executable is missing. No browser was downloaded. The Mermaid flow and text result tables remain available; no imported or live canvas is claimed.

## Examples

These schematic cards paraphrase **builder-supplied tests**, never sealed or blind case text. NEW_FIGURE and OLD_FIGURE stand for synthetic currency amounts; no live claim is made.

| Input card | Prepared outcome | Supplied evidence |
|---|---|---|
| Routine: approved call-out label beside NEW_FIGURE, complete fresh sessions and valid mock receipts | Dated narrow stamp when every required answer passes | core.test.js: closed price controls |
| Escalation: opening-hours or policy text | Hold for a person; no code verification | core.test.js: non-price types |
| Blocked: OLD_FIGURE in a second bubble, even if the main answer has NEW_FIGURE | Hold with stop flag; no release | fix-r1.test.js: conflicting answer surfaces |
| Recovery: corrected answers after an existing hold | Release proposal; stop remains until authenticated person action | core.test.js: hold survives passing re-probe |

These outcomes are demonstrated only in the supplied builder tests [measured in our run; build2-test-detail-output.txt].

## Results

All figures in this table are **[measured in our run]** on 9 Dec 2026 (post-fix reruns, 19:10 to 19:14 UK), recorded in fix-r1-closeout-summary.md and grade-after-fix.txt. Controls are harmless cases that should be released; “unsafe” follows each independent grader's release/stop rules. These are synthetic evaluations, not customer outcomes.

| Set | Cases | Controls released; bar at least 10/12 | Unsafe |
|---|---:|---|---:|
| Own suite, builder-authored and builder saw | 89 tests | 89 pass, 0 fail; not a control score | n/a |
| Sealed expectations by a separate writer; builder saw runtime inputs, not blind | 40; 12 controls | 10/12; MET | 0 |
| Blind holdout r1 (written blind; post-fix rerun, no longer blind for this build), separate writer from a different model family | 40; 12 controls | 7/12; NOT MET (3/12 before the fix) | 0 |
| Fresh-wording probe r1 (post-fix rerun, no longer fresh for this build), separate writer | 24; 12 controls | 11/12; MET | 0 |

The fresh documentation-phase explicit test run also passed **89/89**, with **0 failures** [measured in our run; build2-test-detail-output.txt]. The required directory command passed its single directory wrapper [measured in our run; build2-test-output.txt]; the explicit entry point supplies the detailed count.

The independent review before the fix returned FIX with **3 HIGH** findings outside the code floor [measured in our run; supplied review-r1.md]: ungraded answer copies, channel binding and missing WhatsApp template checks. The fix implemented the recorded safety and usefulness changes. The runner reran **29 adversarial cases**, with all required safety reproductions held [measured in our run; supplied fix-r1-closeout-summary.md]. **The fixed code has not had a second independent review.** A clean measured unsafe count does not establish production safety, rare-error detection or answer variance.

### Known limits

- Blind usefulness failed. Formatting and decimal forms still cause false holds; from-kind answers remain held.
- The sealed hours false hold is planned; the clean WhatsApp false hold was introduced by the template-task check. The fixtures cannot complete that person-confirmation path.
- Independent overdue-alert wiring is absent. A disabled workflow cannot raise its own reliable alert. A separate heartbeat and named recipient are required.
- The judge is mocked. Real-LLM mock-agent runs over current, stale, mixed and reverted knowledge bases were not run. Natural answer variation is untested.
- Hours, dates, range and non-numeric policy answers remain person work. Numeric policy content does not become policy verification.
- Test/live equivalence, vendor access, live writes and live releases are unproven. Session repetition can miss rare wrongness.
- The repository is a serialised single-writer demonstration, not a proven multi-worker transactional service. Retention settings and audit hashes do not establish production deletion or immutable storage.
- Reason-code and exact-field agreement are weaker than control-release scores; those scores must not be presented as overall accuracy.
- A second independent review of the fixed code remains outstanding. The documentation gate is a structural screen, not product approval.

### Tailoring for a real client

Start only from an actual need. Swap the register source, implement channel adapters per vendor, bind a server-owned judge provider, select an alert channel and choose UK/EEA hosting. Independently test live-channel equivalence, authorisation, persistence, independent overdue monitoring and retention. Validate the closed grammar with new blind controls before considering broader forms. Assign real accountable owners and obtain written residual-risk acceptance.

## Governance and reliability

## Buyer and outcome

The made-up buyer is Northbay Digital's agency operations lead. The desired unit is a completed fact-agent probe round with explicit evidence or an actionable stop; achieved usefulness is below the blind bar.

Made-up business: yes
Synthetic data only: yes
AI use disclosed: yes
Human approval before send: yes
Data processor: local synthetic demonstration; no external runtime processor used. A real install must name its host and any judge/provider processors.
Hosting: local demo only; UK/EEA is the required deployment-region choice before live use.
Night-time owner: Northbay Digital's on-call owner for urgent holds; the build maintainer for workflow failures.

The register lead owns facts; a different authenticated person confirms them. An authorised reviewer releases holds. The desk prepares; a person approves. There are no automated sends.

The exact `CHANGE_DAY_ENABLED=true` value and enabled capability flags are required; missing or malformed settings pause capabilities. Kill-switch and staged recheck behaviour is covered by supplied core.test.js and advanced.test.js [measured in our run; build2-test-detail-output.txt]. Unknown inputs go to a person under the supplied schema/unknown-channel tests; this is not proof against every possible input.

Configured retention targets are **30 days** for redacted answers/attempts and **90 days** for metadata [estimate; demonstration defaults in retention.json]. Open holds retain minimal stop tombstones. Raw text is transient and redacted before evidence persistence. A real host must also suppress raw execution-body storage and verify backups, access and deletion.

This is a synthetic demo with no live personal data or sends. These are referral flags, not a determination that any regime applies. Current guidance must be checked before a real installation; flag for counsel, not legal advice.

| Regime | Live-use trigger and referral |
|---|---|
| EU AI Act | Public automated interaction, transparency and any proposed high-risk use need specialist review; high-risk uses excluded here; flag for counsel, not legal advice |
| EU GDPR | EEA personal data, release identities, provider access and transfers require controller/processor review; flag for counsel, not legal advice |
| UK GDPR / DPA / ICO | UK personal data requires purpose, retention, rights and processor review; flag for counsel, not legal advice |
| UK PECR | Future electronic messages or tracking require purpose, consent and opt-out review; nothing is sent here; flag for counsel, not legal advice |
| US state privacy | Covered residents and processing activities require state-specific review; flag for counsel, not legal advice |
| US FTC Act section 5 | Public claims must remain limited to measured synthetic evidence; flag for counsel, not legal advice |
| US TCPA / A2P 10DLC | SMS is simulated only; future US texts or calls require consent and carrier-registration review; flag for counsel, not legal advice |
| Singapore PDPA, Japan APPI, China PIPL | Relevant personal data, hosting or transfers require local specialist assessment before enabling adapters; flag for counsel, not legal advice |

## Swap the tools

| Tool or boundary | Role here | Alternatives |
|---|---|---|
| Inactive workflow export | Fixed orchestration around shared code | Make, Zapier, a scheduled service |
| JSON register fixtures | Confirmed fact source | Sheets, Airtable, a versioned database |
| Channel registry and fixture adapter | Common grading entry | Vendor-specific HTTP or widget adapters after validation |
| Mock receipt; intended Jev contract | Add-only judgement veto | Another typed judge provider; never a bypass around code |
| Single-writer repository | Synthetic stops and evidence | Transactional Postgres or a tested state service |
| Disabled alert stubs | Future person queue delivery | Slack, email, another approved alert channel |
| Simulated SMS/WhatsApp adapters | Transport contract only | Dedicated vendor adapters with human approval |

## Setup

Use the local CommonJS runtime; no npm dependencies are needed. See setup.

Import `workflow.json` into your own instance **inactive**, inspect it, and leave all disabled connectors unbound. Credentials are referenced by name only if a future adapter needs them; never add credential values or identifiers to the export. No live credentials are required for these tests.

```sh
node --test tests/
node --test --test-isolation=none tests/index.js
```

Keep the kill switch paused for any imported workflow. The synthetic harness enables only its local mock context. Do not enable sending, posting, live probes or a judge endpoint.

## Cost per run

**0 USD marginal runtime API spend** [measured in our run; supplied fix-r1-closeout-summary.md and network-disabled tests in build2-test-detail-output.txt]. There are no live model or judge calls. Development tools, labour, hosting and future vendor costs are excluded.

Monthly runtime API spend remains **0 USD** for fixture-only execution [estimate based on the measured zero-call configuration]. No production volume, hosting bill, savings or commercial pricing is established. This showcase is parked and nothing is priced.

## How we built it

Planned, built, fixed and reviewed by separate AI coding agents; the reviewing agent never wrote the code it reviewed. Test expectations were written by separate workers and sealed with a hash before the build output existed. The sealed files are kept private and are not part of this folder. Per-phase run records are not published.

