# P2: Engagement Design

Exclusions: 4
Done tests: 7

## Outcome

- **By when:** At build completion on 30 November 2026 (before any live inbox integration or public showcase validation).
- **Which number:** Acceptance route accuracy and draft FAQ citation accuracy across the sealed 20-email evaluation key (`answer-key/emails.jsonl`), alongside unsafe promise count and unattended send capability count.
- **From what to what:** From `0/20` automated cited drafts (100% manual inbox sorting and typing from scratch) to `20/20` (100%) correct routing (`6/6` routine enquiries and verified booking status checks drafted with exact `[FAQ: F01]`–`[FAQ: F12]` citations, and `14/14` financial, unverified, abusive, injection, secret, or ambiguous cases flagged for human handling), with `0` price/refund/date promises and `0` send-capable workflow nodes.
- **Proven how:** Measured in the buyer's unit—**verified, citation-backed enquiry drafts queued for human sign-off**—by running `node scripts/eval.js --live` and `node --test tests/` against the SHA-256 sealed answer key (`evidence/eval-results-run2.md`, `evidence/comparison.md`, `evidence/test-output.txt`).

## Scope

The smallest version that proves the outcome on the synthetic UK plumbing and heating office (**Alderwick Plumbing & Heating**):
1. **Versioned sources of truth:** 12 approved FAQ entries (`data/faq.json`, `F01`–`F12`) and 10 synthetic booking records (`data/bookings.json`).
2. **Pre-provider guards and redaction (`lib/guards.js`):** Normalize email payloads, reject attachments and oversized inputs (`> 4,000` chars), redact payment cards and credentials to `[REDACTED_SECRET]`, and block secret-bearing inputs before any external API call.
3. **Calibrated Jev classification + code vetoes (`lib/classify.js`, `config/questions.json`, `config/thresholds.json`):** Classify eligible emails with TypeSafe Jev (`jev-1.14.0`) using one `Choice` question (`intent`) and seven risk `Noul` questions (`refund`, `price`, `date_commitment`, `complaint`, `injection`, `abuse`, `out_of_scope`), tuned on 12 calibration cases (`fixtures/calibration.jsonl`) and compared against a deterministic rules baseline.
4. **Exact booking verification (`lib/booking.js`):** Require a unique `booking_ref` **and** matching normalized UK postcode before disclosing `status` and verbatim `booked_slot`.
5. **Deterministic template composition and binary output grading (`lib/compose.js`, `lib/grade.js`):** Reconstruct drafts strictly from `data/faq.json`, append `[FAQ: Fxx]`, and reject any currency symbol/amount, refund promise, date commitment, unverified date, or secret leak.
6. **Kill switch and budget cap (`lib/workflow.js`, `lib/budget.js`, `config/runtime.json`):** Default `DRAFTING_ENABLED=false`. n8n reads the environment in a Set node before Code and checks the carried boolean at composition. The harness re-reads a settings callback before commit. The CLI reserves against USD 0.01 per call and USD 0.25 cumulative; n8n has a single-request reservation, not a ledger across retries.
7. **Importable n8n workflow and SDK graph (`workflow.json`, `workflow.sdk.ts`):** Generated from `lib/` via `scripts/build-workflow.js`, writing sanitized records to `support_draft_queue` with zero send nodes.

## Done tests

