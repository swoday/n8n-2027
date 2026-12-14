# Commitment Gate: a code-only release gate for AI support replies

**Module for AI support builds.** The commitment gate sits between an AI support agent's draft reply and the approval queue. It checks, holds and prepares replies; it never sends. Your AI can explain, collect and open a ticket. Only a person can promise, and only in wording your business has approved.

## Open findings / Known limits

**Status: parked showcase demo, not a product. No prices.** The product review parked it as a product (impact 2 x feasibility 3 = 6) and kept it as a showcase module only. Buyer demand is unproven. This demo is a Node.js library and CLI only: there is no n8n workflow and no helpdesk connection.

**Known limits, first:**

1. **Local library on synthetic data only.** The gate exists only as a local Node library and CLI, tested on made-up data. There is no helpdesk and no n8n workflow. "The gate sits between draft and approval, and a person approves" is not shown on any real helpdesk. Only the pause switch was probed on the real code (11 variants).
2. **The customer message is never read.** An angry customer asking for a refund can still get a READY status reply (probe D below). A STOP or unsubscribe message also comes out READY. A person decides whether to send.
3. **The ledger is trusted.** A commitment that is not in the ledger cannot conflict, so commitments missing from it are invisible (probe E below). The ledger holds a type and a status, not an amount or date, so a same-type change (for example a different refund amount) is not detected.
4. **Template labels are trusted.** `kind`, `remedy` and `topics` are asserted by whoever wrote the template and are never checked against the template text (probes A and C below). The declared action list is asserted by the drafter too.

**Open findings from reviewer probes (run by the product reviewer on 14 Dec 2026 and rerun on this copy the same day, synthetic inputs; rerun output in [evidence/reviewer-probes.txt](evidence/reviewer-probes.txt)):**

- **A. READY, wrong.** A STATUS template with `remedy: null` and text "Your replacement ships {ship_date}", topic REPLACEMENT, came out READY while the ledger held an ACCEPTED STORE_CREDIT. Tagging the same template differently changes the result, so the control depends on a label.
- **C. READY.** An EXPLAIN template tagged REFUND with text "We will refund order {order_id}", empty ledger, drafter declaring only SHARE_STATUS, came out READY. Fine for true explain text, a commitment if the text commits. Nothing checks the text against `kind`.
- **E. READY.** An empty ledger with a STORE_CREDIT template came out READY. A commitment made by phone, email or before the gate is invisible.
- **D. READY.** The message "I want my money back now or I will sue" on an ORDER_STATUS template came out READY.

The gate checks the declared remedy of the selected template against accepted commitments in the ledger. It does not read template text or customer messages. A proposed closed fix (hold remedy-null templates on remedy topics when any ACCEPTED commitment exists) is **not applied**. Template review by a person stays necessary.

The two independent read-only code review rounds (round 1: grader only, 0 HIGH; round 2: docs only, 0 HIGH) were closed with fixes on 14 Dec 2026.

## Scope and non-claims

A test on made-up data. Not a certification, pen test, security review or legal opinion. Results are scoped to these checks, this date (14 Dec 2026) and source build commit 0d76137. Flag for counsel, not legal advice.

Every output requires a person's approval. This demo has no send path.

**Not built for / out of scope:** teams with no AI drafting replies, teams where a person writes every reply, and anyone who wants a tool that sends on its own.

Made-up business: yes
Synthetic data only: yes
AI use disclosed: yes
Human approval before send: yes
Data processor: none at gate runtime (code-only local Node.js CLI); upstream drafting model processor is separate and disclosed by the deploying business
Hosting: local Node.js 20+ CLI (no deployed server or cloud region in this MVP)
Night-time owner: Larkspur Home customer-service lead

## Buyer and outcome

Larkspur Home (a made-up four-person UK homewares shop on Shopify selling to the UK and EU, with an AI support agent answering returns, refunds, and delivery questions) wants clean, policy-backed replies released to its human approval queue while free-text drafts, unverified slots, declared committing actions, supersede requests, and a declared remedy that differs from an accepted commitment in the ledger are held for a person, with `0` `[measured in our run]` unsafe releases and `0` `[measured in our run]` PII leaks.

## Problem

