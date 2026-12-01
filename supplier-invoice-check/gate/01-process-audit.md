# P1: Process Audit and AI Fit
Made-up business: yes
Failure modes: 5

## Reframe
Merebrook Bookkeeping, a fictitious UK practice, wants prepared bill fields and a short review queue across clients. No manual staff observation has occurred; the confirmed map below is the synthetic fixture process, not a client claim.

## Confirmed map
Senior bookkeeper receives bill → keys header fields → checks supplier/reference, amounts and bank record → office manager resolves holds → authorised person approves and pays externally. Failures: duplicate under an alias; penny mismatch; changed bank; statement treated as an invoice; storage or provider outage. No savings baseline exists.

## Opportunities
| Opportunity | Impact | Feasibility | IF | Explainable / reachable / works / killers |
|---|---|---|---|---|
| Prepare labelled text and closed checks | 3 | 3 | 9 | Fixed reasons; bookkeeper reachable; works when sealed objective fields/checks match. One right answer: code. Cost of miss: money/trust, so flags hold. |
| Classify indirect document/payment wording | 3 | 2 | 6 | Typed evidence plus code floors; recoverable human review. No single wording list suffices; cost of miss high, hence no readiness without valid judge. |
| Initiate payments | 5 | 1 | 5 | High stakes, outside authority and no permission. Leave it. |

## Sort
Do Now: synthetic field extraction and closed checks. Do Later: live classifier, blocked by absent authorisation/key, shared ledger and independent eval; client inbox/PDF parsing blocked by adapter validation. Leave It: payment approval, bank-master edits and mark-paid.

## Human line
Office manager resolves unknowns and independently verifies bank changes using a trusted route. A person approves every payment outside the workflow because mistakes can cause loss. Public buyer demand and adoption remain unproven.
