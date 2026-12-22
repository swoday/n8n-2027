# n8n test, 22 December 2026

An n8n version was built and imported as an inactive copy with no credentials. It failed its one manual test and is withheld from this repository, together with the script that generates it.

With a clean synthetic ticket:

- The safety node stopped responding and n8n aborted it after about 60 seconds.
- n8n then passed the raw, unchecked ticket on to the Output node and marked the run successful. The failure card never ran. There was no READY status, but nothing marked the ticket as held either.

Cause, reproduced offline: n8n's Code runner replaces Object.getPrototypeOf with a function that always returns a new object. The prototype loop in lib/adapters.js then never ends. n8n also disables Object.defineProperty, which on its own makes a clean ticket hold as invalid. The offline tests used a sandbox without these two restrictions, so they missed it.

The Node.js scripts are unaffected: all measured results come from them. A later n8n version would need the engine to work under those restrictions, an Output step that holds anything that is not a valid engine result, and passing tests with one clean ticket, one risky ticket and one forced failure.

The tested copy differed from the generated file in three small ways: the credential name on the disabled judge node was removed, stub URLs were replaced with example.invalid addresses, and the disabled data table node was a no-op. The safety engine code was identical.