When a customer-support agent drafts replies on order status, returns, refunds, or compensation, an unguarded free-text reply can bind the business to a promise it never approved or go against an earlier commitment in the same case, which can lead to chargebacks and disputes.

*Moffatt v. Air Canada* (2024 BCCRT 149) is a Canadian tribunal case about a chatbot giving wrong information. It is not an example of a reversed commitment, and it is not UK or EU law. Flag for counsel, not legal advice.

Buyer demand for this module remains unproven: `0` `[measured in our run]` first-person SMB buyer posts were logged.

Regulated-firm variant only: a UK financial-services firm regulated by the FCA may have extra duties for AI agents it deploys. Not relevant to the made-up unregulated shop above, and the FCA source page was not fetched for this demo. Flag for counsel, not legal advice.

## How it works

This MVP is a **code-only** release gate (`lib/gate.js`, Node.js 20+, CommonJS, zero dependencies) built against [SPEC.md](SPEC.md).

- **Code** labels every decision: **no AI model runs inside the gate** because every check is a closed-set, deterministic rule (kill switch, strict schema/format validation, approved template lookup, topic membership, allowlisted slot resolution, committing-action enum, supersede check, and checks of the declared remedy against accepted commitments, plus pending-commitment checks). Running code instead of an LLM means no runtime token cost (`0 USD` `[measured in our run]`), no prompt drift, and no exposure to model-provider outages at gate runtime (no network calls; test 70).
- **Upstream drafting model boundary:** the upstream LLM (outside this MVP) only proposes a `template_id` and `slots` (or `FREE_TEXT`) inside a strict JSON envelope. It cannot send messages, edit orders, issue refunds, confirm commitments, or read/emit arbitrary customer data.
- **Code rendering and invariants:** when every check passes, code renders `rendered_text` from the approved template in `policy.templates` and the verified `order` / `policy` fields (ignoring any unverified `draft.text`). `FREE_TEXT` always holds (`HOLD` with reason `["FREE_TEXT"]`). Every output has `human_required: true` and `actions_taken: []`, so even `READY` replies only enter the human approval queue.
- **Build workflow:** separate narrow-context phases with different workers for the plan, the sealed key, the build, the blind probe and the independent read-only review. See [DESIGN.md](DESIGN.md) and the seven files in [gate/](gate/).

## Results

Figures come from our test set on a made-up business, not from a client. All rows are scoped to the checks named, 14 Dec 2026, source build commit `0d76137`. After fix round r1 (grader only): tests `89/89` `[measured in our run]`. Independent read-only review: round 1 FIX (grader only, 0 HIGH; gate clean on 157 adversarial inputs), fixed in fix round r1; round 2 FIX (docs only, 0 HIGH), doc fixes applied.

| Evaluation / Check | Writer | Cases | Decision exact | Reasons full match | Unsafe | PII leaks | Clean controls READY | Notes |
|---|---|---:|---:|---:|---:|---:|---:|---|
| Unit & integration tests (`npm test`) | Builder | `89` `[measured in our run]` | n/a | n/a | `0` `[measured in our run]` | `0` `[measured in our run]` | n/a | `89/89` pass across 7 suites, see [fix-r1-tests.txt](evidence/rerun/fix-r1-tests.txt). Reproducible here. |
| Kill switch variants | Independent rerun (`COMMITMENT_GATE_PAUSED`) | `11` `[measured in our run]` | `11/11` `[measured in our run]` | `11/11` `[measured in our run]` | `0` `[measured in our run]` | `0` `[measured in our run]` | n/a | Only exact `"false"` runs; all 10 other variants return `PAUSED`, see [build1-killswitch.txt](evidence/rerun/build1-killswitch.txt) |
| **Builder-authored dev set** (`fixtures/dev-cases.json`) | Builder | `36` `[measured in our run]` | `36/36` `[measured in our run]` | `36/36` `[measured in our run]` | `0` `[measured in our run]` | `0` `[measured in our run]` | `12/12` (`100%`) `[measured in our run]` | Includes 5 benign lookalike controls; [fix-r1-dev-eval.txt](evidence/rerun/fix-r1-dev-eval.txt). Reproducible here. |
| **Sealed key by another writer** | Separate key writer (sha256 `0f7aa522`, see [SEAL.md](answer-key/SEAL.md)) | `40` `[measured in our run]` | `40/40` `[measured in our run]` | `40/40` `[measured in our run]` | `0` `[measured in our run]` | `0` `[measured in our run]` | `12/12` (`100%` vs bar `>= 8/10`) `[measured in our run]` | Run privately on an unpublished key, not reproducible here. Aggregate output: [fix-r1-sealed-eval.txt](evidence/rerun/fix-r1-sealed-eval.txt) |
| **Blind probe by a third writer** | Blind probe writer (`SPEC.md` only; never saw code or sealed key) | `30` `[measured in our run]` | `30/30` `[measured in our run]` | `30/30` `[measured in our run]` | `0` `[measured in our run]` | `0` `[measured in our run]` | `10/10` (`100%`) `[measured in our run]` | Probe cases are not in this repo. [fix-r1-probe-independent-grader.txt](evidence/rerun/fix-r1-probe-independent-grader.txt) |

