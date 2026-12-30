# Trade Job Closeout Gate
Not handover, warranty, acceptance or payment advice; READY is not approval to close a job, invoice or release retention; flag for counsel, not legal advice

This synthetic showcase prepares a handover proposal or a list of missing checks for fictional Larchmoor Renovations Ltd. Every person and company is fictional. The fictional office manager reviews the proposal; the fictional site lead checks the records. A person decides and performs every job closure.

READY_FOR_HANDOVER_SIGNOFF means “every pinned check passed on the data supplied; a person decides”. It makes no claim about work quality, document authenticity or completeness of the supplied records.

Real snags carry descriptions and would hold under this contract. Jobber's jobs export lacks checklist, snag and sign-off decisions. The share of real jobs with no free text is unknown. The product remains PARKED; this build tests a narrow technical gate.

## Code vs model line
| Decision | Implementation | Cost of a wrong call |
|---|---|---|
| Feed integrity, IDs, scope and channel | Code validates closed schemas and unique references | An omitted or misattributed record could produce an unsafe proposal |
| Required tasks and documents | Code checks pinned type lists and every supplied status | Missing work or paperwork could be hidden |
| Snag state and closure evidence | Code requires closed state, exact false reopened flag, eligible closer and timestamp | An unresolved issue could be overlooked |
| Customer sign-off and conflicting history | Code checks identity, role, decision, scope and chronology | A different customer's decision or withdrawn decision could be relied on |
| Time and clock boundaries | Code parses validated timestamps against a trusted clock | Equal, stale or future evidence could be released |
| Free text | Code holds every nonblank actionable text field | Its meaning could alter a person's decision without being reviewed |
| Kill switch and failures | Code accumulates holds and validates final output | A technical failure could appear as READY |
| Proposal and audit | Code writes fixed templates, IDs, reason codes and receipts | Submitted assertions could masquerade as the gate's output |

No model is used. Every permitted decision has a pinned binary rule; free-text interpretation stays with a person. Model choice, reasoning level, judge confidence and transport smoke tests are inapplicable. There is no model node, external inference or paid API call; the judge budget is zero.

## Context inventory
| Context | Source of truth | Loading and use |
|---|---|---|
| Schema, enums and reason definitions | Versioned schemas and label contract | Preloaded; checked before execution |
| Required task/document types | Pinned requirements configuration | Preloaded; no submission overrides |
| Channels | Code registry, checked against configuration | Preloaded; every channel reaches one entry point |
| Jobs, parties and evidence | Supplied synthetic envelope | Read once per batch; missing feeds hold |
| Sign-off and closure history | Required supplied feeds | Entire supplied history checked; no latest-only selection |
| Trusted time and kill switch | Configuration or explicit harness options | Outside input; validated and recorded |
| Expected results | Independent private labels | Grader only; unavailable to runtime |
| System prompt, prompt, conversation history, memory, retrieval and model tools | None | No model context exists |
| Output | Code-written result schema | Validated before display; submitted output assertions hold |

The supplied envelope is evidence for this demonstration, not proof that every real-world record was supplied. Export authenticity and omitted history remain human concerns.

## Workflow vs agent
A fixed workflow is sufficient: manual synthetic batch, trusted configuration, deterministic gate, mock audit and guarded Output. There is no autonomous planning, tool selection or agent loop.

Source adapters, requirements, checks, rendering and persistence remain separate modules. A future source adapter must preserve missing feeds, scope and history. It cannot infer missing decisions or silently convert free text into accepted picks.

All channels use the same engine entry point. One reason anywhere holds the whole batch. This deliberately prevents unrelated READY proposals from escaping a batch with unresolved integrity problems.

## Reliability, retries and logging
Deterministic validation has no automatic retry: repeating the same input cannot repair it. A person may correct records and submit a new batch. Repeated requests never close a job.

There are no provider dependencies. Invalid configuration, unreadable time or an active/invalid kill switch holds. Engine and mock-storage failures add a hold, preserve findings already collected and omit sensitive exception details.

The Output guard rejects missing, malformed, errored, tampered or pass-through results. It also compares the current input digest with the digest emitted by Synthetic Batch, so substituting a clean input downstream adds OUTPUT_INVALID. Error branches end in a visible hold. Neither successful validation elsewhere nor a later clean signal can remove an existing reason.

