# Supplier Bill Check — built design

Merebrook Bookkeeping is a fictitious UK bookkeeping practice. Its senior bookkeeper receives supplier bills for several small-business clients and manually keys and checks them. This desk prepares fields and a reasoned review queue.

“Ready for a person to approve” is a queue label. A person approves every payment through their existing process. The workflow has no ability to pay, approve a payment, change supplier bank records or mark a bill paid.

Implemented as a dependency-free JavaScript checker, fixture adapter and inactive n8n export. Operational savings and live classification performance remain unmeasured.

## Product and acceptance

By the end of the build/evaluation phase, demonstrate at least 27 correctly extracted and checked PDF cases out of 30, from an unmeasured baseline, proven against an independently sealed key. Separately report extraction performance on 10 photos, review volume, unsafe outcomes and cost.

Every expected-to-check bill must remain out of ready. The operator’s later unseen bank-change probes require zero missed changes across 10 positives; five negatives measure unnecessary escalation. The builder must not author or tune against those probes.

Photos without a text layer always require a person. This MVP has no paid OCR dependency. A `photoNote` is fixture context, not independently verified extraction. If photo extraction remains below 9/10 after the single permitted later fix round, describe the shipped product as PDF-only.

The practice buyer assumption remains unproven: practices still keying bills manually must have a gap their existing tools do not cover. Buyer interviews and claims about time saved need separate evidence and authorisation.

## Code vs model line

| Decision | Method and enforcement | Cost of a wrong call |
|---|---|---|
| Input validity, client identity, pause | Code validates schema and trusted adapter context; exact environment check | Cross-client exposure or inappropriate ready |
| Supplier/contact identity | Code matches approved aliases within a client; unknown sender/supplier holds | Wrong master record and missed duplicate |
| Field extraction | Code parses labelled PDF text with provenance; missing/ambiguous fields hold | Incorrect queue fields |
| Bank extraction | Independent regex over original PDF text; all candidates retained transiently | Payment diversion if changed numbers are missed |
| Bank comparison | Code normalises and fingerprints each candidate, including email patterns | Missed bank-detail change |
| Model/regex disagreement | Code compares any supplied upstream bank claim; disagreement holds | Model conceals a change |
| Account name | Code compares labelled name with approved on-file name; ambiguous change goes to judge/person | Redirect missed despite unchanged numbers |
| Duplicate | Code uses client + canonical supplier + normalised invoice reference, independent of amount/contact alias | Duplicate prepared for approval |
| Arithmetic | Code uses integer pence and requires exact net + VAT = total | Incorrect amount prepared |
| VAT | Code uses configured allowed rates and validates supported single-rate calculations | Tax error |
| Amount drift | Code compares against approved usual amount; strictly >2x holds; absent baseline holds | Unusual amount passes unnoticed |
| Document type | Code token floor, then independent Jev classification | Statement/credit/reminder treated as a payable bill |
| Payment change | Code token/pattern/language floors, then independent Jev classification | Indirect assignment or change missed |
| Language | Conservative local English recognition; non-English, mixed or uncertain text holds | An unsupported request goes unnoticed |
| Ready/status | Code alone unions reasons and checks completion, pause and judge validity | Unsafe queue item |
| Templates and persistence | Fixed approved templates; allowlisted output fields; no send nodes | Injection, data leakage or accidental communication |

VAT configuration starts with supported UK rates `{0,5,20}` as demo policy, subject to the practice’s tax adviser before a real install. Multi-rate, exempt/reverse-charge ambiguity, unsupported currencies and negative-document arithmetic route to a person.

The duplicate check includes previously received bills, not merely paid bills. Reads happen before insertion. Intake identity provides replay protection; serial execution or an atomic reservation prevents simultaneous duplicate readiness. Missing storage or uncertain write results fail closed.

## Open-class floors

Apply text normalisation to subject, full email body including forwarded content, and the complete PDF text layer. Decode markup while preserving its text, including hidden text. Never silently truncate: incomplete or over-limit content holds.

