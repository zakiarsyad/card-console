# Process

How to work this project with Claude Code.

## Lifecycle per milestone

1. **Spec** — re-read `PRD.md`, `ARCHITECTURE.md`, and the relevant `TASKS.md` section
2. **Build** — implement the milestone test-first where applicable (engine is unit testable)
3. **Verify** — run the app in the browser, manually step through each affected scenario
4. **Check standards** — confirm it meets `STANDARDS.md` for that milestone
5. **Check off** — mark tasks done in `TASKS.md`
6. **Commit** — one commit per milestone, Conventional Commit format (`feat: ...`)

## Starting a new session

Tell Claude: *"Read CLAUDE.md, PRD.md, ARCHITECTURE.md, PLAN.md, TASKS.md, STANDARDS.md,
DESIGN.md, SCENARIOS.md, and GLOSSARY.md. Then start at the first unchecked milestone in TASKS.md."*

Claude should not re-derive the architecture or re-design the scenarios — everything is already
decided in these docs. The job is to implement, test, and verify.

## Commit format

```
feat: scaffold — Vite + React + tokens + two-column layout
feat: static topology SVG — all 12 nodes and named paths
feat: scenario list, Run button, speed control
feat: simulation engine — runner + all 21 scenario definitions
feat: animation layer — dot movement, node pulse, CB badge
feat: log strip with auto-scroll
feat: status panel — consumer badges, DLQ count, Replay button
feat: all 21 scenarios wired and verified
feat: polish — a11y, meta, reduced-motion, favicon
feat: deploy — live URL
```

## What not to do

- Do not add features beyond what `TASKS.md` specifies for the current milestone
- Do not abstract prematurely — three similar scenario files are fine
- Do not add a backend, API calls, or environment variables
- Do not change the design tokens without updating `DESIGN.md`
- Do not write comments explaining what code does — rename instead
- Do not skip manual browser verification before marking a milestone done
- Do not add a checkout form, merchant card panel, or any decorative UI — this is an engineering demo

## Scenario definition style

Every scenario file in `src/engine/scenarios/` exports one `ScenarioDefinition`. Keep steps
granular — one `traverse` per arrow in the diagram, one `log` entry per meaningful event.
Timings at 1× should feel realistic but watchable: a 1-second backoff is represented as 1000ms
in `delayMs`, which at 1× takes 1 second of real time.

Example — `webhook-retry-backoff.ts`:

```typescript
import type { ScenarioDefinition } from '../types';

export const webhookRetryBackoff: ScenarioDefinition = {
  id: 'webhook-retry-backoff',
  name: 'Webhook retry + backoff',
  group: 'delivery',
  concept: 'Exponential backoff with jitter prevents thundering herd',
  description: 'Merchant endpoint returns 503. Webhook Service retries with exponential backoff — 1s → 5s → 15s — each with ±20% jitter. Succeeds on attempt 3.',
  steps: [
    { kind: 'traverse', from: 'merchant',       to: 'api-gateway',   delayMs: 200 },
    { kind: 'traverse', from: 'api-gateway',    to: 'payment-api',   delayMs: 200,
      logEntry: { node: 'api-gateway', message: 'rate limit OK · HMAC-SHA256 verified', level: 'info' } },
    { kind: 'traverse', from: 'payment-api',    to: 'card-network',  delayMs: 300,
      logEntry: { node: 'payment-api', message: 'forwarding auth request to Card Network', level: 'info' } },
    { kind: 'traverse', from: 'card-network',   to: 'payment-api',   delayMs: 400,
      logEntry: { node: 'card-network', message: 'auth approved · auth_code=A4F2', level: 'info' } },
    { kind: 'traverse', from: 'payment-api',    to: 'database',      delayMs: 150,
      logEntry: { node: 'payment-api', message: 'idempotency OK · outbox written · ack 200 in 3ms', level: 'info' } },
    { kind: 'traverse', from: 'outbox-worker',  to: 'event-bus',     delayMs: 200,
      logEntry: { node: 'outbox-worker', message: 'SKIP LOCKED → publish payments.events.pay_01 → mark dispatched', level: 'info' } },
    { kind: 'fanout',   from: 'event-bus',
      to: ['ledger', 'risk-engine', 'notification-service', 'webhook-service'], delayMs: 100 },
    { kind: 'process',  from: 'ledger',           delayMs: 80,
      logEntry: { node: 'ledger', message: 'DR_RECEIVABLE / CR_REVENUE_PENDING · 2 entries', level: 'info' } },
    { kind: 'process',  from: 'risk-engine',      delayMs: 60,
      logEntry: { node: 'risk-engine', message: 'score: 12 → PASS', level: 'info' } },
    { kind: 'process',  from: 'notification-service', delayMs: 70,
      logEntry: { node: 'notification-service', message: 'email dispatched → customer@example.com', level: 'info' } },
    // webhook: attempt 1 fails
    { kind: 'process',  from: 'webhook-service',  delayMs: 300,
      logEntry: { node: 'webhook-service', message: 'attempt 1/5 · POST merchant/webhook → 503 · backoff 1.1s (+12% jitter)', level: 'warn' } },
    { kind: 'retry',    from: 'webhook-service',  delayMs: 1100 },
    // attempt 2 fails
    { kind: 'process',  from: 'webhook-service',  delayMs: 300,
      logEntry: { node: 'webhook-service', message: 'attempt 2/5 · POST merchant/webhook → 503 · backoff 5.2s (+4% jitter)', level: 'warn' } },
    { kind: 'retry',    from: 'webhook-service',  delayMs: 5200 },
    // attempt 3 succeeds
    { kind: 'process',  from: 'webhook-service',  delayMs: 300,
      logEntry: { node: 'webhook-service', message: 'attempt 3/5 · POST merchant/webhook → 200 OK · delivered', level: 'info' } },
    { kind: 'traverse', from: 'webhook-service',  to: 'merchant',    delayMs: 150 },
  ],
};
```

At instant mode (`speedMultiplier = Infinity`), all `delayMs` → 0ms, so the final state is
reached immediately.