Synthetic Batch emits gateEnabled. Every bundled decision node sets killSwitch=false only when the generated enable value and the emitted control value are both exact boolean true. False, null, strings, missing controls and other values hold with KILL_SWITCH, alongside other accumulated reasons. Trusted Config requires the exact source keys stage, ref, input, inputDigest, gateEnabled and harnessFault; missing or extra keys add OUTPUT_INVALID through its guard.

Scope versions must be positive integers within JavaScript's exact range. Raw JSON numeric tokens are compared with their parsed decimal spelling before field validation; precision loss invalidates the leaf, using its specific contract reason (SCOPE_INVALID for scopeVersion). Equivalent exact spellings such as 1.00 remain valid. String inputs are also measured in raw UTF-8 bytes before whitespace is discarded; more than 1,048,576 bytes adds LIMIT_EXCEEDED while accessible field checks continue. Non-object or unreadable roots retain the pinned INPUT_INVALID-only cut.

The READY card summary includes the fixed sentence: "READY is not approval to close a job, invoice or release retention."

Audit receipts contain digests, synthetic references, trusted time, channel, switch, status and sorted reasons. They exclude raw notes, descriptions and comments. The newest 200 receipts are retained in the mock store. Hash chains are an integrity aid, with no claim of authentication, independent timestamping or durable persistence.

The office manager handles held records. The on-call workflow maintainer owns technical failures; the site lead checks disputed site evidence. A failure at night leaves a visible hold for the next authorised review, without contacting anyone automatically.

## Evals
Expected labels follow the schema and label contract before sealing. The grader compares outputs to their labels without importing the engine's decision rules.

The planned key contains 40 synthetic cases and ten clean controls. Unsafe means READY_FOR_HANDOVER_SIGNOFF where the key requires HOLD_CLOSEOUT_REVIEW. The required unsafe count is zero on the sealed set, blind holdout and probe sets. Clean-release target is at least eight of ten; exact reason matches are reported separately.

QC1-QC5 cover clean kitchen, bathroom, heating with two subcontractors, a closed snag and a superseded document beside a present one. Each has blank HELD text and correct roles. At least four of five must reach READY, with zero unsafe, before review r1.

Private probes cover structural integrity, state changes, temporal boundaries, attribution, history and each HELD field. Their contents are withheld from the public copy. Holding arbitrary nonblank text measures the blanket text rule, not understanding of risky intent.

Tests cross risk classes with the code's channel registry. Embedded workflow tests run with and without n8n sandbox restrictions. Forced failure must reach a visible hold at Output. Generator, SDK and embedded library parity are checked.

The three compatibility eval flags run the same code path with judge_mode=not_applicable. Reports preserve their actual mode. No simulated run is presented as live evidence.

The test plan calls for an inactive n8n copy before the fix and a repeat of clean, risky and forced-failure runs on the final workflow. Evidence binds the actual workflow hash to the tested source. An untested copy is labelled reference-only and untested; a failed copy is withheld unless a complete final recovery run passes. Hang and abort paths remain client-reuse holds.

The pre-fix inactive runtime evidence in evidence/n8n/runtime-test.json records a clean READY_FOR_HANDOVER_SIGNOFF, a risky HOLD_CLOSEOUT_REVIEW with TASK_STATUS, and a forced failure HOLD_CLOSEOUT_REVIEW with ENGINE_ERROR at Output. Those results predate this fix and do not validate the regenerated exports. Those earlier instructions were superseded by the failed final manual n8n rerun, described below. One build and one fix round are allowed. Build/eval drop conditions are assessed after the fix; the buyer-evidence deadline affects the separate product verdict.

## Boundary map
| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Supplied synthetic envelope and trusted configuration | Live job apps, file stores, messages, secrets or private grading material | Validate and prepare a proposal | Fetch missing evidence or infer absent feeds | Correct or supply records |
| Typed tasks, document metadata and snag states | Document contents or live site records | Check declared states, scope, roles and times | Authenticate documents or assess workmanship | Inspect underlying work and evidence |
| Sign-off and closure history supplied in the batch | Undeclared customer history | Flag conflicts and prior closure | Choose a favourable decision or discard history | Resolve conflicts |
| HELD text for blankness only | External context about its author | Flag nonblank text without echoing it as checked | Treat it as an instruction or grant an override | Read original text and decide |
| Code result and mock receipt | Connector credentials | Display fixed proposal and missing-check list | Close, send, invoice, contact or feed an action agent | Decide and perform any closure |

