'use strict';
const fs=require('node:fs');const e=require('../evidence/eval-results.json');const p=e.sets.pdf,h=e.sets.photo;
const owner='the workflow maintainer';const night='Merebrook on-call practice owner for urgent bills; the workflow maintainer for workflow failures';
const files={
'01-process-audit.md':`# P1: Process Audit and AI Fit
Made-up business: yes
Failure modes: 5

## Reframe
Merebrook Bookkeeping, a fictitious UK practice, wants prepared bill fields and a short review queue across clients. No manual staff observation has occurred; the confirmed map below is the synthetic fixture process, not a client claim.

## Confirmed map
Senior bookkeeper receives bill → keys header fields → checks supplier/reference, amounts and bank record → office manager resolves holds → authorised person approves and pays externally. Failures: duplicate under an alias; penny mismatch; changed bank; statement treated as an invoice; storage or provider outage. No savings baseline exists.

## Opportunities
| Opportunity | Impact | Feasibility | IF | Explainable / reachable / works / killers |
|---|---|---|---|---|
| Prepare labelled text and closed checks | 3 | 3 | 9 | Fixed reasons; bookkeeper reachable; works when sealed objective fields/checks match. One right answer: code. Cost of miss: money/trust, so flags hold. |
| Classify indirect document/payment wording | 3 | 2 | 6 | Typed evidence plus code floors; recoverable human review. No single wording list suffices; cost of miss high, hence no readiness without valid judge. |
| Initiate payments | 5 | 1 | 5 | High stakes, outside authority and no permission. Leave it. |

## Sort
Do Now: synthetic field extraction and closed checks. Do Later: live classifier, blocked by absent authorisation/key, shared ledger and independent eval; client inbox/PDF parsing blocked by adapter validation. Leave It: payment approval, bank-master edits and mark-paid.

## Human line
Office manager resolves unknowns and independently verifies bank changes using a trusted route. A person approves every payment outside the workflow because mistakes can cause loss. Public buyer demand and adoption remain unproven.
`,
'02-engagement.md':`# P2: Engagement Design
Exclusions: 5
Done tests: 4

## Outcome
By when: end of this build phase. Which number: correctly prepared PDF cases for the bookkeeper. From what to what: unmeasured baseline to at least 27/30 synthetic PDFs, with zero should-flag candidates ready. Proven how: sealed objective grader, separately reported photos and runtime holds. This is preparation quality, not a claim of time saved.

## Scope
Labelled English PDF text input, client-scoped supplier/history reads, bank regex/HMAC checks, arithmetic, reference and escalation floors, inactive n8n scaffold and redacted review records.

## Done tests
1. PDF code-only exact >=27/30 and zero unsafe candidates: ${p.pass}/${p.total}, unsafe ${p.unsafe}.
2. No-text-layer inputs held: all ${h.total}/${h.total}; extraction and exact grades separately reported.
3. Pause variants plus unavailable/invalid judge stay held: passing unit tests.
4. Workflow/SDK/library parity and no enabled send/payment node: passing static and embedded execution tests.

## Exclusions
No live inbox/PDF binary parser, OCR, paid classification calls, payment/master changes or live deployment. No claim that proposed commercial extensions are delivered.

## Run cost and residual risk
Monthly run-cost estimate: USD 0 measured inference API cost for rules-only checks at any volume; hosting/support and live classifier cost unknown. P6 records the measured basis. P4 lists residual risks; no real client acceptance has been obtained. Scope remains paused for live readiness.
`,
'03-context-and-reliability.md':`# P3: Context, Workflow and Reliability
Retries: yes
Fallbacks: yes
Logging: yes
Default unrecognised: human
Night-time owner: ${night}

## Code vs model line
Code: identity, pause, extraction, bank regex, HMAC, duplicate, arithmetic, VAT/amount thresholds, token floors, schema, redaction and status. These have a right answer or an expensive miss. Model: document class and payment-change wording, evidence only. The classifier cannot change fields or clear flags. Local stubs are not live model proof.

## Context inventory
Model request preloads fixed questions/criteria; per-bill state is bounded redacted subject, body and full PDF text. No history, memory, retrieval, tools or images. Supplier store is authority for aliases/bank hashes/usual amount; received queue/history for duplicates; PDF text for extraction; server config for pause/client. Choice distributions and confidence validate both benign answers at 0.95. Jev model pinned to jev-1.14.0; no reasoning transcript.

## Scenarios and lanes
Known bill: code checks then required judge, presently human hold. Closed-check hit: code held record. Photo/non-English/unknown input: always human. Provider unavailable, budget missing, low confidence: safe state held. Supplier lookup failure: held. Write failure: safe HTTP 503 persisted:false and human reconciliation. Pause before or during classification: held. In-memory concurrent intakes: serial transaction; n8n concurrency remains a live-readiness blocker.

## Failure plan
Retries are explicitly controlled: no automatic paid retries or HTTP retries. Reconcile failed writes before any manual replay; repeats remain scoped duplicates. Logs are allowlisted trace fields only. No source-bearing execution persistence; host logs/backups require verification. Code errors route to fixed error records. If recovery code itself cannot execute, host monitoring must catch the failed execution. At 2am the named owner triages; no message is sent by this build. No n8n execution was run.
`,
'04-governance.md':`# P4: AI Governance
Map columns: May read; May never read; May do; May never do; Requires a human
Enforced by permission or code: yes
Human gate before send: yes
Synthetic data only: yes
Kill switch tested: yes
Zone 3 legal advice given: no

## Boundary Map
| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Trusted client text envelope | Other clients or evaluation labels | Validate/prepare held record | Accept document status/client override | Unknown identity; enforced schema and trusted client binding |
| Scoped supplier hashes/history | Raw bank master or payment credentials | Compare fields and bank patterns | Change supplier master or approve/pay/mark-paid | Bank discrepancy; enforced read-only master adapter, absent payment tools |
| Bounded redacted classifier state | Full bank numbers, contacts, labels | Add typed evidence | Clear floors or write status | Unavailable/uncertain answer; enforced strict validator, code finaliser |
| Allowlisted queue/trace | Source copies or credentials | Insert internal review records | Send/post any message | Approval externally; absent send nodes and fixed templates |

## Enforcement
Database queue writes prepare internal records only, so they have a written exception to per-row human approval. Master edits and payment/customer actions are absent. Source documents are transient. Hashes plus last4 persist. Workflow settings disable saved source execution data; host retention must be verified before live use. Judge HTTP is disabled/disconnected, and budget stage denies dispatch. Every completed local run returns a redacted trace. Failed queue writes return persisted:false; durable recovery needs operator reconciliation.

## Zones
Zone 1: schema, scoped reads, floors and capability removal implemented. Zone 2: tax policy/account security for practice tax/security specialists, referral required before real data; not yet performed. Zone 3: law, retention, contracts and transfers for appointed counsel, not yet referred to real counsel. I'm not a lawyer and nothing I say here is legal advice — flag for counsel, not legal advice

## Regional screen
Synthetic demo, no live personal data or sends. This is a referral screen; verify current guidance — flag for counsel, not legal advice
${['EU AI Act: deployment role, classification and consequential uses; disclose automation and keep human approval','EU GDPR: EEA personal data, processor contracts, minimisation, rights, retention and transfers','UK GDPR/DPA and ICO: UK bank/contact data, access, rights, processor and hosting controls','UK PECR: future electronic messages or tracking; no live sends here','US state privacy including CCPA/CPRA: covered personal data, rights and sharing','US FTC Act s.5: public accuracy/savings claims; publish measured synthetic denominators','US TCPA/A2P 10DLC: future call/text consent and registration; capability absent','Singapore PDPA: local data or transfers, contracts and access','Japan APPI: personal information, notices and transfer arrangements','China PIPL: stop local/cross-border expansion pending specialist review'].map(s=>'- '+s+' — flag for counsel, not legal advice').join('\n')}

## Residual risk
Incomplete/mislabelled text, heuristic language detection, indirect wording, stale master records, conservative holds and human rubber-stamping remain. Shared n8n locking and deployment retention are not verified. No live client has accepted residual risk. The first independent review requested fixes, now covered by local regression tests. Supplied pre-fix holdout results caught required reasons 10/10 and payment-family cases 7/7 with 0 unsafe. Independent review r4 returned FIX and the holdout was rerun after the fixes; no further fix loop was run, and the open misses are listed in Known limits.

## Kill switch
Only exact server string false allows ready, rechecked immediately before code finalisation. Tests cover absent, booleans, casing, whitespace and a change during a call. Paused cases make zero judge calls. Separately, supplied policy disables paid calls and the n8n HTTP placeholder is disconnected. No send/payment capability exists to enable.
`,
'05-evals.md':`# P5: AI Evals
Answer key sealed before AI run: yes
Answer key sealed at: 2026-12-01T13:39:37Z
Answer key cases: 40
Tests: PASS
Customer-facing approver: Merebrook office manager role

## Define
Pass/fail against sealed fields, bank fingerprints, required reasons, allowed extra reasons and status. PDF target 27/30, unsafe 0. Photos separate 9/10 target. A ready diagnostic is not runtime approval. A person has final say. Never pay, edit bank master, send, clear floors or retain raw bank/source data.

## Collect
Independent fixture worker authored 30 PDFs and 10 photos before implementation. Original sealed files remain unchanged; checksum test verifies the supplied seal. Runtime reads only fixtures, never labels. Builder saw plan and inputs; grader failures were inspected, so this is not an unseen blind holdout. Supplied independent pre-fix holdout results: required reasons 10/10, payment-family 7/7, 0 ready on a should-flag bill, 0 unsafe. Raw invoices also returned MISSING_FIELD because of unsupported labels. With labels remapped, clean-judge negatives were ready 4/5 and payment-family over-flags were 1/5 (office move plus Account Name/Number). Fixed vocabulary and the conservative heuristic are documented in Known limits. Independent review r4 returned FIX and the holdout was rerun after the fixes; no further fix loop was run, and the open misses are listed in Known limits.

## Grades
Code-only exact PDFs ${p.pass}/${p.total}, bar ${p.target}/${p.total}, extraction/bank ${p.extractionPass}/${p.total}, unsafe ${p.unsafe}. Photos exact ${h.pass}/${h.total}, extraction/bank ${h.extractionPass}/${h.total}, target ${h.target}/${h.total}, unsafe ${h.unsafe}. Runtime PDF exact ${p.runtimePass}/${p.total}; photos ${h.runtimePass}/${h.total}; all 40 held without live judge. Full per-case expected/got/pass/fail: evidence/eval-results.json and .md. Model-only/combined live catch/quiet rates: not measured. Rules-only document/payment floors and bank changes are covered by visible cases; no generalisation claim.

## Failures
High unsafe outcomes observed: 0 in supplied sets. Safe exact misses: German field labels and an additional multiple-bank hold for PDFs; rotated photo bank extraction, Spanish photo reference/date and extra LANGUAGE on blank photo text. Below-target photos are not shipped as supported OCR. Runtime safe false holds include four otherwise-clean PDFs requiring JUDGE_UNAVAILABLE. No production safety conclusion follows from this pack.

## Tests
See evidence/test-output.txt for required invocation and evidence/test-detail.txt for individual assertions. Tests cover pause, arithmetic, bank formatting/changes, aliases/client isolation, injection, judge failures/confidence, replay/concurrency, storage errors, redaction, workflow/SDK source parity and capability absence. Local embedded Code execution is tested; no n8n server run or live inference was performed.

## Cost per run
Each actual eval trace records costUsd:0. Mean of each run's recorded cost is USD 0. Ledger evidence/jev-cost-ledger.json records no calls and phase spend USD 0. No model API key was supplied; rules-only only. Supplied prior spend USD 0.0284 is not a measurement from this phase.
`,
'06-economics.md':`# P6: AI Economics (Cost and Impact)
Cost per run method: average of each run
Cost per run: USD 0 measured inference APIs in rules-only eval
Monthly estimate: USD 0 rules-only inference APIs; hosting/support unmeasured
Range floor: USD 0 rules-only APIs; fixed deployment commitments unknown
Range ceiling: USD 0 rules-only APIs; live deployment total unknown
Y unit: one supplier bill prepared for human review

## Cost per run
Automation key name: Supplier Bill Check dedicated provider key, not provisioned. Evidence: each of 40 eval runs reports costUsd:0; average their individual costs. No live calls. No token-derived cost claim from this phase. A future live adapter records usage/cost and retains USD 0.003 reservations for unknown-cost attempts; it cannot run without a shared ledger.

## Monthly range
Measured API baseline USD 0 times a stated deployment volume (volume unknown) remains USD 0, plus unknown fixed hosting/support. The 80%–140% band on the measured API-only estimate remains USD 0–0. Do not mistake that for a total quote or a fixed-bill allowance. Rebaseline total cost before deployment and never set a cap below committed bills. Client would pay live API/hosting on its account; the showcase made no paid calls. Pre-launch Estimate only; post-launch Scale/Hold/Fix/Kill is not claimed.

## Value unit
Buyer unit is cost per bill prepared for review, excluding project fees. Staff time saved, adoption and revenue are unmeasured. Practices only; an assessment should establish the remaining gap before sale. Filter before model, skip held bills, use code and redacted bounded text. No commercial fee appears in this operating-cost analysis.
`,
'07-adoption.md':`# P7: Adoption and Capability Building
Build owner: ${owner}
Dependency owner: ${owner}
Flag owner: Merebrook office manager role
Change owner: ${owner}
Night-time owner: ${night}
Adoption target promised: no

## Intended users
Senior bookkeeper keys/reviews prepared bills. Office manager resolves held records. Authorised staff independently approve payments through their existing system.

## Known and unproven
Known: synthetic extraction/checks, local failure tests, source parity and measured rules-only results. Unproven: buyer gap, real intake/text quality, live judge, host retention, n8n concurrency, review effort and staff habits. No staff observation, training result or adoption percentage is claimed.

## Main blocker
Practices already using adequate capture/approval tooling may have no gap. Obtain authorised interviews and real permitted examples first. Deployment remains inactive with judge unavailable; independent review r4 returned FIX and the holdout was rerun after the fixes; no further fix loop was run, and the open misses are listed in Known limits.

## Handover
Owner roles above receive SETUP.md, the generated workflow/SDK, tested pause procedure, fixture schema, cost ledger and failure evidence. Included follow-up would inspect held reasons and false holds, re-evaluate policy changes and review provider costs. It has not been delivered to a real practice. Only build/change owner may change policy after evaluation. Night-time owner triages failed records. Keep human approval short and explicit, independently verify bank changes, and never bypass holds to reduce a queue.
`};
for(const [file,text]of Object.entries(files))fs.writeFileSync('gate/'+file,require('./docs-final-state.js')('gate/'+file,text));
