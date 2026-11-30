# P6: AI Economics (Cost and Impact)

Cost per run method: average of each run
Cost per run: USD 0.00008281 all-workflow mean; USD 0.00009201 Jev-call mean (run 2)
Monthly estimate: USD 0.049686 variable API spend at illustrative 600 emails/month, plus declared fixed hosting allocation F
Range floor: USD 0.039749 variable API spend + F (80% estimate; never below fixed hosting bill)
Range ceiling: USD 0.069560 variable API spend + F (140% estimate)
Y unit: verified FAQ-grounded draft queued for human review; live volume unmeasured

## Cost per run

`evidence/eval-results-run2.json` and `evidence/eval-runs.jsonl` record 20 acceptance workflows, 18 with Jev calls and two blocked secret cases at zero API cost. The arithmetic means are computed from each workflow's own usage, not total calibration+acceptance spend divided by 20. The Jev-call mean is USD 0.00009201; all-workflow mean USD 0.00008281. Acceptance spend is USD 0.00165619; calibration+acceptance total USD 0.00266515 across 29 calls. Rules-only API cost is zero; Jev-only replays the same calls with no extra spend. LLM: not run (no paid LLM calls approved).

Dedicated credential: `Jev (TypeSafe) Header Auth`; CLI key: `TYPESAFE_API_KEY` (private environment only). Rate USD 0.042 per million input tokens, output free. CLI caps are USD 0.01 per call and USD 0.25 cumulative; missing usage is unknown and fails closed. n8n reserves once before its up-to-three automatic attempts; it has no retry spend ledger, and only final-response usage is reported. This measured low cost is not proof of a hard n8n billing cap.

Cost levers: block secrets/disabled drafting before calls, send a bounded email and compact FAQ index, use code for booking/composition/grading, and omit prose generation. All three classifiers pass the contaminated regression set; it supplies no measured justification for Jev over free rules on unseen inputs. the maintainer's blind holdout must establish that benefit.

## Monthly range

Assumption only: 600 emails/month with the acceptance mix (90% call Jev). At rounded measured mean USD 0.00008281, variable estimate is 600 × mean = USD 0.049686. Floor is 80% = USD 0.039749, ceiling 140% = USD 0.069560, each plus committed fixed hosting allocation F. At 100% Jev calls the illustrative variable spend is USD 0.055206. Hosting, actual traffic, support and human review costs are unmeasured; no real bill or savings is claimed.

## Value unit

X = measured API spend plus fixed hosting F; Y = drafts used after review, not merely classifier calls. Using the synthetic mix only, 6/20 workflows emit drafts: USD 0.00008281 / 0.30 = approximately USD 0.000276 per queued draft, before hosting and human labour. Actual accepted drafts, edits, rejections and hours saved require measurement in a real deployment. After 30 days of approved live use, the office manager role and the workflow maintainer review those figures for Scale, Hold, Fix or Kill; no adoption or savings target is promised.