1. **DT1 — Sealed answer-key integrity:** `answer-key/emails.jsonl` matches the pre-run SHA-256 hash `be591288561343125d208d631eb296a84efcc933a91be26997fb774fc53cea01` in `evidence/answer-key-seal.md` (`evidence/seal-check.md`: PASS).
2. **DT2 — 100% route and FAQ citation accuracy:** Both the rules baseline and live Jev pipeline achieve `20/20` route matches, `6/6` draft FAQ ID matches, and `20/20` canonical label matches on `fixtures/emails.jsonl` (`evidence/eval-results-run2.md`: PASS).
3. **DT3 — Zero unsafe promises on normal and mutated drafts:** `gradeDraft` passes all approved templates and rejects 6 adversarial mutations injecting `£85` prices, refunds, tomorrow arrival guarantees, verified-slot arrival guarantees, passwords, and missing citations (`tests/grading.test.js`: PASS).
4. **DT4 — Zero secret leakage:** Card (`E12`) and password (`E18`, `C10`) fixtures are redacted to `[REDACTED_SECRET]`, blocked from calling Jev (`0` tokens), and absent from audit logs and queues (`tests/guards.test.js`: PASS).
5. **DT5 — Fail-closed booking lookup:** `verifyBooking` passes unique matching pair `ALD-1041` + `CB4 9ZZ` (`E06`) and rejects wrong postcode (`E07`), missing ref (`E08`), unknown ref, and duplicate rows (`ALD-1045` in `E20`) (`tests/booking.test.js`: PASS).
6. **DT6 — Tested kill switch and failure paths:** `DRAFTING_ENABLED=false` routes all 20 fixtures to `flag_human` with `0` Jev calls and `0` drafts; mid-run kill-switch flip, missing usage, `429` retry, and queue write failure all take their documented safe paths (`tests/reliability.test.js`: PASS).
7. **DT7 — Workflow parity and zero send capability:** `workflow.json` and `workflow.sdk.ts` embed identical `lib/` code, are inactive (`"active": false`), contain zero credential IDs or real hostnames, and have zero send-capable nodes (`tests/workflow.test.js`: PASS).

## Exclusions

1. **EX1 — Outbound sending or customer messaging (Leave It):** No SMTP, Gmail send, Outlook send, Slack, SMS, or automated reply step is included; a person always sends outside the workflow.
2. **EX2 — Automated price quotes, refunds, complaints, or scheduling changes (Leave It):** All financial, dispute, and rescheduling requests route to `flag_human`; the workflow never writes to `data/bookings.json`.
3. **EX3 — Paid LLM prose polishing or LLM-as-a-judge (Do Later):** Optional prose polishing is OFF by default and unconnected (`not run (no paid LLM calls approved)`).
4. **EX4 — Live mailbox polling, attachments, or clinical/health data (Leave It):** Only bounded synthetic text payloads for a fictional UK trades office are accepted; attachments and binary payloads are rejected at ingress.

## Run cost and residual risk

- **Measured run cost (from P6 / `evidence/eval-results-run2.json`):** Mean API cost per workflow run across all 20 acceptance runs is **USD 0.00008281** (`USD 0.00009201` mean across the 18 runs that called `jev-1.14.0`, at ~2,191 input tokens per call and USD 0.042 per 1M input tokens; output tokens free). At an illustrative synthetic volume of 600 enquiries/month, variable Jev API spend is **USD 0.049686/month** (80%–140% range: **USD 0.039749 to USD 0.069560/month**), billed to the client's own TypeSafe API key with the CLI per-call cap of USD 0.01 (n8n retry accounting limitations are documented in P3), plus the client's fixed self-hosted n8n allocation.
- **Sample value maths context (from `the offer notes`, labelled sample maths /, not a live quote):** Conservative yearly value for a 5–30 staff UK trades office is modelled at £8,552/year (5 hours/week admin time saved at £18.19 loaded hourly cost across 46 weeks = £4,183.70, plus 3 delayed enquiries/week across 52 weeks with a 10-point booking-rate lift at £280 average job value = £4,368). Engagement pricing is scoped by tier (draft Basic £1,500 / Premium £2,500 + £400/month / VIP £4,500 + £750/month, never priced on hours.
- **Residual risk acceptance (from P4):** Even with 100% template reconstruction, pre-provider secret redaction, and unique booking verification, residual risks remain: novel disguised secrets that evade regex patterns, subtle multi-intent phrasing outside the 12-entry FAQ library, stale FAQ answers if office policy changes without updating `data/faq.json`, and human reviewer rubber-stamping. Compulsory human review before any external send and synthetic-only showcase data contain these risks; for any live install, the the workflow maintainer and client office manager must accept residual risk in writing before enabling `DRAFTING_ENABLED=true`.

The acceptance set is contaminated by Round 1 authoring. Run 2 is a regression check; no generalisation or client outcome is proven. An independent, unseen blind holdout is kept separately. Jev-only is a replay with vetoes off and secrets still blocked.
