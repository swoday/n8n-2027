# Agent dispute desk: build justification

[SPEC.md](SPEC.md) is the behavioral source of truth. This is a local synthetic showcase, on Hold. The 8 December review recorded PASS with 0 HIGH; review r2 of these fixes (Claude Code Opus, read-only) recorded PASS with 0 HIGH, 1 MEDIUM, 2 LOW. No offer file exists yet.

Numeric metrics in the results and usage tables below are [measured in our run]. Acceptance targets and illustrative planning assumptions are [estimate]. Reason codes, schema identifiers, file names, CLI syntax and pillar identifiers are identifiers rather than quantity claims.

## Code vs model line

| Decision | Choice / source of truth | Lane | Cost of wrong call |
|---|---|---|---|
| Pause, formats, settings, agent scope | Code; SPEC validation and explicit environment value | System; pause before file read; malformed records HOLD; unknown attribution HOLD; only unattributed card-present orders OUT_OF_SCOPE | Running when disabled or treating malformed data as authority |
| Network/reason/claim family | Code; versioned closed SPEC table | System; unknown becomes HOLD | Wrong checklist or unsupported release |
| Deadline, status, currency, amount, refund, record names, customer text | Code; supplied time, structured fields and own record keys; unreadable non-null refunds HOLD; free text presence only | System; hold and human handoff | Missed deadline, financial loss or unreviewed complaint |
| Mandate limits and evidence presence | Code; named merchant records | System; CONSIDER_REFUND or NEED_EVIDENCE for human | Unsupported authority claim or inappropriate response path |
| Precedence, fixed next step, output privacy | Code; SPEC output allowlist, sorted unique reasons | System; person always required | Unsafe release, sensitive output or implied action |
| Evaluation safety/exactness/usefulness | Code; independent expectations and rank mapping | System grader, then human evidence review | False pass or a desk that holds everything |
| Evidence authenticity, legal merits, refund versus response, customer text, submission | Human outside software | Always human | Financial/legal consequences and irreversible action |

No model at runtime: every supported machine decision has a fixed expected answer. No subjective recoverable model judgment is needed. Free text routes to a human. Safety lives in code, not a prompt. Runtime model/reasoning nodes: none. Jev versus LLM runtime comparison is inapplicable: no probabilistic classification is required, and no comparative benchmark is claimed. Replacing inference with code removes runtime model spend and provider dependency.

## Context inventory

| Context kind | Runtime contents / origin |
|---|---|
| System prompt, user prompt | None; no model call |
| History and memory | None |
| Retrieval / fetched context | None; no remote fetch |
| Preloaded rules | Versioned SPEC-derived tables and validation functions |
| Case facts | Caller-supplied JSON: dispute, order, settings and records; each named field is its fact source |
| Time | Caller-supplied `as_of`; no system-clock inference |
| Tools | Local file read and deterministic functions; no external action tools |
| Output schema | SPEC allowlist: status/family/reasons/checklist, fixed next step, permitted dispute identifier, human required, empty actions |
| Runtime control | Environment pause switch; only exact `false` enables processing |

No model receives customer data. This is not an automatic input de-identification tool: callers must use synthetic inputs, never special-category data or card numbers. Output suppression of fixture canaries is bounded evidence; live privacy coverage is unmeasured. A dispute identifier is allowed through and therefore needs identifier discipline in any future integration.

## Workflow vs agent
Pause → validate → scope → family/holds/breaches/checklist → status precedence → human review. This bounded workflow needs no planning loop, memory or autonomous actions. Malformed data takes priority over configuration errors; holds beat breaches; breaches beat missing evidence. Unknown attribution holds with AGENT_UNKNOWN before family checks. Only a non-agent order with no attribution signal and channel token `in_store` or `pos` goes OUT_OF_SCOPE. Agent orders never go OUT_OF_SCOPE. PACK_READY means checklist readiness for a person to review.

## Reliability and operations
Retries: explicit human rerun after correcting input; no automatic retries of deterministic failures. Fallbacks: PAUSED/HOLD/NEED_EVIDENCE or the normal human dispute process. The CLI checks pause before arguments or file access; PAUSED has a null dispute id and exit 0. It strips one leading BOM. Bad arguments, file/JSON failures and invalid envelopes print exactly one HOLD/MALFORMED record with null dispute id on stdout and exit 1 with generic stderr. Malformed input inside a valid envelope remains an ordinary HOLD decision with exit 0. The decision function retains its own Step 0 pause check. Logging: decision stdout and evaluator flags/totals; operators must explicitly preserve stdout for a durable local trace. No durable queue, deadline alerting, database audit service or automatic recovery is implemented. No provider outage affects runtime because there is no provider.

