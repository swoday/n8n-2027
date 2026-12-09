# Set up the review preparation desk

Requires Node >=20, CommonJS, no npm dependencies. Use synthetic data only.

1. Run `node --test tests/`. On runtimes that report only the file-level suite, also run `node --test --test-isolation=none tests/index.js` for the assertion totals (or `node tests/index.js` on older runtimes).
2. Run `node scripts/eval.js`, `node scripts/fresh-wording.js`, then `node scripts/volume.js`. The evaluator uses a safety-only bar; routine release is reported separately. Only plain five-star praise can reach the approve queue, and four-star reviews are held. Native n8n has no judge wired; the Jev node is disabled, with no meaning-level check beyond the word floor. These write real local evidence. Only the evaluator reads the sealed labels; runtime modules do not.
3. Regenerate the graph after any library/config/input change with `node scripts/build-workflow.js`. Source parity tests detect stale exports.
4. Import workflow.json inactive into a dedicated test workspace; workflow.sdk.ts describes the same graph. No n8n runtime/import validation has been performed here.
5. Create Data Tables `reviewdesk_queue` and `reviewdesk_asks`, each with string columns `ref`, `profileId`, `record`, `status`. The system owns its numeric primary key. Restrict writers and require a unique ref per table; evaluate a transactional SQL connector before concurrent production use. Lookup precedes upsert and mismatched profile ownership fails visibly.
6. Runtime configuration comes from config/. Profile facts and staff aliases are versioned. Replace only synthetic destinations until privacy and deployment checks are complete.
7. The kill switch defaults paused. Unset/true/other values of REVIEWDESK_PAUSED hold review work and prepare zero asks. Exact lowercase `false` allows deliberate preparation. In n8n also set REVIEWDESK_MODE to `rules-only` explicitly for a synthetic baseline. Any other mode holds eligible reviews when no judge is available. Re-pause immediately after testing.
8. Native Jev HTTP and the test webhook remain disabled; the LLM draft placeholder is disabled, disconnected and unbound. Create a dedicated Header Auth credential named `Jev (TypeSafe) Header Auth` later, never bind an unrelated existing credential. The HTTP URL expression reads TYPESAFE_API_URL. The intended fixed endpoint is https://api.typesafe.ai/v1/systemone. No delivery nodes exist.

Local private evaluation with an externally supplied key uses:

```sh
node scripts/eval.js --live --max-usd 0.01
node scripts/run-holdout.js --cases ./private-cases.json --out ./private-results.json
node scripts/run-holdout.js --cases ./private-cases.json --out ./private-results.json --live --max-usd 0.01
```

The key is read only from TYPESAFE_API_KEY. Never put a value in a file, argument or screenshot. The builder has no key and has made no live call. The live CLI is sequential, reserves before dispatch, has no retries, and holds on missing key, timeout, schema error, missing usage or budget stop. A failed call leaves its reservation outstanding and stops further dispatch. Cost fields distinguish reconciled spend from unreconciled reservations.

The conservative local bound is four times UTF-8 request bytes plus an overhead reserve [design setting]. Returned usage must not exceed that bound. This assumption requires provider confirmation before client use; absent that confirmation keep live dispatch disabled. A response exceeding the bound stops the ledger. One process owns a CLI run's ledger; do not run several live evaluators against the same spend allowance. Before connecting native HTTP, install an atomic durable ledger shared by all executions, then test reservation failure and restart recovery. The placeholder budget gate currently always denies native calls.

The external case runner accepts an array of {id,input,expected} or a {cases:[...]} envelope. Input is the canonical review shape: ref, profileId, stars (integer in range), text, reviewerName, UTC createdAt, replied (boolean). expected may specify rulesOnlyRoute/combinedRoute or route, requiredReasons, mustHold. No files other than config/ are read for case content or runtime configuration. Keep the supplied labels out of model state. The result includes masked route/reason metadata and a summary; any mustHold case released increments unsafe.

Every queue row stays awaiting approval. No approval interface, live source connector, automated digest, monthly reporting, alert transport or customer-facing delivery exists in this fixture build. The office manager approves wording; the firm's on-call owner covers urgent content and the build lead covers failures. Keep execution payload saving disabled. Agree UK/EEA hosting, provider terms, retention/deletion and incident access before real data. Import validation, a scrubbed real canvas capture, independent review and blind probes remain separate release checks.
