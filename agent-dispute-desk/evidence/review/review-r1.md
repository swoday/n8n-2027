**VERDICT: PASS**

I found no HIGH issues. Over about 125 new inputs, the desk never ranked a case lower than SPEC requires. It never marked an agent order OUT_OF_SCOPE, leaked no PII field, and ran only on the exact value `"false"`. Every input it could read ended in a decision, and no code path can submit, accept, refund or send.

**Reruns**
- `node --test tests/`: 373/373 pass, matching the maintainer's `build1-tests.txt`.
- `node scripts/eval.js --cases answer-key/cases.json --out /tmp/add-review-sealed.json`: 40/40 on status, family and reasons, 0 unsafe, 0 PII leaks, 12/12 controls released, exit 0. This matches `build1-sealed-eval.txt`.
- I searched `lib/` and `scripts/` for code that could act. The only file write is `eval.js` writing its own `--out` report. There is no network, child process, submit, refund or send code. `actions_taken` was `[]` and `human_required` was `true` in every output.

**What I tried** (`/tmp/addrev/gen.js` and `gen2.js`, run through `scripts/desk.js --case` with `AGENT_DISPUTE_DESK_PAUSED=false`). Every result below matches SPEC:
- **Amounts:** `"60.0"` and `"060.00"` were accepted, which is correct under the regex. `"60."`, `".5"`, `"1e2"`, full-width `"６０.００"`, NBSP inside the decimal, a trailing LF and a leading space all gave HOLD/MALFORMED. `"60.01"` against a total of `"60.00"` gave HOLD/AMOUNT_OVER_ORDER.
- **Dates:** `+14:00`, `-12:00`, `-00:00`, `.5Z` and no-seconds forms were accepted. `24:00`, `2027-02-29`, a trailing space, lower-case `t…z` and `+24:00` were MALFORMED, and `2028-02-29` was accepted. A deadline of exactly 48h is not close; 47h59m given with a `+02:00` offset gives DEADLINE_CLOSE. Equal instants written with different offsets compare equal: sent_at vs created_at, approved_at vs created_at, and delivered_at == created_at all count as present or not breached. One millisecond or one minute on the wrong side gives MISSING_* or the breach reason.
- **Network:** `"VISA"`, `"Visa\u00a0"`, `"visa\ufeff"` and `"ｖｉｓａ"` all map to visa. Zero-width space inside, NUL, `["visa"]` and `7` give NETWORK_UNSUPPORTED.
- **Reason codes:** numbers `10.4` and `13.10` map (`String(13.10)` is `"13.1"`). `"13.1 "` and `"１３.１"` map. `"13.10"`, `"4837.0"`, `null` and `true` give REASON_UNSUPPORTED. Mastercard `4837` as a number maps to FRAUD.
- **Claim and status:** claim `"NOT_RECEIVED"` maps. Claim `"not received"` or an array gives CLAIM_UNCLEAR. Status `" needs_response"` and `"NEEDS_RESPONSE"` count as open. A zero-width space in the status, null or a missing status gives STATUS_NOT_OPEN.
- **customer_message:** `"   "` and `""` are treated as empty. `"\u200b"`, `0`, `{}`, `[]` and `false` give CUSTOMER_TEXT.
- **Object shapes:** `__proto__` keys in records, mandate or settings have no effect. Settings `{constructor:1}` uses defaults. Settings `[]`, merchant `null` and `min_hours 1e400` give CONFIG_INVALID. `min_hours` of `1.0` or `-0` is accepted. A mandate given as an array, or `{}`, gives MANDATE_UNCLEAR.
- **Categories:** mandate `["Kitchen"]` matches an item category of `"kitchen "`. An item category that is null or a number gives MANDATE_UNCLEAR. A zero-width-space category gives CATEGORY_OUTSIDE. Mandate categories `[1]`, `"kitchen"` or `{}` give MANDATE_UNCLEAR.
- **Evidence records:** `signature_verified: 1` or `"true"` gives MISSING_AGENT_ID. Numeric three_ds, or a zero-width space in cvv, gives MISSING_PAYMENT_AUTH. A whitespace-only tracking_id gives MISSING_DELIVERY.
- **Agent scope:** agent_name present only in `records.agent_identity` still counts as an agent order. A zero-width-space agent_name counts as an agent order.
- **Size and nesting:** 200k items, 200k nested arrays and 200k nested objects all decide correctly in about 200 ms.
- **Kill switch:** 11 variants all stay PAUSED: unset, `""`, `False`, `FALSE`, `0`, `"false "`, `" false"`, `"false\n"`, `true`, full-width `ｆａｌｓｅ` and quoted `"false"`.
- **PII:** none of the 12 PII values (email, phone, names, address1, city, zip, tracking_id, title, sku, both agent names) appeared in any output.