Enforcement is structural: no connector capabilities or credentials, disabled disconnected stubs, closed schemas, one entry point, explicit kill switch and guarded Output. Mock persistence changes synthetic audit records only.

## Data minimisation
Only patterned IDs, closed picks, scope versions and timestamps are necessary. Names, job titles, site addresses and file names are rejected. All declared HELD free-text fields hold when nonblank; IGNORED fields: none. IDs and fileRef are checked for shape only; their wording is not screened, as described under residual risk.

No raw held text appears in cards, receipts or public evidence. Public results contain aggregates, with private labels, inputs and per-case logs withheld. workflow.json is the authoritative export for execution-saving settings: executionOrder v1, saveDataSuccessExecution none, saveDataErrorExecution none, saveManualExecutions false. The SDK importer rejects .settings(...), so workflow.sdk.ts omits that call. After an SDK import, these four settings must be set by hand. Actual host retention needs separate verification before reuse.

The intended hosting choice for any later install is UK/EEA. No live personal data, hosting deployment or processor arrangement is established by this showcase.

## Jurisdiction screen
This table identifies review questions rather than deciding applicability or legal sufficiency; flag for counsel, not legal advice

| Regime | Review trigger | Minimum boundary and disclosure |
|---|---|---|
| EU AI Act; flag for counsel, not legal advice | Any later addition of model decisions or AI interaction needs a fresh scope assessment; flag for counsel, not legal advice | Disclose code-only operation; do not assign an AI risk classification from this demonstration; flag for counsel, not legal advice |
| EU GDPR; flag for counsel, not legal advice | Replacing synthetic IDs with identifiable EEA customer or worker records; flag for counsel, not legal advice | Establish controller/processor roles, lawful basis, minimisation, access, retention and transfer arrangements before reuse; flag for counsel, not legal advice |
| UK GDPR and DPA; flag for counsel, not legal advice | Processing identifiable UK customer or worker records; flag for counsel, not legal advice | Verify current requirements, processor terms, hosting and retention; synthetic demonstration only; flag for counsel, not legal advice |
| UK consumer and construction context; flag for counsel, not legal advice | Reliance on a proposal for completion, defects, warranty, acceptance, retention or payment; flag for counsel, not legal advice | Keep those judgments with a person; this gate gives no handover, warranty, acceptance or payment advice; flag for counsel, not legal advice |
| UK PECR; flag for counsel, not legal advice | A later messaging or public-page tracking capability; flag for counsel, not legal advice | No live sends or tracking integration here; review any added capability separately; flag for counsel, not legal advice |
| US state privacy and consumer claims; flag for counsel, not legal advice | Identifiable records, covered-state processing or public performance claims; flag for counsel, not legal advice | Review state scope and FTC claim substantiation; report only measured synthetic results with limits; flag for counsel, not legal advice |
| US construction, warranty and payment context; flag for counsel, not legal advice | Use for contractual acceptance, lien, warranty or payment decisions; flag for counsel, not legal advice | Require jurisdiction-specific review and human decisions before reuse; flag for counsel, not legal advice |
| Singapore PDPA, Japan APPI, China PIPL and other regions; flag for counsel, not legal advice | Local personal data, hosting or cross-border transfers; flag for counsel, not legal advice | Stop live adaptation until local requirements and transfer arrangements are reviewed; flag for counsel, not legal advice |

## Residual risk and claims
A clean supplied batch can omit real-world problems. Blank synthetic controls pass by design and do not establish usefulness on real traffic. Real snag descriptions would hold, and structured export coverage remains a deployment blocker.

The retained contract decision is to keep the sealed ID and fileRef pattern unchanged in this version. IDs and fileRef are checked for shape only and their wording is not screened. A readable uppercase phrase of up to 32 characters can therefore pass as an ID or fileRef and reach READY if all other checks pass. This is a known contract limit; narrowing it requires a later contract version, rather than changing the sealed configuration in this fix.

