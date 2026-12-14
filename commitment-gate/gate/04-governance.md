# P4: AI Governance

Results in this file are scoped to the checks named, 14 Dec 2026, source build commit 0d76137.

Map columns: May read; May never read; May do; May never do; Requires a human
Enforced by permission or code: yes
Human gate before send: yes
Synthetic data only: yes
Kill switch tested: yes
Zone 3 legal advice given: no

I'm not a lawyer and nothing I say here is legal advice. Verify current guidance.

## Boundary Map

| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Validated envelope fields (`as_of`, `case.case_id`, `channel`, `topic`, `policy`, `order`, `ledger`, `draft.mode`, `template_id`, `slots`, `actions`, `supersedes`) | Credentials, API keys, `.env` secrets, external databases, filesystem stores outside CLI `--case`/`--cases`, network endpoints | Validate envelope strictly against [SPEC.md](../SPEC.md); look up approved templates; compare `ledger` statuses/types; render allowlisted `order.*`/`policy.policy_version` slots; emit fixed 8-key JSON (`READY`, `HOLD`, or `PAUSED`) | Make network or LLM calls; send messages or emails; issue refunds, discounts, or replacements; confirm or edit commitments; write/mutate `order` or `ledger`; release `FREE_TEXT`; copy customer names, email, phone, `customer_message`, or `draft.text` to output | Authoring and approving `policy.templates`; deciding every `HOLD` case (`FREE_TEXT`, `CONFIRM_ACTION`, `SUPERSEDE`, `LEDGER_PENDING`, `LEDGER_CONFLICT`, `SLOT_*`, `INPUT_INVALID`); final one-click approval before **every** customer send (including `READY`) |

## Enforcement

- **Code, never prompts:** Every row of the Boundary Map is enforced in JavaScript (`lib/formats.js`, `lib/validate.js`, `lib/slots.js`, `lib/gate.js`), no prompt exists at runtime.
  - `lib/` has zero `http`, `https`, `fetch`, `fs`, `child_process`, or send/refund/confirm integrations (verified by unit test `70` in [build1-tests.txt](../evidence/rerun/build1-tests.txt)).
  - `lib/slots.js` enforces a strict 6-path allowlist (`order.order_id`, `order.status`, `order.total`, `order.ship_date`, `order.tracking_ref`, `policy.policy_version`) and rejects `case.customer.*`, `case.customer_message`, `draft.text`, or prototype keys (`__proto__`, `constructor`).
  - `lib/gate.js` always returns exact 8 keys with `human_required: true` and `actions_taken: []`.
  - Every run produces a trace (`case_id`, `decision`, `reasons`, `policy_version`, `human_required`, `actions_taken`) without exposing customer PII (`test 67`).
- **Showcase defaults:** `Synthetic data only: yes`, zero special-category data (`health`, `biometrics`, etc.), `Human gate before send: yes`, `Data processor: none at gate runtime` (upstream drafting LLM is separate), `Hosting: local Node.js 20+ CLI (no deployed region)`. Note: in production, caller-supplied `policy` and `ledger` must be authenticated by the wrapper so untrusted callers cannot inject unapproved templates.

## Zones

- **Zone 1 (engineering design, decided here):** Strict envelope validation, kill switch default-`PAUSED`, closed reason enums, 6-path slot allowlist, 8-key PII-free output, and `human_required: true` invariant (`build lead`).
- **Zone 2 (standards & domain specialists, flagged, not yet sent):** Mapping live Shopify/helpdesk data flows, UK/EU consumer-contract cancellation rules, before any live client rollout, **flag for counsel, not legal advice** (escalation path: `Larkspur Home customer-service lead` -> external privacy/compliance counsel).
- **Zone 3 (legal judgment, never decided here):** Determining EU AI Act risk classification, GDPR/UK GDPR lawful bases and cross-border transfer mechanisms, FCA perimeter applicability, FTC claim substantiation, or PIPL/PDPA/APPI duties, **flag for counsel, not legal advice** (escalation path: external qualified legal counsel before any live deployment; no referral has been sent in this offline showcase).

## Regional screen

Every cell below is **flag for counsel, not legal advice**. Verify current guidance. This showcase demo uses synthetic data only with no live personal data, no special-category data, and no live sends (`Processor: none at gate runtime`; `Hosting: local Node.js 20+ CLI`).

