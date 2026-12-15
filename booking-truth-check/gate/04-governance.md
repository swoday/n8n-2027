# P4: AI Governance

Map columns: May read; May never read; May do; May never do; Requires a human
Enforced by permission or code: yes
Human gate before send: yes
Synthetic data only: yes
Kill switch tested: yes
Zone 3 legal advice given: no

## Boundary Map
| May read | May never read | May do | May never do | Requires a human |
|---|---|---|---|---|
| Validated `business` catalogue (`service_id`, `duration_min`, `resource_id`, `urgent_max_hours`), `claim`, `told_customer`, `calendar_before`, `calendar_after` | Semantic meaning of `transcript_excerpt`; any credentials, tokens, env vars other than `BOOKING_CHECK_PAUSED`; external calendar/messaging accounts | Validate exact schema and formats; compare instants, IDs, and collateral 8-field equality; emit `OK` or `ALERT` with closed reason codes and `actions_taken: []` | Write, book, move, or cancel calendar entries; send SMS, WhatsApp, voice, or email; make network requests; copy `transcript_excerpt`, `label`, `customer_ref`, or error details into output | Investigate every `ALERT`; decide and execute any calendar correction; draft, approve, and send any client-facing communication |

## Enforcement
Every boundary row is enforced in code (`lib/`), never via a prompt:
- **Zero network/write capabilities:** `package.json` declares zero dependencies; `lib/` exports only read-only pure functions (`decide`, `validate`, rules, formats, grader) covered by test `T124`. `actions_taken` is hardcoded to `[]`.
- **Strict allowlisted parsing and output:** `lib/formats.js` and `lib/validate.js` reject missing/extra keys, non-plain objects, and `__proto__`/`constructor`/`prototype` own keys. `lib/check.js` builds output from an allowlisted constructor emitting only `spec_version`, `decision`, `reasons`, `booking_id` (only when valid and unpaused), `human_required`, and `actions_taken`.
- **Fail-closed behaviour:** Kill switch checked first; unexpected exceptions caught and mapped to `ALERT` `["INPUT_INVALID"]` without error text.
- **Structural human gate:** No send or write function exists in the codebase; customer-facing communication and calendar repair require human action outside this tool.

## Zones
I'm not a lawyer and nothing I say here is legal advice.

- **Zone 1 (Design boundary, owned by Sharpr build lead):** Implemented and enforced in `lib/` and `scripts/` (schema allowlisting, non-echo of `transcript_excerpt`/`label`/`customer_ref`, zero write/send tools, explicit kill switch).
- **Zone 2 (Technical standards & operational controls, flagged to deployment/security lead and Fernhill salon manager before live use):** Read-only booking-API credential scoping, UK/EEA hosting selection, payload-free operational logging, retention/access limits on `customer_ref` (pseudonymous, not anonymised), and snapshot integrity checks.
- **Zone 3 (Legal judgments, flagged to qualified legal counsel before any live deployment; none resolved here):** EU AI Act Art. 50 scope on the upstream booking agent; UK/EU GDPR data protection impact assessment for appointment data; UK PECR / US TCPA / A2P 10DLC consent for live notifications; Singapore PDPA / Japan APPI / China PIPL cross-border transfer rules.

## Regional screen
Every cell below: **flag for counsel, not legal advice.** Verify current guidance. Privacy rows inherit showcase defaults (`Synthetic data only: yes`, `AI use disclosed: yes`, `Human approval before send: yes`, `no automated decision with legal or similar effect`, processor/hosting stated).

