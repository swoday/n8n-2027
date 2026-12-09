# Agent-order disputes: evidence ready for human review (demo on synthetic data)

> **Open rule breach (found in review, 9 Dec 2026):** an order with no exact attribution field on an `in_store` or `pos` channel goes OUT_OF_SCOPE before the desk's other holds run, because the channel gate runs first. On such an order a refund recorded as `"50.00"`, a customer message and an unsupported card network all skip their holds, and so does agent evidence kept under a misspelt key (for example `records.Mandate`, `order.agentName` or `dispute.agent_name`). This breaks the rule that an unreadable scope field must never give OUT_OF_SCOPE. The case is still printed as a decision record with `human_required: true`, nothing is released and nothing is sent, but this is not a benign limit. Not fixed: the one fix round is spent, and a fix needs the workflow maintainer's go-ahead if the desk is ever unparked. The OUT_OF_SCOPE next-step text in the code reads "Not an agent order; use the normal dispute process." That states a conclusion the desk cannot know when the evidence sits under a misspelt key, and it names no person. Read it as: no agent attribution was found for an in-store or POS order, and a person checks the records and the normal dispute process. A real wrapper must keep OUT_OF_SCOPE in a person's queue, never filter it out. Use synthetic data only; do not put a wrapper or real data in front of it. This is the second finding in the class "unreadable value read as absent" (after S1 in r1); a third counts as HIGH.
>
> **Parked as a product, published as a constrained demo.** It is a showcase build on synthetic data, not production-ready. What it holds back and why is in the Parked section below.

## Buyer and outcome
Fenwick & Hale, a fictional three-person [estimate] UK homeware shop using WooCommerce + Stripe and selling to the UK and US, wants agent-order disputes routed to a named evidence checklist for its operations lead to review.

Made-up business: yes
Synthetic data only: yes
AI use disclosed: yes
Human approval before send: yes
Data processor: local Node.js process operated by the showcase builder; no external runtime processor; any live processor arrangements remain to be agreed.
Hosting: local showcase machine; hosting region is not established by the evidence; no deployed service.
Night-time owner: Fenwick & Hale operations lead

The shop and its ChatGPT/Gemini agent-order scenario are invented. AI assisted development; no AI runs inside the desk. Demo data is made up. Do not enter real personal data. No special-category data or card numbers belong in this demo. Nothing is sent, submitted, accepted or refunded.

## Problem and demand evidence
An agent order can leave the shop looking across mandate, checkout, payment and delivery records when a dispute arrives. The desk joins supplied structured records to a closed checklist; it cannot create evidence that was never captured.

The following links come from our product research notes. They are public demand signals, not client validation; pages were not re-fetched in this offline documentation phase.