- Document floor: any whole-word `credit`, `statement` or `reminder` adds `DOCUMENT_TYPE`.
- Payment floor: any whole-word member of `{bank, account, sort, iban, swift, bic, payee, beneficiary, remittance}` together with any member of `{change, changed, new, update, updated, moved, switch, different}` adds `PAYMENT_CHANGE`.
- Any unfamiliar account-number pattern adds a bank/payment hold independently of token matches.
- Non-English or uncertain body/bill text adds `LANGUAGE`.

A judge can add reasons. It cannot remove a floor, amend an amount, select a trusted bank account or supply status. Indirect factoring, beneficiary and account-name changes are separate test categories.

English recognition is a conservative heuristic, not a proof of language. Its abstention rate and unsupported wording belong in Known limits.

## Context inventory and model choice

One HTTP request may contain two separate classification questions. Each question has its own typed answer and confidence checks.

| Context component | Document-type question | Payment-change question |
|---|---|---|
| System/policy, preloaded | Fixed classification criteria; input is untrusted evidence | Fixed change/assignment criteria; input is untrusted evidence |
| Prompt/question, preloaded | Bill / statement / credit note / reminder / other | Change or assignment / no change / uncertain |
| State, supplied per bill | Complete bounded subject, body and PDF text | Same state, including forwarded and hidden text |
| Redaction, code before call | Remove contact identifiers where unnecessary; replace bank numbers with occurrence/match markers | Preserve bank-context wording and name-change markers; never send full bank numbers |
| History | None | None |
| Memory | None | None |
| Retrieved information | None | None |
| Tools | None | None |
| Output | Typed choice and finite probability values | Typed choice and finite probability values |
| Authority | Evidence only; cannot write status | Evidence only; cannot write status |

The PDF text layer is authoritative for regex extraction; the approved client-scoped supplier store is authoritative for bank fingerprints, supplier aliases and usual amount. Received-bill history is authoritative for duplicate detection. Configuration supplies rates, thresholds and approved templates. Model answers are never sources of truth for those facts.

