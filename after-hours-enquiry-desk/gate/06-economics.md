# P6: AI Economics (Cost and Impact)

Cost per run method: average of each run
Cost per run: live USD input_tokens × 0.042 / 1e6; per-call cap USD 0.01; measured live average is recorded by the maintainer separately
Monthly estimate: illustrative 300 enquiries × 500 input tokens × USD 0.042 / 1e6 = USD 0.0063, excluding retries and fixed hosting
Range floor: USD 0 incremental model spend for code-settled enquiries; fixed hosting bill remains committed
Range ceiling: illustrative 300 enquiries × three accepted-cap attempts × USD 0.01 = USD 9; scenario only, not an enforced n8n billing ceiling
Y unit: enquiries acknowledged out of hours

Offline stub usage is synthetic and is not billed. `evidence/eval-results.json` records mean run duration and modeled USD usage; no GBP conversion is invented. The maintainer's live run must replace the illustrative usage assumption with measured probabilities, tokens and timing. The eval/calibration ledger stops before a new reservation would exceed USD 0.25; a missing-usage failure conservatively consumes its USD 0.01 reservation. Per-workflow retries are bounded at two and are selective for HTTP 429/5xx.

Update (1 Dec 2026, Europe/London): the live run has since been recorded (see README Results and evidence/eval-live-r5.txt). Measured cost: about USD 0.000011 per enquiry.

n8n has a USD 0.01 per-call usage acceptance cap checked after the response, and no reservation ledger or running spend ceiling. Rejected/missing usage does not undo billing; the USD 0.25 cumulative ledger exists only in library evaluation/calibration runs. The illustrative monthly range assumes each attempt stays at or below accepted usage.

Hosting remains on the committed Sharpr self-hosted n8n bill; deployment allocation and email-provider fees are separate and unmeasured. No client revenue/adoption outcome is claimed. Sold as the web-form module of Missed-call speed-to-lead; offer menu pending (the team). Pre-launch status: Estimate. Scale / Hold / Fix / Kill awaits 30 days of live operational evidence and owner review.

## Cost per run

Use the mean of actual per-case ledger deltas, including retries and conservatively reserved failures. The maintainer records live averages separately; USD prices are not converted to GBP without an exchange-rate assumption.

## Monthly range

At an illustrative 300 unresolved enquiries/month and 500 input tokens/request: USD 0.0063 before retries. Actual code-settled traffic costs zero model tokens; the cap scenario is USD 9 for 300 enquiries each consuming three USD 0.01 attempts. Fixed hosting and future messaging are separate. These are scenarios, not observed outcomes.

## Value unit

Y is enquiries acknowledged out of hours. The fictional demo has no live business outcome or adoption proof. Status is Estimate; Scale / Hold / Fix / Kill waits for operational evidence.