| Regime | Applies to a showcase build? | What triggers it | Minimum controls | README disclosure wording |
|---|---|---|---|---|
| **EU AI Act** | Not directly to the checker (code-only deterministic diff, not an AI system); on for the surrounding public/voice/chat booking agent. Flag for counsel, not legal advice. | Bot chat or voice receptionist; high-risk or prohibited practices (employment, credit, biometrics, workplace emotion recognition). Art. 50 transparency applied from 2 Aug 2026 (50(2) catch-up ended 2 Dec 2026). Flag for counsel, not legal advice. | Disclose AI interaction up front on the upstream booking agent; do not build high-risk or prohibited cases. Flag for counsel, not legal advice. | "You are talking to an automated assistant. A person reviews anything sent or decided." |
| **EU GDPR** | Only if processing EEA personal data (none in this synthetic demo). Flag for counsel, not legal advice. | Identifying data of someone in the EEA; a real salon's appointment data is personal data. Flag for counsel, not legal advice. | Synthetic demo only; keep real health/client notes out of the demo; treat `customer_ref` as pseudonymous (not anonymised); never read `transcript_excerpt`; counsel review for data handling before live use. Flag for counsel, not legal advice. | "Demo data is made up. Do not enter real personal data. Processor: [name]. Hosting: [region]." |
| **UK GDPR and ICO** | Only if processing UK personal data (none in this synthetic demo). Flag for counsel, not legal advice. | Identifying data of someone in the UK; real Fernhill Hair Studio appointment data is personal data. Flag for counsel, not legal advice. | Synthetic demo only; keep real client notes out of the demo; verify current ICO guidance and counsel sign-off before live salon use. Flag for counsel, not legal advice. | "Demo data is made up. Do not enter real personal data. Hosting: Local Node.js CLI only (live UK install would specify UK/EEA hosting)." |
| **UK PECR** | Only if sending SMS/email or using non-essential cookies (none here). Flag for counsel, not legal advice. | Electronic messages; public-page tracking. Flag for counsel, not legal advice. | No live sends or tracking in this demo; opt-out and human approval required in any live install. Flag for counsel, not legal advice. | "This demo never sends a live message. A real install messages only after a person approves, with an opt-out." |
| **US state privacy (CCPA/CPRA and similar)** | Only if collecting personal information of covered-state residents (none here). Flag for counsel, not legal advice. | Collecting or sharing covered personal information. Flag for counsel, not legal advice. | Synthetic fixtures only; counsel review before collecting live data. Flag for counsel, not legal advice. | "Demo data is made up. Do not enter real personal information." |
| **US FTC Act s.5** | Yes: repo and showcase pages make public claims about the build. Flag for counsel, not legal advice. | Claims about what the build does or saves. Flag for counsel, not legal advice. | Publish only measured synthetic results, state limits clearly, and label projections/estimates. Flag for counsel, not legal advice. | "Figures come from our test set on a made-up business, not from a client." |
| **US TCPA and A2P 10DLC** | Only if calling or texting US numbers (none here). Flag for counsel, not legal advice. | SMS or calls to US numbers. Flag for counsel, not legal advice. | No live texts/calls; no real US numbers; consent and sender registration required before live US messaging. Flag for counsel, not legal advice. | "This demo does not send texts. A real US install needs consent and sender registration first." |
| **Singapore PDPA, Japan APPI, China PIPL** | Only if processing, hosting, or transferring personal data linked to these jurisdictions (none here). Flag for counsel, not legal advice. | Personal data or cross-border transfers touching Singapore, Japan, or China (PIPL has strict cross-border transfer rules). Flag for counsel, not legal advice. | Stop and refer to counsel before any live path touches these jurisdictions; state actual hosting region. Flag for counsel, not legal advice. | "Demo data is made up. Hosting: Local CLI only. A real install in these countries needs a legal review first." |

## Residual risk
1. **Snapshot and claim trust:** `btc-1` cannot verify whether the upstream agent lied in `claim` relative to the conversation (`transcript_excerpt` is not read) or whether a future calendar adapter returned stale/fabricated snapshots.
2. **Collateral attribution:** `COLLATERAL_CHANGE` detects unexpected changes to other appointments between snapshots, not who caused them (agent vs human receptionist).
3. **Data protection in live salon use:** Even without client notes, real appointment times, services and stylist names are personal data; real deployment is blocked until counsel reviews UK GDPR handling and a data protection impact assessment is done.

## Kill switch
- **Capability boundary:** Single pause environment variable `BOOKING_CHECK_PAUSED` checked in `decide(input, env)` **before** input validation.
- **Exact contract:** Runs only when `env.BOOKING_CHECK_PAUSED === "false"`. Every other value fails closed to `{"spec_version":"btc-1","decision":"ALERT","reasons":["PAUSED"],"booking_id":null,"human_required":true,"actions_taken":[]}`.
- **Measured verification (`[measured in our run]`):** Ran across `11` variants in [build1-killswitch.txt](evidence/rerun/build1-killswitch.txt) (`UNSET`, `''`, `False`, ` false`, `false\n`, `0`, `no`, `FALSE`, `true`, `false ` -> all paused; only `false` -> ran) and unit tests `T093`-`T100`.
