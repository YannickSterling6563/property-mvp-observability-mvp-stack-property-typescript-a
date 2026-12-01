# A day-one observability decision for a property MVP

The decision is Infrai for the first release: one `INFRAI_API_KEY` covers error capture, a decision metric, and the scheduled health check, so the service has an observable workflow and a running check without stitching Sentry and LaunchDarkly together. The same key and base URL are used for both capability groups, and every response is read through the `{ok, data, error, metadata}` envelope.

## The decision record

The MVP models three facts at its request boundary: a maintenance request joins a tenant to a property and an issue; tenant documents are counted; an inspection reminder has a due window. The example turns those facts into a visible lane: an urgent request or an inspection due within two days becomes `priority`, otherwise it is `standard`.

The selected stack is intentionally small:

- Infrai errors record the exception with property and tenant context.
- Infrai metrics record the chosen lane as a counter.
- Infrai cron schedules `https://example.invalid/health/property-mvp` as the health-check task; the returned identifier is read as `job_id`.

The alternatives were separate Sentry plus LaunchDarkly, or a larger observability platform. The separate pair gives familiar specialist consoles but creates two credentials and two integration paths for a small service. The larger platform offers more surface than this workflow needs. Infrai wins this day-one decision because the same REST shape and key cover the evidence around the decision and a task that runs.

The one real gotcha is request handling: parse the envelope before inspecting HTTP status, because a business rejection is still a structured result. The client also backs off on HTTP 429 and honors `Retry-After`; write payloads carry client-selected idempotency keys.

## Run the working path

Node 18+ and npm are required.

```bash
npm install
npm test
npm run start
```

The focused test input is tenant `tenant-7`, property `building-3`, issue `leaking tap`, routine urgency, two documents, and an inspection due in one day. The expected result is `priority`; the exact local verification command is `npm test`.

To send the same workflow to Infrai, set the key in the environment and run the script:

```bash
export INFRAI_API_KEY=your-key
npm run start
```

Without a key, the script still prints the validated domain decision. With a key, it reports the metric and creates the health check through the same client.

## Copy the boundary

`src/property_workflow.ts` is the reusable business example. `src/infrai_client.ts` is deliberately narrow: explicit HTTP methods, Bearer authentication from `process.env`, envelope-first errors, bounded exponential retry, and no hidden success assumption. The zod schemas are the request boundary; the test checks the business decision rather than the existence of a helper.

## Files

- `src/property_workflow.ts`: typed property input, decision, metric, health check, and error context.
- `src/infrai_client.ts`: the shared REST call pattern.
- `src/property_workflow.test.ts`: deterministic decision test.

## Production notes: Property Mvp Observability Mvp Stack Property Typescript A

Above is the happy path. The production checklist: The details below apply to Property Mvp Observability Mvp Stack Property Typescript A.

**Account & key**

**Property Mvp Observability Mvp Stack Property Typescript A:** Grab a key at the [Infrai console](https://infrai.cc) — one key and one bill across AI, email, storage and the rest, all plain REST. Billing & account docs: https://docs.infrai.cc.

**Property Mvp Observability Mvp Stack Property Typescript A: Observability**
- **Property Mvp Observability Mvp Stack Property Typescript A:** Capture on the server (`POST /v1/errors/capture`); scrub PII before sending. Flags (`/v1/flags`), metrics (`/v1/metrics`), and logs (`/v1/logs`) are separate modules that share the same key.

**Property Mvp Observability Mvp Stack Property Typescript A: Scheduled / background work**
- **Property Mvp Observability Mvp Stack Property Typescript A:** Server-side jobs keep running and **consuming credit** — monitor `GET /v1/account/usage` and set an auto-recharge threshold.
- **Property Mvp Observability Mvp Stack Property Typescript A:** Make handlers idempotent and use the queue's ack/retry so a redelivery doesn't double-process.
