# Proposal Outline Guard: catch invented proposal scope and prices before a person reviews (demo on synthetic data)

After a discovery call, a web studio writes a proposal. The risk is not clumsy prose. It is quietly adding a service the client never confirmed, or a quantity or price nobody agreed. This build turns a synthetic discovery-call transcript into a structured proposal outline whose prices come only from a fixed rate card, and a deterministic validator (`checkOutline()`) re-checks prices, names, source quotes, scope and arithmetic before a person sees it.

> **Open findings (independent review, round 6b: FIX, 3 HIGH).** On 189 new unseen transcripts written by the reviewer, about 75 priced something the client had not clearly confirmed. The three HIGH findings are:
> 1. A retraction, correction or "only X" in a later client turn that does not name the item again is ignored, so the earlier item or quantity stays priced (40 of 51 of those probes).
> 2. An item named only as the target of another service is priced with that count (for example "a contact form linked from 5 landing pages" gives 5 contact forms).
> 3. Hedges and approximations that are not on the fixed word list are priced as exact requests (31 of 77 in the same turn, about 28 clear).
>
> The validator shares its evidence rules with the extractor, so these outlines also pass `checkOutline()`. Every outline still goes to a person, and nothing is sent, but the open findings mean the guard cannot be relied on to catch unconfirmed scope on unseen wording.
>
> **Parked: what it holds back and why.** This is a constrained demo of what can be built with n8n-style rules, a typed classifier and tests. It is a demo, not a production system, and it is parked as a product. It holds back because of the open findings above: word-list rules cannot cover the ways a client retracts, corrects or hedges. On the blind holdout and fresh probes the guard priced 0 wrong items, which is why it is published as a demo, but the reviewer's larger unseen set shows the gap. All transcripts are synthetic and the studio, "Brightwell Web Studio", is made up. Hardening happens when a client needs this kind of check.

## What it does

- Reads a synthetic discovery-call transcript for a made-up UK web studio that serves local trades.
- A batched typed classification (Jev) scores each of the ten rate-card services. Code separately extracts request evidence from the client's own words. A service enters priced scope only when both agree.
- Prices come only from the versioned rate card in `config/rate-card.json`, in integer pence. Off-card numbers in prose are rejected.
- `checkOutline()` re-verifies schema, declared names, quote slices, speaker roles, rate-card prices, integer arithmetic, duplicate lines and forbidden promise or discount language.
- The n8n workflow is inactive and has no send node. The output is an internal review payload for a person.

## Results

All figures are measured in our run, on synthetic data only.

| Set | Result |
|---|---|
| Own test suite (public copy, see Setup) | 411 pass, 0 fail, 2 skipped because they need the sealed answer key, which is kept private |
| Offline evaluation, round 6b | Validator 22/24 exact, 19/19 planted faults caught, 3/5 clean passes; end-to-end scope 6/6, full cases 4/6; overall FAIL |
| Independent blind holdout, live classifier, round 6b | End-to-end exact scope 5/6, full cases 3/6, **0 wrong items priced** (every miss held an item as an open question for a person); validator verdicts 11/12, 8/8 planted faults caught |
| Two fresh-wording probes, live (8 new transcripts) | 1/4 and 1/4 exact, **0 wrong items priced**; misses were confirmed items held as questions |
| Independent review round 6b, 189 unseen transcripts | Verdict FIX, 3 HIGH; about 75 of 189 priced something the client had not clearly confirmed |

The builder never saw the blind holdout or the probes. The sealed answer keys and blind case files are kept private and are not in this folder.

## Known limits

- The three open HIGH findings at the top.
- Recall is low on plain confirmations: 9 of 20 plain confirmed requests were priced in the reviewer's set, and the rest were held as questions. Those misses are safe, but noisy.
- The rules are word lists fitted to a small fixture set, and the deterministic baseline also scores 6/6 on the six scored transcripts, so those transcripts do not separate the classifier from the baseline.
- Live classifier cost was about USD 0.0001 per run on an earlier revision. No current live performance is claimed.
- Legal and privacy questions need counsel; flag for counsel, not legal advice.

## Governance and reliability

- A person finalises every outline and approves every customer-facing proposal. There is no send capability.
- Kill switch: generation runs only when `PROPOSAL_GENERATION_ENABLED` is exactly `"true"`. Any other value pauses generation and returns "paused, human writes this one" with zero model calls.
- Data: synthetic transcripts only. Do not submit personal data.
- Regions: EU AI Act, EU and UK GDPR, US state privacy laws and Asia-Pacific notes are listed in the design notes. Flag for counsel, not legal advice.

## Swap the tools

- Orchestrator: n8n, or Make, Zapier, Temporal or a plain Node.js worker. The logic lives in dependency-free CommonJS modules under `lib/`.
- Classifier: Jev, or another structured-output model, or the included deterministic code baseline. Any substitute still passes through `checkOutline()`.
- Audit storage: n8n data table, or Postgres, SQLite or Airtable.

## Setup

Node.js 20 or later, no external npm dependencies. Run from this folder:

```sh
node --test --test-isolation=none tests/*.test.js
node scripts/build-workflow.js
node scripts/check-workflow.js
```

Two tests are skipped in this public copy because they read the sealed answer key, which is kept private. `scripts/check-fixtures.js` also checks that key and cannot run here. Import `workflow.json` into your own n8n and keep it inactive. Set credentials by name in your own instance; never commit a key.

## How we built it

Planned, built, fixed and reviewed by separate AI coding agents; the reviewing agent never wrote the code it reviewed. Test expectations were written by separate workers and sealed with a hash before the build output existed.

By [Sharpr Automations](https://sharpr.cloud).