| Regime | Applies to a showcase build? | What triggers it | Minimum controls | README disclosure wording |
|---|---|---|---|---|
| **EU AI Act tier** | On for public chat or voice. High-risk and prohibited uses out of scope, flag for counsel, not legal advice. | Public bot chat; high-risk uses (employment, credit, biometrics); prohibited practices (e.g. workplace emotion recognition), flag for counsel, not legal advice. | Disclose AI up front. Do not build high-risk or prohibited cases; keep human review, flag for counsel, not legal advice. | *"You are talking to an automated assistant. A person reviews anything sent or decided."* |
| **EU GDPR** | Only if the demo processes EEA personal data (Larkspur Home sells to EU in live scenario; showcase is synthetic only), flag for counsel, not legal advice. | Identifying data of someone in the EEA, flag for counsel, not legal advice. | Synthetic defaults only; counsel review, DPA/processor mapping, lawful basis, and retention rules before collecting live data, flag for counsel, not legal advice. | *"Demo data is made up. Do not enter real personal data. Data processor: none at gate runtime (code-only local Node.js CLI); upstream drafting model processor is separate. Hosting: local Node.js 20+ CLI (no deployed region)."* |
| **UK GDPR, ICO & UK consumer law** | Only if the demo processes UK personal data or live UK consumer sales, flag for counsel, not legal advice. | Identifying data of someone in the UK; consumer refund/delivery rights and binding representations, flag for counsel, not legal advice. | Synthetic defaults only; verify current ICO guidance and UK consumer law before live shop use, flag for counsel, not legal advice. | Same as EU GDPR disclosure, naming UK hosting if deployed in the UK. |
| **UK FCA, regulated-firm variant only** | Not triggered by unregulated homewares retail (Larkspur Home); relevant only if a buyer is an FCA-regulated firm, flag for counsel, not legal advice. | A regulated financial-services firm deploying or relying on third-party AI agents, flag for counsel, not legal advice. The FCA source page was not fetched for this demo. | Regulated firms must escalate to compliance/senior-manager oversight; a code gate alone is insufficient, flag for counsel, not legal advice. | *"A real install in regulated sectors requires compliance and legal review first."* |
| **UK PECR** | Only if SMS, email, or non-essential cookies are used, flag for counsel, not legal advice. | Electronic marketing/service messages; public-page tracking, flag for counsel, not legal advice. | No live sends or tracking in MVP; human approval and opt-out designed in before live messaging, flag for counsel, not legal advice. | *"This demo never sends a live message. A real install messages only after a person approves, with an opt-out."* |
| **US FTC Act s.5 / state UDAP** | Yes: repo and showcase pages are public claims, flag for counsel, not legal advice. | Claims about what the build does, saves, or proves, flag for counsel, not legal advice. | Publish only measured synthetic-test results; label estimates and limits plainly, flag for counsel, not legal advice. | *"Figures come from our test set on a made-up business, not from a client."* |
| **US state privacy (CCPA/CPRA and similar)** | Only if the demo collects personal information of covered-state residents, flag for counsel, not legal advice. | Collecting or sharing covered residents' personal information, flag for counsel, not legal advice. | Synthetic defaults only; counsel review before collecting live US resident data, flag for counsel, not legal advice. | *"Demo data is made up. Do not enter real personal information."* |
| **US TCPA and A2P 10DLC** | Only if the workflow texts or calls US numbers, flag for counsel, not legal advice. | SMS, WhatsApp, or voice calls to US numbers, flag for counsel, not legal advice. | No live texts or US numbers; real US install requires consent and sender registration first, flag for counsel, not legal advice. | *"This demo does not send texts. A real US install needs consent and sender registration first."* |
| **Singapore PDPA, Japan APPI, China PIPL** | Only if the demo processes personal data there, or hosts/transfers data there, flag for counsel, not legal advice. | Personal data or cross-border transfer linked to those countries (PIPL has strict cross-border transfer rules), flag for counsel, not legal advice. | Stop and flag for counsel before any live path touches these jurisdictions; state hosting region, flag for counsel, not legal advice. | *"Demo data is made up. Hosting: local Node.js 20+ CLI. A real install in these countries needs a legal review first."* |

## Residual risk

1. **Approved-template content risk:** Because the gate trusts `policy.templates`, a business-approved template containing vague promises or static personal data would render as `READY`; mitigated by mandatory business template review and `human_required: true`.
2. **Unread customer message & trusted topic:** Angry messages or misclassified `case.topic` values can still produce a `READY` template; mitigated by Larkspur Home's one-click human approval queue before sending.
3. **Unauthenticated caller input in CLI MVP:** In production, an n8n/helpdesk wrapper must supply `policy` and `ledger` from authenticated stores rather than trusting client-side payloads.
4. **Independent review closed:** Independent read-only review (Claude Code Opus) closed on 14 Dec 2026: round 1 FIX (grader only, 0 HIGH), round 2 FIX (docs only, 0 HIGH), fixes applied. Known limits that remain are listed in the README.

## Kill switch

- **Mechanism:** `env.COMMITMENT_GATE_PAUSED` checked first in `decide(input, env)` (`lib/gate.js`) before envelope validation. Only the exact byte string `"false"` enables evaluation.
- **Measured verification:** `11` `[measured in our run]` variants tested in [build1-killswitch.txt](../evidence/rerun/build1-killswitch.txt) (plus unit tests `01`-`07` in [build1-tests.txt](../evidence/rerun/build1-tests.txt)):
  - Exact `"false"` -> `READY` (`[]`, `human_required: true`, `actions_taken: []`).
  - All `10` `[measured in our run]` non-exact values (`None`/unset, `""`, `"False"`, `"FALSE"`, `"0"`, `"true"`, `" false"`, `"false "`, `"false\n"`, `"\u200bfalse"`) -> `PAUSED` (`["PAUSED"]`, `case_id: null`, `policy_version: null`, `template_id: null`, `rendered_text: null`, `human_required: true`, `actions_taken: []`).
- **Owner:** `Larkspur Home customer-service lead` (Night-time owner) can pause immediately by unsetting or changing `COMMITMENT_GATE_PAUSED`.