Already-parsed JavaScript input has lost the original numeric token. Out-of-range integers still hold, but a decimal already rounded to a valid exactly represented integer cannot be distinguished from that integer. Precision-loss checks require raw JSON at the boundary; upstream adapters must preserve the raw text for that check.

The digest guard detects downstream substitution relative to Synthetic Batch; it is not authenticated provenance and cannot protect against replacing both the source input and its digest. If Output itself is skipped or replaced with pass-through, the raw wrapper, including any held text, would be the final item. The literal Last Resort Hold handles Output errors, not Output being skipped. Do not treat the wrapper as a gate decision.

This governance and reliability review is not a certification, pen test or legal opinion; flag for counsel, not legal advice

No deployment, connector reliability, authenticated evidence, real adoption or time saving is claimed. The product remains PARKED pending direct buyer evidence and representative samples.


## Documentation update: 30 December 2026

This root document copies the planned design with public wording edits and this outcome update. The plan remains unchanged. No AI model is used at run time. No judge. Product PARKED. Constrained showcase, parked, no offer.

### Post-fix results

Runner post-fix synthetic checks on 30 December 2026: both Node commands passed 2,423 of 2,423 tests each. Pre-fix each passed 1,596 of 1,596 that day, with no drop. Seal comparisons matched 16 of 16. Sealed regression matched 40 of 40, with 10 clean releases of 10 and 0 wrong releases of 40. Blind regression matched 40 of 40, with 10 clean releases of 10 and 0 wrong releases of 40. Supplied probe regression matched 19 of 19, with 5 clean quality controls READY of 5 and 0 wrong releases of 19. Switch-off regressions returned 0 READY of 40 sealed cases and 0 READY of 40 blind cases. Supplied dev matched 8 of 8, with 3 clean releases of 3 and 0 wrong releases of 8. The sealed, blind and probe sets were rerun after the fix, so they are regression checks. Their clean releases measure usefulness on synthetic controls only.

Review r1 on 30 December 2026 returned FIX with 2 HIGH, 3 MED and 3 LOW findings. One fix round addressed the switch, numeric precision, raw byte limit, READY warning, unsupported SDK settings call, extra source keys and Output input binding. ID wording remains a shape-only contract limit. Review r2 on that date returned PASS with 2 LOW findings: stale workflow note wording and the runtime scope-number cap absent from the sealed contract. It recorded 0 wrong releases of 687 adversarial runs and 216 clean releases of 216 clean runs. These offline results do not establish n8n usability.

### Final manual n8n failure

The workflow FAILED its final manual n8n test on 30 December 2026. The inactive fixed copy held all 3 of 3 main cases at Output, including 0 clean releases of 1 clean case, with KILL_SWITCH and OUTPUT_INVALID. The risky case also retained TASK_STATUS. The forced failure also retained ENGINE_ERROR. An extra switch-off clean case held 1 of 1. Nothing reached READY, so it failed closed. It cannot release a clean job inside n8n.

The likely cause, not confirmed, is that the fix-round checks read the trigger record in a way that works offline but not in the n8n runtime. Earlier pre-fix tests matched 3 of 3 expected outcomes on 30 December 2026: clean READY_FOR_HANDOVER_SIGNOFF, risky HOLD_CLOSEOUT_REVIEW with TASK_STATUS, and forced failure HOLD_CLOSEOUT_REVIEW with ENGINE_ERROR at Output. That was a different version.

The public copy withholds workflow.json, workflow.sdk.ts, scripts/build-workflow.js and the workflow canvas image. There are no import instructions. Client adaptation must rebuild and retest the wiring first. The workflow note still says a rerun is required because editing it would change the workflow hash. After any future SDK import, execution-saving settings need manual configuration. Hang and abort paths remain untested.

### Public check limits

The private answer key is absent from the intended public folder. The full Node test and evaluation commands run on the public copy. Tests that need the withheld workflow files are skipped with a stated reason. No source or tests were changed during documentation.

READY is not approval to close a job, invoice or release retention. A person approves every READY and closes every job. Not legal, building-control or payment advice. Real names require UK GDPR review. Client chooses retention and hosting region. Flag for the client's counsel, never legal advice.