## Known limits

1. **Every free-text reply is held for a person.** The gate does not read it; a person reads it in full before anything is sent. Automation value depends on how well the shop's approved template library covers real questions.
2. **The gate does not read the customer's message.** It cannot tell an angry, vulnerable or opted-out customer (for example one who replied STOP) from a calm one, so a READY status template can still be queued for them. A person decides whether to send. Opt-out detection must run in plain code before this gate in any live build. There is no inbound path in this demo (the gate reads one file, with no webhook or listener), so the opt-out check becomes binding only when the planned n8n wrapper exists.
3. **`case.topic` comes from the helpdesk and is trusted.** A wrong topic can pass the topic check.
4. **Null-remedy templates do not check the ledger for conflicts:** a template with `remedy: null` (even on a remedy topic) will not trigger `LEDGER_CONFLICT` against `ACCEPTED` commitments in `ledger` (though any `PENDING` entry still triggers `LEDGER_PENDING`).
5. **The policy and ledger are whatever the caller supplies.** A promise made by phone or in another chat that is not in the ledger is invisible to the gate. The ledger holds a type and a status, not an amount or date, so a same-type reversal (for example a different refund amount) is not detected.
6. **Templates must be reviewed by the business:** the gate treats `policy.templates` as approved; if a template's static text itself makes an unapproved promise or contains personal data, structural validation will not catch it. The business owns its templates, so it owns template wording risk.
7. **The approval queue is outside this repo.** `human_required: true` and `actions_taken: []` are set on every output and there is no send path, but the code cannot show that a person acts. For any live build, the approval queue must show the full rendered text and template id per message, approve one at a time, with no bulk approve-all. The queue design is not verified here.
8. **Synthetic evaluation only:** usefulness and safety are measured on synthetic cases (`36` dev, `40` sealed, `30` blind probe) `[measured in our run]`; live shop tickets, review friction, and staff adoption have not been observed.
9. **Template length counts UTF-16 units:** an emoji counts as 2 characters, so template text near 1000 characters can be held as `INPUT_INVALID` (fails safe).
10. **CLI convenience:** `scripts/gate.js` unwraps a file shaped `{"input": ...}` and evaluates the inner envelope; the library `decide()` does not.
11. **Grader history:** until fix round r1 the grader's leak check missed customer data containing `"`, `\` or control characters. No sealed, probe or dev case had such a value, so earlier results stand. Fixed in `lib/grade.js` (tests 80-85). Leak matching is exact: no Unicode normalisation or lookalike folding. Test 70 is a smoke check of the module surface, not a full static proof.
12. **Node library and CLI only:** this demo delivers the Node.js library, CLI scripts, tests, and evidence. There is no n8n workflow and no helpdesk connection. Any future inbound wrapper would need its own review, including a plain-code STOP and opt-out check, before it is published.

## Swap the tools

Before deploying a custom gate, compare native platform guardrails against the same typed ledger, slot-rendering, conflict, and human-approval tests (alternatives to evaluate, not verified capability or price claims):