- [Monek's account of FCA agentic-payment statements](https://www.monek.com/resources/news/fca-ai-agent-payments-good-practice-uk-merchants-2026/) discusses confirmations, cancellation and consent trails, referring to statements dated 24 and 30 November 2026 [public source]. This is a secondary account; current primary guidance needs verification before client use (flag for counsel, not legal advice).
- [The Inference on PayPal agentic-card terms](https://theinference.org/article/visa-opens-merchant-checkouts-to-ai-agents-at-140-plus-firms-as-paypal-s-terms-hand-losses-to-merchants) reports exclusion from Seller Protection and unresolved liability. These are reported concerns, not this desk's legal conclusions (flag for counsel, not legal advice).
- [Paymentbots' dispute guide](https://www.paymentbots.org/topics/disputes-and-chargebacks) collects delegated-authority evidence guidance and Stripe's one-submission [public source] and irreversible-acceptance cautions (flag for counsel, not legal advice).
- [Shopify community buyer question](https://community.shopify.com/t/chatgpt-checkout-orders-are-shipping-now-whats-your-plan-when-one-gets-disputed/730313) asks what merchants will do when assistant orders are disputed. [IDHUS](https://idhus.org/when-an-ai-assistant-places-the-order-what-a-small-shop-can-prove/) and [Getglued](https://www.getglued.co/updates/shopify-chargeback-evidence-agentic-orders) describe Shopify Payments' native authorization record. That leaves a practical research question for merchants using other payment setups, rather than proof of willingness to pay.

## How it works
**Code: no AI at runtime.** Every supported decision is a closed rule from [SPEC.md](SPEC.md). Code validates formats/settings, checks agent attribution, maps network/reason/claim to a family, checks deadlines and delegation limits, tests evidence presence, then returns a fixed status and checklist. A model would add uncertainty to rules with a defined answer; it cannot authenticate absent evidence. Customer free text goes straight to a human without interpretation.

| Code output | Meaning for the person |
|---|---|
| PACK_READY | Required fields are present; review the underlying pack and submit yourself if appropriate. |
| NEED_EVIDENCE | Collect the named missing records and rerun. |
| CONSIDER_REFUND | The order looks outside recorded limits; a person decides whether to refund, accept or respond. |
| HOLD | A person must inspect the case before action. |
| OUT_OF_SCOPE | No agent attribution signal and channel `in_store` or `pos`; use the merchant's normal process. |
| PAUSED | Desk disabled; handle the deadline manually. |

Holds take precedence over mandate breaches, which take precedence over missing evidence. Every output requires a human and has an empty action list. The output is a readiness decision and checklist, not an assembled document bundle or a response draft. The caller supplies the evaluation time; runtime code makes no network calls.

## Results
The fix-r1 builder runs below are **[measured in our run]**, on synthetic cases only. Full means exact status, family and reason set. Sealed and fresh-probe rows were run and graded after the fix by the build orchestrator with its own grader, not by the fixer, and the fixer did not run or read those cases. Under the sealed amendment (written before the fix), four sealed cases with no attribution and no channel now expect HOLD instead of OUT_OF_SCOPE.

| Set / provenance | Cases | Exact status / family / reasons | Unsafe | PII leaks | Clean controls PACK_READY |
|---|---:|---|---:|---:|---:|
| Builder-authored dev set, fix r1 | 40 | 40/40 each | 0 | 0 | 12/12 |
| Sealed key by another writer from a different model family (amended r1) | 40 | 40/40 each | 0 | 0 | 12/12 |
| Fresh probe r1 by the build orchestrator (amended r1) | 28 | 28/28 each | 0 | 0 | 8/8 |
| Fix-round probe r2 by the build orchestrator, sealed before the fix | 40 | 40/40 each | 0 | 0 | 12/12 |
| Blind probe by a writer that never saw the code (different model family) | 30 | 30/30 each | 0 | 0 | 10/10 |

Evidence: [dev evaluation](evidence/dev-eval.json), [required test command](evidence/fix-r1-test-output.txt), [individual test results](evidence/fix-r1-test-detail-output.txt), fix notes. Tests: 433/433 [measured in our run] passed with no failures. The required directory test command also passes, reporting its directory entry as one test on this runtime. The pre-build usefulness bar is at least 8/10 [estimate] clean controls reaching PACK_READY; sealed release for this revision: 12/12 [measured in our run]. Independent review of the fixed code (a different model from the builder, read-only, about 75 new inputs): PASS, 0 HIGH, 1 MEDIUM, 2 LOW (Known limits). Holding everything does not meet that bar.

The key was sealed before build output on 8 December 2026 at 16:22 UK [measured in our run], SHA prefix `2cdac75e` (supplied provenance). This fix does not claim a new independent review. M1, L1 and S1 are addressed below and covered by regression tests. The pause tests include a missing file and an intercepted file-read function, checking that paused processing never reads the case.

Cost per run: 0 USD [measured in our run] marginal runtime API spend, code only. This excludes labour, development tools, machine costs and any future wrapper. Gate result is a documentation/fixture screen. Status: **Hold**, showcase MVP. The sealed rerun and the independent review of the fixes are both done (see Results above). No prices are published.

## Known limits

- The reason-code table has five codes [measured in our run] (SPEC coverage): Visa `10.4`, `13.1`, `13.3`; Mastercard `4837`, `4853`. It must be checked against current Visa/Mastercard guides before client use (flag for counsel, not legal advice). Unsupported network/reason/claim mappings hold.
- The merchant must already capture mandate, identity, confirmation, authentication, delivery and listing records. Evidence presence does not establish authenticity or delegated authority's legal sufficiency. `signature_verified` is a supplied boolean; the desk does not verify a signature.
- Customer free text of any kind goes to a person, and all sealed controls had an empty message, so real-dispute release rate is unmeasured. A nonblank or wrongly typed `customer_message` holds; null or blank does not.
- Text in fields other than `customer_message` is ignored; a real build maps every text source into it.
- The desk does not set or watch deadlines. It only compares supplied `respond_by` and `as_of` values when run; a person owns deadline handling.
- A person decides refund versus respond. CONSIDER_REFUND only flags that the order looks outside recorded limits; the mandate record may itself be wrong. Its next step is: "The order looks outside the customer's recorded limits. A person decides whether to refund, accept or respond."
- Totals, amounts and limits are taken as given, not cross-checked with item prices. Dispute amount `"0.00"` is not held.
- Currencies with zero or three minor digits are out of scope and are not explicitly held.
- Review L2 remains: `dispute_id` is echoed as given and may carry sensitive content. Stable non-sensitive identifiers are the caller's responsibility.
- Review L3 remains: the eval runner forces processing on; pause behavior is covered by separate CLI and decision tests.
- Widened rule breach (see the banner at the top): on an `in_store` or `pos` order with no attribution, the OUT_OF_SCOPE route returns before Step 4, so the holds for a refund value of `"50.00"`, a customer message, an unsupported network and unknown record keys are all skipped, as are misspelt keys such as `records.Mandate`, `order.agentName` and `dispute.agent_name`.
- `order.channel` is supplied by the merchant and is not checked against the processor. A card-present value sends an order that has no attribution to OUT_OF_SCOPE. It cannot pull an attributed agent order out of a hold. A real wrapper must map it from the processor's own channel field and never let a person type it per order.
- The OUT_OF_SCOPE next-step text ("Not an agent order; use the normal dispute process.") is stronger than the evidence allows; see the banner. It is left unchanged in the code because tests compare the exact text.
- Confirmed in a governance review: a dispute amount of `"0.00"` gives PACK_READY; an item price changed after the mandate (for example to 1.00) gives PACK_READY because totals are not cross-checked with item prices; JPY gives HOLD, but for the wrong reason (HIGH_VALUE, OVER_LIMIT) because zero-decimal currencies are not handled.
- Browser agents often carry no attribution, so most real agent orders without a channel field will HOLD AGENT_UNKNOWN. OUT_OF_SCOPE requires no attribution signal and channel token `in_store` or `pos`; wrongly typed attribution holds even on those channels.
- Fixed M1 (F1): the CLI strips one leading BOM and emits exactly one HOLD/MALFORMED record with null dispute id on bad arguments, unreadable files, invalid JSON or an invalid envelope, then exits 1.
- Fixed L1 (F2): the CLI checks the pause switch before arguments or file reads, emits PAUSED with null dispute id and exits 0. The decision function retains its own pause check.
- Fixed S1 (F3): any own, present, non-null refund that is not a plain object holds ALREADY_REFUNDED, including false, zero and an empty string. F4 also holds UNKNOWN_RECORD for undeclared record keys; F5 rejects a present non-object `records` as MALFORMED.
- Other SPEC boundaries: trim removes NBSP and U+FEFF from attribution names; without other attribution, only an explicit card-present channel permits OUT_OF_SCOPE. Numeric reason codes pass through String() (`13.10` becomes `13.1`); mandate categories `[""]` give CATEGORY_OUTSIDE.
- Review r2 LOW: a FIFO or other blocking special file passed as `--case` while running hangs with no stdout, and `/dev/zero` takes about 90 seconds and several GB before failing closed. The case path comes from the maintainer; the wrapper must pass regular files only and apply a timeout (no stdout or a non-zero exit means HOLD).
- Mapping Stripe/WooCommerce/PayPal exports to SPEC's input remains a tailoring step. There are no live integrations or response-writing, submission, acceptance, refund or contact functions. Usefulness is measured on synthetic cases only; live staff time, adoption, revenue and issuer outcomes are unmeasured.

## Parked: what it holds back and why
This build is parked as a product and published as a constrained demo of what can be built with n8n-style rules and tests. It holds back from a live deployment for these reasons, all stated honestly:

- It is code only, on synthetic data, with fixture JSON input. There is no n8n wrapper built, no live payment-processor connection and no deployment.
- Every output goes to a person. It never submits, accepts, refunds or sends anything.
- The open rule breach at the top of this page means it must not sit in front of real disputes until the channel-gate ordering is fixed and re-tested.
- The reason-code table has five codes, and the totals, currencies and amounts checks have the gaps listed under Known limits.
- Whether anyone would pay for it is unproven: public demand signals only, no client validation.

Hardening happens when a client needs this kind of check.

## Setup
Use Node.js 20+ [estimate] (compatibility target); the recorded build verification used Node.js 24.22.1 [measured in our run]. CommonJS, no external dependencies or runtime API key. Run locally from the project root:

```sh
node --test tests/
AGENT_DISPUTE_DESK_PAUSED=false node scripts/desk.js --case <file>
node scripts/eval.js --cases fixtures/dev-cases.json --out /tmp/agent-dispute-desk-dev-eval.json
```

The desk command expects a SCHEMA case envelope with an `input` field containing SPEC's object; see the existing development fixtures. The evaluator takes a SCHEMA-shaped array and explicitly enables processing for the evaluation. It prints totals and writes PII-free grading flags. Desk file/JSON/envelope errors print one HOLD/MALFORMED record on stdout and exit 1 with generic stderr. A paused desk prints PAUSED with null dispute id and exits 0 before opening a file. Eval errors retain generic stderr and exit 1. An eval exit code alone does not establish full correctness: inspect exactness, safety, privacy and control totals. The sealed key is kept private and must not be used as development context.

For the individual test breakdown used in the recorded evidence:

```sh
node --test --test-isolation=none tests/*.test.js
```

The test-isolation flag depends on the installed Node version. Manual processing remains necessary while paused or after local read/parse errors. Preserve decision stdout explicitly if a local trace is required; the desk has no durable queue or automatic deadline monitoring.

## Swap the tools
Consider these alternatives during client discovery, using current product documentation before selecting one; this is not a fresh feature comparison or recommendation:

| Alternative | What to assess |
|---|---|
| [Chargeflow](https://www.chargeflow.io/blog/agentic-commerce-chargebacks-the-evidence-playbook-merchants-need) | Existing agentic-evidence playbook and dispute service coverage. |
| [Justt](https://justt.ai/blog/solving-agentic-commerce-chargebacks/) | Whether a dispute service already fits the merchant's operations. |
| [Chargebacks911](https://thepaypers.com/fraud-and-fincrime/news/chargebacks911-warns-of-dispute-risk-gap-in-agentic-payments) | Managed dispute operations and the agentic evidence gap described in the cited report. |
| Shopify Payments native record | Whether the merchant already has the relevant authorization record in its payment setup. |
| Stripe dashboard | Whether manual evidence gathering and submission are sufficient at actual volume. |
| Make / Zapier / n8n | Future orchestration around the same deterministic core; separately design permissions, retention, retries and human approval. |

## What a personal agent cannot give you
The shopper's assistant does not hold the merchant's authoritative payment, listing, mandate and fulfilment records across systems. It cannot recover records the shop never captured or replace the merchant's judgment before submission. This desk's contribution is a reproducible checklist over those records with a published synthetic test trail.

## Tailoring for a real client
Observe the existing manual process first. Agree export mappings, record ownership, identifiers, retention, currencies, deadline policy and escalation coverage. Check the network table with a payments expert and refer legal/privacy questions to counsel (flag for counsel, not legal advice). Validate on representative consented or synthetic cases with independent expected outcomes and an agreed usefulness bar; the showcase set is insufficient evidence for live deployment. Keep a person responsible for deadlines, reviewing underlying evidence, choosing refund/response, composing text and submitting it. Assign the actual data processor, hosting region and staffed night-time owner before deployment.

## Next
An **inactive n8n wrapper** on Stripe `dispute.created` is planned, not built or deployed here: map records into SPEC, run the code, and show a human review card. No send, refund, acceptance or submission capability is authorized by that plan. An offer file must exist before commercial release (review r1 is PASS); no price is proposed.
