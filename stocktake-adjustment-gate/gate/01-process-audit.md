# P1: Process Audit and AI Fit

Made-up business: yes
Failure modes: 6

## Reframe

Fictional Fernhill Homeware Ltd illustrates a count-sheet handover. Every person and company is fictional. Constrained showcase, parked, no offer. A person needs a proposed-delta card before deciding what stock to change.

## Confirmed map

This is a modelled process, not an observed client process. Supplied snapshots, counts, movements, recounts, history and roles enter code. A proposal leaves. No stock is changed or message sent. Movement export headers were not checked against a live shop export.

## Opportunities

| Task | Method | Consequence of a miss |
|---|---|---|
| Join exact items and locations | Code | Wrong item proposal |
| Fold movements over the count interval | Code | Misleading expected stock |
| Check recounts, prior changes and roles | Code | Unsupported READY |
| Interpret evidence and approve changes | Person | Operational or accounting consequence |

No model is needed for the pinned comparisons. No AI model is used at run time. No judge.

## Sort

Modelled failure modes are invalid quantity, movement after count, missing recount, repeated key, prior adjustment and non-blank text. Time saved and real release rate were not measured. Establish a separate process gap before a trial.

## Human line

A person approves every READY and applies every stock change. READY is not approval to adjust stock. Title and binName wording stays unread and absent from the card; non-blank wording may reach READY. Any non-blank note, memo or Other holds. Flag real staff data for counsel and accounting questions for the client's accountant. This is never legal or accounting advice.