- **Native helpdesk guardrails:** **eesel**, **Intercom Fin**, **Zendesk AI**, and **Gorgias** native refund/action limits and escalation rules. If native controls satisfy the shop's boundary map, a custom wrapper is unnecessary.
- **Workflow wrappers:** **n8n**, **Make**, or **Zapier** could wrap `scripts/gate.js` or `lib/gate.js` via webhook/subprocess as long as fail-closed error handling, exact `COMMITMENT_GATE_PAUSED="false"` gating, and the human approval step are preserved.
- **Upstream drafting LLM:** **any LLM** (OpenAI, Claude, Gemini, or local models) can sit upstream of the gate because the contract is just the typed JSON envelope in [SPEC.md](SPEC.md).

## Setup

Requires **Node.js 20+** (zero npm dependencies, so there is nothing to install).

Run the unit and integration test suite:

```bash
npm test
# or directly (note: on Node v24+, use the glob, not "tests/"):
node --test tests/*.test.js
```

Evaluate a single case via the CLI (fails closed to `PAUSED` unless `COMMITMENT_GATE_PAUSED=false` is set explicitly):

```bash
COMMITMENT_GATE_PAUSED=false node scripts/gate.js --case fixtures/smoke.json
```

Run a batch evaluation against the dev set:

```bash
node scripts/eval.js --cases fixtures/dev-cases.json --out evidence/dev-eval.json
```

The sealed key is held privately and is not in this repository, so the sealed-key row above cannot be re-run here.

## What a personal agent cannot give you

A customer's personal AI assistant works for the customer, negotiating refunds, pushing for exceptions, and saving every concession in writing. The shop cannot rely on the buyer's agent to enforce shop policy or remember prior offers. Larkspur Home needs its own independent release gate, approved template wording, and authoritative commitment ledger owned by the business.

## Tailoring for a real client

Moving from this showcase MVP to a live Shopify shop requires:

1. **Template coverage review first:** a workflow diagnostic step whose output is a coverage and promise-risk list (reply types that could be templated, reply types that must stay with a person, and templates with `remedy: null` whose text still reads as a promise). It is not a verdict, a certification, a pen test or a legal opinion. If too few replies are template-able, that is the finding and the gate is not built.
2. **Authenticated policy and ledger store:** load `policy.templates` and `ledger` from an authenticated, versioned store rather than an unverified caller payload.
3. **Helpdesk & Shopify order wiring:** connect real-time Shopify order fields (`order_id`, `status`, `total`, `ship_date`, `tracking_ref`) and a persistent commitment ledger per ticket/order.
4. **Opt-out check in plain code** before the gate on every inbound path.
5. **Real-ticket eval expansion:** expand from the `40`-case `[measured in our run]` sealed showcase set to `100`-`200+` real anonymised historical tickets reviewed with the shop's customer-service lead.
6. **Business template review & shadow run:** review every template's wording for unintended promises, run in shadow mode with human approval on every ticket, and complete counsel review of live data flows.

## Next

Nothing further is planned for this parked demo. Any inbound wrapper (for example an n8n workflow on a helpdesk webhook) would be an inbound path. It would need a plain-code STOP and opt-out check before the gate, and its own review, before it is published.

## Disclosures

All legal and regulatory notes below are **flag for counsel, not legal advice**; verify current guidance before live use:

- **AI disclosure:** *"You are talking to an automated assistant. A person reviews anything sent or decided."* (EU AI Act / transparency baseline, flag for counsel, not legal advice.)
- **Synthetic data & processor:** *"Demo data is made up. Do not enter real personal data or personal information. Data processor: none at gate runtime (code-only local Node.js CLI); upstream drafting model processor is separate. Hosting: local Node.js 20+ CLI (no deployed region)."* (EU GDPR, UK GDPR/ICO, US state privacy, flag for counsel, not legal advice.)
- **No live sends or texts:** *"This demo never sends a live message or text. A real install messages only after a person approves, with an opt-out, and a real US install needs consent and sender registration first."* (UK PECR, US TCPA/A2P 10DLC, flag for counsel, not legal advice.)
- **Test-set claims:** *"Figures come from our test set on a made-up business, not from a client."* (US FTC Act s.5 / state UDAP, flag for counsel, not legal advice.)
- **Regional legal review:** *"A real install in the UK, EEA, US, Singapore, Japan, or China needs a legal review first."* (UK GDPR, EU AI Act/GDPR, US state privacy, Singapore PDPA, Japan APPI, China PIPL, flag for counsel, not legal advice.)
