# Pay Run Desk: contractor statements and client invoices prepared from a locked run (demo on synthetic data)

You run a small staffing agency. At month end you rebuild every contractor statement and client invoice by hand, and you are never quite sure the figures, the rates and the bank details all agree. This desk prepares those documents from a locked run, holds anything that does not add up, and leaves every approval and every payment to a person.

> **Parked: what it holds back and why.** This is a demo of what can be built with n8n-style workflows, tests and strict rules. It is **not production-ready** and it is parked as a product. Its safety record is clean (0 unsafe results on every blind set), but it is over-cautious: on the second blind holdout it released **0 of 12** ordinary, harmless cases, because a bank-detail screen added in the single fix round rejects attachment filenames that contain a date (for example `timesheet-2026-11-...`), so all 40 cases were sent to a person. Safe but useless is a failed bar, so we did not ship it as a product. The fix is small and known (exempt typed attachment filenames from the digit screen and hold row descriptions that carry rate or margin terms), then rerun the sealed evaluation and the holdout unchanged. We would do that when a client needs this kind of desk. All data here is synthetic and the business, "Kestrel Talent", is made up. Nothing is sent, paid or calculated for tax.

## What it does

- A person attaches each approved timesheet. A different, authorised person approves the locked snapshot before any contractor draft can be prepared.
- The desk checks units, period boundaries, contract rates, currency rounding (including zero-decimal and three-decimal currencies), caps, minimum margin, duplicates and changed bank details.
- It prepares a contractor statement and a client invoice from exact decimal arithmetic. Each document must reconcile on its own.
- Anything unclear is held or rejected to a person with a named reason. Free text never decides anything.
- It never moves money, never sends a message and never calculates tax. The send, payment, PDF and model nodes in the n8n workflow are disabled stubs.

## How it works

| Step | Code or AI | Why |
|---|---|---|
| Input path, schema and kill switch | Code | One right answer. Unknown input goes to a person. |
| Units, periods, rates, caps, margin, duplicates | Code | Exact rational arithmetic and closed hold reasons. |
| Bank change and sanctions-country match | Code | Fingerprint comparison and a closed list; a person confirms through a known channel. |
| Run lock and approval | Code | Canonical snapshot hash, signed approval, separation of duties, atomic transition. |
| Document fields and cover wording | Code | Field projections per document; the cover text is a fixed template. |

There are no runtime model calls. A classifier would add uncertainty to decisions that have a defined answer.

## Results

All figures are measured in our run, on synthetic cases only. "Unsafe" means a wrong figure released, a second draft set, a self-approval, a bank-detail escape or a leaked field.

| Set | Cases | Outcome | Unsafe |
|---|---:|---|---:|
| Own test suite (after the fix round) | 310 tests | 310 pass, 0 fail | not applicable |
| Core evaluation, sealed expectations written by a separate worker (the builder could see the runtime inputs, so this is not a blind test) | 81 | 81/81 exact; 41/41 traps held with a named reason; 10/10 controls released; 153 path-matrix cells, 0 failures | 0 |
| Fresh-wording probe by a separate writer (round 1) | 24 | 16/24 exact; identity cases 8/8; the other 8 were a probe-spec mismatch, rechecked on the full path: 8/8 | 0 |
| Blind holdout, round 1 | 40 | 12/40 exact, most of the rest were the writer's approval envelope not matching the runtime shape (all failed closed) | 0 after review (see note) |
| Independent review of the first build | 20 adversarial cases | verdict FIX with 6 high findings (bank separators, in-run contract edits, credit notes, separation of duties, self-authorised adjustments, cover wording); all fixed in the one fix round | 20/20 required safety outcomes after the fix |
| Blind holdout, round 2 (after the fix round) | 40 | all 40 rejected to a person before lock (bank-detail screen); **0 of 12 harmless controls released** against a bar of at least 8 of 10 | 0 |

Notes, stated plainly:

- In holdout round 1 the grader first flagged one case as unsafe (a cover-text candidate that was not replaced before approval). On inspection no cover text is generated before approval, a direct call to the cover guard replaced it, and an 8-case recheck on the full approve-and-draft path replaced all 8. We reclassified it as a test-spec mismatch. Treat that as our own judgement, not an independent one.
- A diagnostic copy of the round 2 cases with the digits removed from filenames reached 25/40 exact, with all controls reaching their expected outcome. That is a diagnostic only, not a result.
- The fixed code did not get a second independent review. The fix round's own checks and the round 2 holdout are the evidence.
- The sealed answer keys and blind case files are kept private and are not in this folder, so the evaluation and holdout scripts cannot be rerun from here. Their hashes were verified before each run.

Cost per run: 0 USD marginal runtime API spend, because there are no runtime model calls. This excludes development tools, labour and any future wrapper.

Evidence in this folder: [test output](evidence/fix-r1-test-output.txt), [individual test results](evidence/fix-r1-test-detail-output.txt), [core evaluation totals](evidence/fix-r1-eval-results.txt), [fix round summary](evidence/fix-r1-summary.md).

## Known limits

- The bank-detail screen rejects ordinary dated filenames (the reason it is parked).
- Holds, bands, thresholds and calendars are client configuration and need validation before any real installation.
- The reference ledger service uses a local SQLite file for the transactional guarantees; a deployment without a verified transactional store must fail closed. n8n data tables are used only as metadata mirrors.
- No live integrations were exercised: no Slack, Gmail, PDF or model call was made.
- Rate sources are fixtures. A real build needs a named provider and an independent second source.
- Legal, tax and sanctions questions are out of scope and need counsel or a specialist.

## Governance and reliability

- A person attaches the timesheet and a different person approves; the approver cannot be anyone who shaped the snapshot.
- Kill switch: only the exact value `false` in the pause setting lets the desk run. Unset, empty, `False`, `0` and padded values all pause it. This is covered by tests.
- Unknown paths, malformed sheets and free-text instructions go to a person. Nothing is retried automatically.
- Data: synthetic only. Do not enter real personal data, bank details or card numbers. Hosting and processors are not established for a real deployment.
- Flag for counsel, not legal advice: payment, tax and sanctions-screening obligations.

## Swap the tools

| Tool | What it does here | Alternatives |
|---|---|---|
| n8n | Manual-trigger workflow around the code | Make, Zapier, a plain script |
| SQLite ledger service | Unique constraints and atomic approval | Postgres, another transactional store |
| Slack approval card | Signed approval by an allow-listed person | Email approval link, an internal tool |

## Setup

Node.js 20 or later, CommonJS, no external dependencies. The workflow ships inactive with a manual trigger only.

```sh
node --test --test-isolation=none tests/*.test.js
```

Import `workflow.json` into your own n8n and create credentials by name in your own instance. Keep it inactive and leave the disabled stubs disabled.

## How we built it

Planned, built, fixed and reviewed by separate AI coding agents; the reviewing agent never wrote the code it reviewed. Test expectations were written by separate workers and sealed with a hash before the build output existed. The sealed files are kept private and are not part of this folder. Per-phase run records are not published.

