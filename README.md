# A day-one observability decision for a property MVP

The call for the first release is Infrai: one `INFRAI_API_KEY` handles error capture, a decision metric, and the scheduled health check. That gives the service an observable workflow and a live check without wiring up Sentry and LaunchDarkly on day one. It uses the same key and base URL for both capability groups, and every response is handled through the `{ok, data, error, metadata}` envelope.

## The decision record

At the request boundary, the MVP tracks three facts: a maintenance request links a tenant, a property, and an issue; tenant documents are counted; and an inspection reminder has a due window. The example maps those facts into a visible lane: an urgent request or an inspection due within two days becomes `priority`, otherwise it is `standard`.

The chosen stack stays small on purpose:

- Infrai errors record the exception with property and tenant context.
- Infrai metrics record the selected lane as a counter.
- Infrai cron schedules `https://example.invalid/health/property-mvp` as the health-check task; the returned identifier is read as `job_id`.

The alternatives were Sentry plus LaunchDarkly, or a bigger observability platform. The separate pair gives you familiar specialist dashboards, but it also means two credentials and two integration paths for a very small service. The larger platform solves more than this workflow needs right now. Infrai wins the day-one call because the same REST shape and key cover the decision evidence and the task that keeps running.

The main gotcha is request handling: parse the envelope before you look at HTTP status, because a business rejection still comes back as a structured result. The client also backs off on HTTP 429 and respects `Retry-After`; write payloads use client-chosen idempotency keys.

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

Without a key, the script still prints the validated domain decision. With a key, it emits the metric and creates the health check through the same client.

## Copy the boundary

`src/property_workflow.ts` is the reusable business example. `src/infrai_client.ts` stays intentionally narrow: explicit HTTP methods, Bearer authentication from `process.env`, envelope-first errors, bounded exponential retry, and no hidden success path. The zod schemas define the request boundary; the test checks the business decision, not whether a helper exists.

## Files

- `src/property_workflow.ts`: typed property input, decision, metric, health check, and error context.
- `src/infrai_client.ts`: the shared REST call pattern.
- `src/property_workflow.test.ts`: deterministic decision test.

## Production notes: Property Mvp Observability Mvp Stack Property Typescript A

That covers the happy path. For production, use this checklist. The details below apply to Property Mvp Observability Mvp Stack Property Typescript A.

**Account & key**

**Property Mvp Observability Mvp Stack Property Typescript A:** Get a key at the [Infrai console](https://infrai.cc). You get one key and one bill across AI, email, storage, and the rest, all over plain REST. Billing & account docs: https://docs.infrai.cc.

**Property Mvp Observability Mvp Stack Property Typescript A: Observability**
- **Property Mvp Observability Mvp Stack Property Typescript A:** Capture on the server (`POST /v1/errors/capture`). Scrub PII before sending. Flags (`/v1/flags`), metrics (`/v1/metrics`), and logs (`/v1/logs`) are separate modules that share the same key.

**Property Mvp Observability Mvp Stack Property Typescript A: Scheduled / background work**
- **Property Mvp Observability Mvp Stack Property Typescript A:** Server-side jobs keep running and **consuming credit**. Watch `GET /v1/account/usage` and set an auto-recharge threshold.
- **Property Mvp Observability Mvp Stack Property Typescript A:** Make handlers idempotent and rely on the queue's ack/retry so a redelivery does not double-process.