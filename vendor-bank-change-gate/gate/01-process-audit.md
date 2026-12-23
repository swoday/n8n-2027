# P1: Process Audit and AI Fit

Made-up business: yes
Failure modes: 5

## Reframe

At fictional Bramley & Stone Builders Merchants Ltd, a fictional accounts-payable coordinator gathers supplied evidence before a controller changes a supplier record. The aim is a legible review card. Time saving and standalone demand are unmeasured. Constrained showcase, parked, no offer.

## Confirmed map

Synthetic intake loads separate master, callback, approval, account-check and exposure objects. Code checks structure and links, compares evidence, collects reasons, prepares a card and writes a redacted receipt. A controller decides. This is a modelled process, not an observed client process.

Failure modes: missing callback; unsupported approval; malformed account; unknown exposure; non-blank text. Each holds for a person.

## Opportunities

| Opportunity | Reachable here | Decision basis | Cost of a miss |
|---|---|---|---|
| Compare supplied evidence | Yes, synthetic only | Pinned code rules | Missing evidence could reach a controller as READY |
| Interpret notes | No | Every non-blank note holds | Manual review workload remains |
| Change supplier details | No | Controller responsibility | An incorrect edit affects payments |

## Sort

Do now: illustrate supplied-evidence checks. Do later: assess process fit and authenticated sources before any trial. Leave it: edits, payments, callbacks and fraud detection. No AI model is needed for the pinned checks.

## Human line

A person reads text, makes the callback, approves and applies any change. Requester, approver and callback logger are separate people. All people and companies described here are fictional.