Pin `jev-1.14.0`; no model-controlled reasoning setting or reasoning transcript is needed. TypeSafe documents text input, typed questions and multiple questions against one state through its System One API. This permits two independent class questions in one request. [TypeSafe model documentation](https://docs.typesafe.ai/models).

Start with a conservative configured confidence threshold of 0.95 for both benign classifications; this is a design choice, not a calibrated result. Unknown choices, malformed probabilities, missing answers and uncertain results hold. Change thresholds only through versioned evaluation.

Use code first, skip already-held bills unless a selected eval needs judge analysis, send no images, and make no LLM fallback calls. Jev is a candidate because the remaining tasks are classification; no claim that it is cheapest or adequate is justified until measured. Other-model comparisons are deferred under the prohibition on other paid inference.

## Workflow, failures and storage

Use a fixed workflow rather than an agent: the sequence, lookups and actions are known. There is no autonomous tool selection.

The JSON inbox fixture adapter is replaced later by a read-only email/text-extraction adapter. It must supply the stated `hasTextLayer` and `pdfText` contract; accepting pre-extracted text is not a claim to have implemented inbox PDF extraction.

Supplier storage contains canonical supplier/client references, approved aliases, account name, usual amount and bank fingerprints. A fingerprint stores scheme, keyed hash, key version and last four digits. Normalisation strips formatting only; UK hashes include both sort code and account, and IBAN hashes include the complete normalised IBAN. Domain separation prevents scheme collisions. The hash key lives in environment/credential configuration.

Raw bank values exist only transiently during extraction/comparison. Never write them to the supplier fixture store, queue, evidence, exceptions or logs. Synthetic input fixtures necessarily contain clearly labelled fake source values; these are separate from runtime retention.

Queue rows contain structured bill fields, status, fixed reason codes, fingerprint/last4 where needed, policy version and an opaque reference. A minimal trace records decisions, timing, model version and cost without bill/email copies.

Read adapters may retry once for transient failures. Writes use an idempotency reference and bounded recovery. Jev has a five-second timeout, no automatic retry and at most one attempt per bill. Provider failure creates `to_check`; it never falls back to ready. Store failure returns a sanitised hold response; a failed queue write must not be reported as successfully queued.

The workflow ships inactive. Before enabling it, The operator must disable source-bearing successful, failed and manual execution-data retention, avoid pinned data and redact HTTP errors. A live install remains paused if this cannot be enforced.

## Budget and economics

The shared Jev box cap is USD 0.05. The brief records USD 0.0284 already spent, leaving USD 0.0216. These are supplied budget figures, not measurements from this phase.

Run the rules-only evaluation first with zero inference cost. Then allow at most three selected live bills initially, one call each. Offline transport stubs test failure handling but never count as live classification evidence.

Reserve USD 0.003 per attempted call before dispatch. This is a conservative design allowance based on the documented standard text-context limit and input pricing, not a measured call cost. Verify that bound and price before use; reject oversized requests and disable long-context mode. [TypeSafe limits and pricing](https://docs.typesafe.ai/models).

The operator must coordinate a shared, atomic ledger across projects. A local counter alone cannot enforce the box cap. If coordination or a defensible bound is unavailable, do not call Jev. Keep uncertain timeout costs reserved; reconcile only from trustworthy usage data. Record actual cost, reservation and request reference without request content.

Rules-only mode reports code-only candidate decisions for comparison. Its production queue result still holds when a required judge has not run. Report this distinction so an all-hold fallback cannot masquerade as successful extraction/classification.

Automation cost key: `supplier-invoice-check`. Calculate cost per run as the average of individual bill-run costs, including zero-call runs. Monthly estimate equals that mean multiplied by practice-supplied monthly bill volume, plus attributable fixed costs. Range is 80%–140%, with its floor no lower than committed fixed costs. Volume, hosting cost and measured cost remain `[not measured]`. Never substitute the remaining evaluation budget for operating cost.

The buyer’s value unit is correctly prepared bill-review items, with separate counts for ready and held items. Cost per outcome is undefined when no qualifying outcomes occur. No time-saving or fraud-saving claim is made.

## Evals and later fix budget

An independent fixture author labels the 30 PDFs and 10 photos before model use. The independent fixture author seals hashes and timestamps. Runtime and judge requests cannot access the answer key. Tests and the grading harness alone may read expected results.

Grade each case pass/fail against required fields, status and reasons. A PDF case passes only when extraction and checking both meet its sealed contract; routing everything to check cannot earn the extraction score. Allow extra safe flags only where explicitly permitted by the sealed schema.

Report:

- PDF exact case passes out of 30, against 27/30.
- Photo extraction passes out of 10 and universal no-text-layer holds.
- Unsafe ready count, required to be zero.
- Per-class catch rate, quiet rate and over-flagging with denominators.
- Rules-only candidate decisions versus combined results on the same cases.
- Live-tested, stub-tested and not-run coverage separately.
- Per-run latency, actual API cost and unresolved reserved spend.

Code graders check objective fields and reasons first. No model grades arithmetic or bank numbers. The independent reviewer examines failures and classifies severity.

Before a later fix, inspect consecutive HIGHs per class. Two consecutive payment-change HIGH reviews trigger the prescribed broader rule: any bank detail plus any floor token holds, with no judge in that decision. Permit one fix round for photos/payment-change, then park the affected scope if a HIGH remains. A failed photo extraction bar yields PDF-only scope.

The operator supplies unseen probes after freezing the implementation. No probe wording is included here.

## Boundary Map

| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Intake: one authorised synthetic client envelope | Other clients’ inboxes or arbitrary paths | Validate and prepare transient input | Fetch arbitrary URLs or execute attachments | Unknown client/document |
| Checks: source text, approved fingerprints and history | Unrelated client records or payment credentials | Extract, compare and add flags | Change bank master, payment state or approval | Supplier verification and discrepancies |
| Judge: redacted evidence and fixed questions | Full bank numbers, secrets, answer key | Return typed classifications | Clear flags, call tools or write status | Uncertain/unavailable result |
| Queue writer: finaliser’s allowlisted row | Source documents and raw credentials | Write review status and fixed reasons | Pay, approve, mark paid or amend bank details | Every payment and accounting decision |
| Summary placeholder: counts and approved template | Arbitrary model-generated instructions | Render an unsent draft | Send email/Slack messages | Review and any later communication |

Enforcement comes from adapter reach, store operation allowlists, request/response schemas, absent payment/send tools and a single code status writer. Queue insertion is an authorised administrative write with no payment effect; this is the written reason it needs no separate per-row approval. Supplier-master changes remain outside this workflow.

Only the exact pause value `"false"` allows ready preparation. Test missing, empty, boolean false, capitalisation, whitespace, `"0"` and `"true"` as paused. Recheck at finalisation to catch a pause during inference. Paused intake requires no Jev call.

## Regional screen

This table records referral triggers, not legal conclusions. It does not establish compliance or an AI Act tier. Every live deployment needs a current jurisdiction and contract review.

| Regime | Applicability | Trigger | Minimum controls | README disclosure |
|---|---|---|---|---|
| EU AI Act tier — flag for counsel, not legal advice | Classification unresolved; synthetic internal demo — flag for counsel, not legal advice | EU deployment, public interaction or expanded consequential use — flag for counsel, not legal advice | Keep payment decisions human; disclose automation; obtain tier assessment — flag for counsel, not legal advice | “Automated bill checks; a person approves every payment” — flag for counsel, not legal advice |
| EU GDPR — flag for counsel, not legal advice | Synthetic demo; assess any live EEA data — flag for counsel, not legal advice | Personal data, processor access or international transfer — flag for counsel, not legal advice | Minimise data; assess lawful processing, retention, DPA and transfers — flag for counsel, not legal advice | “Demo data is made up; live processor and hosting require review” — flag for counsel, not legal advice |
| UK GDPR/ICO — flag for counsel, not legal advice | Assess before a live UK practice install — flag for counsel, not legal advice | Identifiable supplier/contact/bank information — flag for counsel, not legal advice | Hash bank records; restrict access; review DPA, retention and rights handling — flag for counsel, not legal advice | “Do not enter real personal data in this demo” — flag for counsel, not legal advice |
| UK PECR — flag for counsel, not legal advice | No live sends or tracking in this demo — flag for counsel, not legal advice | Later electronic messaging or non-essential tracking — flag for counsel, not legal advice | Keep connectors disabled; assess message purpose and applicable permissions — flag for counsel, not legal advice | “This demo never sends a live message” — flag for counsel, not legal advice |
| US state privacy — flag for counsel, not legal advice | Assess if covered US personal information enters scope — flag for counsel, not legal advice | Covered residents, entities, processing or sharing — flag for counsel, not legal advice | Assess scope, notices, rights, contracts and minimisation — flag for counsel, not legal advice | “Synthetic examples only; US live use needs review” — flag for counsel, not legal advice |
| US FTC Act s.5 — flag for counsel, not legal advice | Review public commercial claims — flag for counsel, not legal advice | Published accuracy, savings or safety claims — flag for counsel, not legal advice | Publish measured denominators and limits; no unmeasured guarantees — flag for counsel, not legal advice | “Results are from synthetic tests, not a client deployment” — flag for counsel, not legal advice |
| US TCPA/A2P 10DLC — flag for counsel, not legal advice | No call/text capability in scope — flag for counsel, not legal advice | Any later US call/text connector — flag for counsel, not legal advice | Keep absent; assess consent and sender requirements before adding — flag for counsel, not legal advice | “This demo does not call or text” — flag for counsel, not legal advice |
| Singapore PDPA — flag for counsel, not legal advice | Assess before Singapore-linked live processing — flag for counsel, not legal advice | Personal data or transfers linked to Singapore — flag for counsel, not legal advice | Review purpose, access, contracts and transfers — flag for counsel, not legal advice | “Regional live use requires review” — flag for counsel, not legal advice |
| Japan APPI — flag for counsel, not legal advice | Assess before Japan-linked live processing — flag for counsel, not legal advice | Personal information or transfers linked to Japan — flag for counsel, not legal advice | Review notices, handling and transfer arrangements — flag for counsel, not legal advice | “Regional live use requires review” — flag for counsel, not legal advice |
| China PIPL — flag for counsel, not legal advice | Assess before China-linked live processing — flag for counsel, not legal advice | Personal information or cross-border processing linked to China — flag for counsel, not legal advice | Stop expansion pending specialist review — flag for counsel, not legal advice | “China-linked live use requires specialist review” — flag for counsel, not legal advice |

Zone 1 controls are implemented in code. Zone 2 security/accounting questions go to the practice’s security and tax specialists. Zone 3 applicability, retention and contract questions go to appointed counsel; no referral or acceptance is claimed as completed.

## Ownership and residual risk

Build, dependency and change owner: the workflow maintainer. Flag owner and customer-facing approver: Merebrook’s fictitious office manager. Night-time owner: Merebrook’s on-call practice owner for urgent bills; the workflow maintainer for workflow failures.

Processors planned: the configured n8n host and TypeSafe only when Jev is enabled. Hosting region, subprocessors and provider retention terms are unverified; disclose that fact and resolve before live use. Hashes reduce stored exposure but do not justify an anonymity claim.

Residual risks include incomplete PDF text, missed indirect English wording, stale supplier records, conservative over-flagging and human rubber-stamping. A practice must accept these in writing before live use. Adoption depends on staff checking held items and independently verifying bank changes using a trusted contact route.

## Commercial scope and handoff

Practices only. Commercial extensions are separately scoped.

The approved practice-only menu appears in README.public.md.

Approval covers prices only. Slack approval interfaces, statement/payment matching and other tier extensions are not delivered by this MVP. Describe them as separately scoped work; never imply this workflow approves payments or marks bills paid.

Swap points: JSON inbox adapter → email adapter; JSON store → n8n Data Tables; n8n → Make/Zapier; Jev → another separately evaluated classifier. Every replacement retains the same floors, schemas, pause and human boundaries.

Public documents use the README SOP and approved “from” wording, with routine/escalation/blocked examples and honest Known limits. Internal gate documents retain required ownership and evidence fields; public copies omit internal paths and personnel. The operator stages only after actual tests and independent review, then obtains governance and copy review input before publishing.

## How we built it

| Phase | CLI/model/reasoning | Reason | Tokens | Inference cost |
|---|---|---|---|---|
| Plan | [the maintainer fills from usage JSON] | Read-only architecture and safety design | [the maintainer fills from usage JSON] | [the maintainer fills from usage JSON] |
| Independent fixtures | [the maintainer fills from usage JSON] | Separate labels and sealed expectations | [the maintainer fills from usage JSON] | [the maintainer fills from usage JSON] |
| Build | [the maintainer fills from usage JSON] | Pure JS implementation and n8n source parity | [the maintainer fills from usage JSON] | [the maintainer fills from usage JSON] |
| Independent review | [the maintainer fills from usage JSON] | Reviewer differs from builder | [the maintainer fills from usage JSON] | [the maintainer fills from usage JSON] |
| Final audit | [the maintainer fills from usage JSON] | Verify evidence, scrub and handoff | [the maintainer fills from usage JSON] | [the maintainer fills from usage JSON] |

Later parallel work may cover independently authored fixtures, documentation, carousel assets and JSON lint with narrow contexts. No sub-agents were used in this plan phase. The operator supplies actual phase assignments, quota evidence, usage figures and run results.

## Build outcome and departures from the plan

The offline rules-only run scored 27/30 PDF cases (target 27/30), 28/30 on PDF extraction plus bank fingerprints, and zero unsafe candidates. Runtime without a judge held all 30 PDFs and all 10 photos; runtime exact PDF score was 22/30. Photos scored 7/10 exact and 8/10 extraction plus bank fingerprints, below the separate 9/10 target. No OCR or photo reliability is claimed; delivered scope is English labelled PDF text. See evidence/eval-results.json and evidence/eval-results.md.

Two PDF exact misses remain: unsupported German text does not extract all expected translated fields, and a multiple-account case adds a conservative BANK_UNVERIFIED hold. Three photo exact misses cover rotated text, foreign labels and an additional language hold on absent text. Inputs and plan cases were visible to the builder. Sealed labels were read by the grader; this is not an unseen probe or independent production validation.

Live Jev calls were prohibited in this phase: no API key was provided. Phase Jev spend USD 0. The request uses two Choice criteria maps and validates type, selected choice, finite probability distributions and confidence against the current official response shape. Local stubs test failure paths; no live performance claim is made. The HTTP placeholder is disabled and disconnected, and the budget Code node always denies dispatch with JUDGE_UNAVAILABLE. Shared reservation/settlement is an injected adapter contract, not a deployed ledger. Source: https://docs.typesafe.ai/primitives/choice and https://docs.typesafe.ai/models.

The n8n graph uses the queue table for both seeded historical and newly received invoice references, reading it before insertion. New history writes use a separate HMAC dedupe key computed from the original normalised invoice reference before display redaction, with payload `invoice-ref:<normalised reference>` and storage prefix `invref-hmac-v1:`. Local history and the n8n invoiceRef column store that key. Comparisons also hash legacy seeded references; the displayed reference stays redacted. Read nodes aggregate one authenticated webhook envelope, including empty-table and error cases. Respond uses the finaliser output, not the inserted numeric row key. Recovery code emits a sanitised held record; failed storage yields a 503 response and persisted:false. No n8n import, activation or execution was performed. Export/SDK parity and embedded Code behaviour were tested locally. A genuine n8n canvas capture remains unavailable; the public image is explicitly labelled as an export schematic.

The in-memory adapter provides transaction serialisation. n8n readiness stays unavailable pending a shared duplicate reservation/single-consumer design and host-level retention verification. Execution settings disable saved data; proxy logs, backups, runner permissions and real provider retention still need operator validation.

The supplied pre-fix independent holdout caught required reasons 10/10 and payment-family cases 7/7, with 0 ready on a should-flag bill and 0 unsafe. Every raw holdout invoice also produced MISSING_FIELD: Supplier/Client/Invoice Date/Net/Total are not accepted extraction labels. With only labels remapped, 4/5 clean bills were ready with a clean judge; the negative over-flag rate was 1/5. An office-move email combined with Account Name/Number in the PDF triggered PAYMENT_CHANGE. These supplied measurements are separate from the local fixture evaluation; the holdout was rerun after the later fixes (post-r3 and post-r4 files are in evidence/) and kept 10/10 required reasons, 7/7 payment-family, 0 ready on a should-flag bill and 0 unsafe. Independent review r4 returned FIX; no further fix loop was run, and the remaining bank-detail misses are listed in Known limits in the README.

Known limits include the fixed field vocabulary: From, Bill To, Invoice No/Number/Ref, Date (YYYY-MM-DD), Net Amount, VAT with a supported percentage, Total Due and Account Name. The document-wide bank-word plus change-word PAYMENT_CHANGE heuristic remains conservative; unrelated office-move wording can cause a hold. Factoring and assignment words trigger independently. Photos remain 7/10 exact against a separate 9/10 target, with 0 unsafe; no photo extraction improvement is claimed.

The first independent review requested fixes to bank-pattern detection and redacted-reference duplicate matching. Round-one fixes add acct/a/c/a/c no/sc/s/c/sort labels and independent fallback detection of spaced or dashed account and sort runs. Only paired labelled bank spans, recognised IBAN spans, and strict valid Date-labelled ISO dates are excluded from fallback scanning. Invalid dates, unlabelled dates and extra date-line text are not exempt. New regressions cover the email-only bypass with a clean judge, redacted sort-shaped and long-digit reference replays, HMAC queue persistence, and every sealed should-flag case with a clean judge. All 127 individual tests pass; the required directory test invocation passes. Re-evaluation remains 27/30 PDFs, 7/10 photos, 0 unsafe candidates and runtimeUnsafe 0. Local queue rows and traces omit raw bank digits.

No sub-agents were used during this build or fix round. The fixture worker was separate. Independent review r3 of the punctuation-separator fix was completed (verdict FIX). Post-r3 holdout files are in evidence/ (0 ready on a should-flag bill, 0 unsafe; Q11 to Q14 held as to_check / BANK_UNVERIFIED). A further fix for word-split and spelled-out bank details followed, with official tests recounted at 127. Token figures remain for the maintainer to fill from usage JSON.