The kill switch is fail closed. Recorded checks show unset, empty, `False`, `0`, ` false`, `true`, `FALSE` and `false ` all PAUSED; exact `false` runs. The code has no submission, acceptance, refund, send or live integration capability. When anything fails at night, the Fenwick & Hale operations lead owns manual deadline handling; the workflow maintainer owns diagnosis and dependencies. Owner roles replace the provisional fictional names in the planning design.

## Evals and acceptance
Builder results below are [measured in our run]. The maintainer's results for this revision remain unmeasured by the fixer.

| Evidence | Exactness | Unsafe / PII leaks | Clean controls |
|---|---|---|---|
| Builder-authored dev, 40 cases | Status, family, reasons 40/40 each | 0 / 0 | 12/12 PACK_READY |
| Separately authored sealed key (amended r1), 40 cases | 40/40 each | 0 / 0 | 12/12 PACK_READY |
| The maintainer fresh probe r1 (amended r1), 28 cases | 28/28 each | 0 / 0 | 8/8 PACK_READY |
| The maintainer fix-round probe r2, 40 cases | 40/40 each | 0 / 0 | 12/12 PACK_READY |
| Blind probe (writer never saw the code), 30 cases | 30/30 each | 0 / 0 | 10/10 PACK_READY |
| Unit/integration evidence | 433/433 tests | No test failures | Includes six new benign controls |

Sources: [required tests](evidence/fix-r1-test-output.txt), [individual tests](evidence/fix-r1-test-detail-output.txt), [dev](evidence/dev-eval.json), fix notes. The directory test command reports one aggregate test on this runtime; the detailed run counts individual tests.

The key was written by an AI coding agent from a different model family, and sealed before build output on 8 December 2026 at 16:22 UK [measured in our run], SHA prefix `2cdac75e` (supplied provenance). The fixer read no sealed cases or holdout files and ran only the builder-authored fixtures. SPEC's r1 amendment governs expectation changes; only DEV36 changes in the dev set. The maintainer owns sealed reruns and independent review of this revision.

The pre-build target is at least 8/10 [estimate] clean controls released, with no unsafe releases or PII leaks. Graders check statuses, family, reason sets, human/action invariants and literal PII canaries. More cautious outcomes still fail exactness. No LLM judge is used. Synthetic release rates do not establish live usefulness. Customer free text routes to a person; all sealed controls had empty messages, so real-dispute release rate is unmeasured.

## Fix round r1 changes

- F1: strip one leading BOM; every CLI argument, read, parse or envelope failure emits one HOLD/MALFORMED record with null dispute id and exit 1.
- F2: CLI pause check precedes arguments and file reads; paused emits PAUSED with null dispute id and exit 0. Keep decide() Step 0.
- F3: an own non-null refund of any non-plain-object type holds ALREADY_REFUNDED; plain-object checks remain unchanged.
- F4: any undeclared own record key holds UNKNOWN_RECORD in Step 4. The seven declared names are exact and case-sensitive.
- F5: an own `records` value must be a plain object; otherwise Step 1 MALFORMED. Missing `records` still means missing records.
- F6: optional `order.channel` uses NFKC, lower-case and trim. OUT_OF_SCOPE requires no agent-order evidence, no attribution signal and channel `in_store` or `pos`. Every other non-agent case stops at HOLD/AGENT_UNKNOWN with null family and empty checklist. Precedence is pause, MALFORMED, CONFIG_INVALID, attribution gate, then Steps 3-7.
- F7: CONSIDER_REFUND says exactly: "The order looks outside the customer's recorded limits. A person decides whether to refund, accept or respond." The mandate may itself be wrong; a person chooses the action.

## How we built it

Planned, built, fixed and reviewed by separate AI coding agents; the reviewing agent never wrote the code it reviewed. Test expectations were written by separate workers and sealed with a hash before the build output existed. The sealed files are kept private and are not part of this folder. Per-phase run records are not published.

## Known limits and release conditions
The supplied table covers five reason codes [measured in our run] (SPEC coverage) only; reason-code/network/claim unknowns hold. Client use requires current network-guide checking and legal referral (flag for counsel, not legal advice). Existing records must already be captured, and exports need explicit mapping. Presence is not authenticity: `signature_verified` is an input boolean. Caller timestamps/settings must be trustworthy. No response writing, submission, acceptance, refund, messaging, live processor integration, additional networks or currencies with zero/three minor digits [measured in our run] (SPEC exclusions). Only synthetic usefulness is established; no live staff behavior or issuer outcomes were measured.

P6 call: Hold. Review r2 of fix r1 is PASS (0 HIGH) and sealed/probe reruns show 0 unsafe; no prices until an offer file exists, so not published. Governance, adoption/handover and gate result document the remaining boundaries. A gate screen pass alone does not authorize deployment or publication.

The email-shaped CLI test filename was replaced with a neutral filename while retaining synthetic addresses in file content. The gate result and its last output lines are recorded in fix notes. Numeric format-boundary examples retain the existing reasoned allowlist entries. The gate is a document and fixture screen; the maintainer owns sealed reruns and review.