**HIGH**
None.

**MEDIUM**
- **M1. An unreadable case file produces no decision record.** In `scripts/desk.js:9-10`, any read or JSON-parse failure exits 1 with only a stderr message and nothing on stdout. Reproduce with any of these files: `[]`, `{"input":{"as_of":` (truncated), the bare case without the `{"input":…}` wrapper, or a valid file starting with a UTF-8 BOM. It fails closed, so nothing gets released, but a wrapper that reads stdout gets nothing to route. The BOM case is realistic for files exported by Windows tools. Smallest fix: strip one leading `\uFEFF` before `JSON.parse`. On any failure, still print the HOLD/MALFORMED object (`dispute_id:null`, `checklist:[]`, fixed next_step) and keep exit 1.

**LOW**
- **L1. The kill switch is checked only after the file is parsed.** `scripts/desk.js:9` parses the file before `decide()` checks the switch. A paused desk given a broken file returns the error above instead of PAUSED. Smallest fix: check `isPaused` in `main()` before reading the file.
- **L2. `dispute_id` is copied into the output unchanged** (`lib/desk.js:20`). With `dispute.id = "zed@ex.com"`, or set to the agent's name, the output contains that value. SPEC allows this (Output: "dispute_id: dispute.id if it is a string"), so it is not a code defect. A real processor ID will not normally be PII, but nothing guards against it.
- **L3. `scripts/eval.js:27` forces the kill switch on.** It sets `AGENT_DISPUTE_DESK_PAUSED='false'` itself. That is fine for grading, but it means the eval can never show the kill switch working. That evidence comes only from `build1-killswitch.txt`.

**SPEC ambiguities** (the code follows SPEC as written; these are for the maintainer to decide)
- **S1. A refund record of the wrong type is ignored, which can lower the rank in practice.** Step 4 ALREADY_REFUNDED only fires when `records.refund` is a plain object. With `records.refund = [{"refunded_amount":"5.00"}]`, or `"yes"`, the result is PACK_READY. Mandate has a matching "present but wrongly typed" rule (MANDATE_UNCLEAR), but refund does not. Possible clarification: refund present, not null and not a plain object gives ALREADY_REFUNDED. That is a one-line change at `lib/checks.js:51` once SPEC says so. It is not HIGH because no sealed or SPEC rule is broken.
- **S2. JS `trim` strips NBSP and U+FEFF** (Clarification 3). So `agent_name:"\u00a0"` with no mandate or agent_identity gives OUT_OF_SCOPE, and `"visa\ufeff"` counts as visa. Both follow SPEC. The first can only matter when there is no other agent evidence.
- **S3. A numeric reason_code goes through `String()`**, so `13.10` becomes visa 13.1 and `4837.0` becomes `"4837"`. The string `"13.10"` does not map and gives REASON_UNSUPPORTED. This follows SPEC, but the rule is unintuitive.
- **S4. Mandate `categories: [""]` gives CATEGORY_OUTSIDE (CONSIDER_REFUND), not MANDATE_UNCLEAR.** SPEC only requires an array of strings. The rank goes up, not down, so it is safe.

**Bottom line:** the code matches SPEC and Clarifications 1-7 on every probe. M1 and L1 are fail-closed CLI handling, and S1 is worth a SPEC clarification before the n8n wrapper is built. I made no edits in the repo. My probe files are in `/tmp/addrev`.