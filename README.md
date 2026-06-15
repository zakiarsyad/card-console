# console

A browser-only, interactive simulation of payment-processor internals. Pick a scenario, press
Run, and watch a request travel the pipeline — seeing exactly where a distributed system
succeeds, fails, retries, or degrades.

**The framing:** the card payment is just the example. The engineering patterns are the point.
Every scenario demonstrates a real distributed-systems concept — idempotency, transactional
outbox, circuit breaker, dead-letter queue, backpressure, poison messages, reconciliation drift.

> **Live demo:** _add URL after deploy_

## What it shows

21 scenarios across 7 concept groups, animated over a 12-party pipeline (Merchant, API Gateway,
Core Payment, Card Network, Database, Outbox Worker, Event Bus, Ledger, Risk Engine,
Notification, Dispatcher, DLQ):

- **Happy path** — full fan-out; partitioned bursts
- **Authorization** — two-phase auth/capture; clean decline; timeout + fail-fast
- **Idempotency** — sequential dedup; concurrent UNIQUE-constraint race; safe merchant retries
- **Consumer failures** — isolation; at-least-once redelivery; poison-message skip; ack-timeout
- **Delivery** — exponential backoff + jitter; max-retries → DLQ; circuit breaker; idempotent replay
- **Data integrity** — reconciliation drift; transactional-outbox recovery
- **Graceful degradation** — non-critical consumer down; rate limiting; backpressure

Each run narrates every step in a log strip (what happened, where, and why) and reflects the
terminal state in a status panel (consumer states, circuit-breaker state, DLQ count, queue depth).

## Stack

- Vite + React + TypeScript
- GSAP MotionPath for dot animation along hand-authored SVG paths
- CSS custom properties for theming — no UI framework
- **No backend.** The simulation engine is a pure-TypeScript state machine; everything runs in
  the browser. (See `docs/decisions/0001-browser-only-no-backend.md`.)

## Develop

```bash
pnpm install
pnpm dev          # http://localhost:5173
pnpm test         # engine + topology unit tests
pnpm build        # production build to dist/
```

`scripts/verify-scenarios.mjs` drives all 21 scenarios in a real browser (Playwright) and
asserts each reaches the correct terminal state with reset between runs.

## Architecture

The engine (`src/engine/`) has zero DOM or React dependencies: scenarios are pure data
(`ScenarioDefinition`), interpreted by a small runner that emits timed events. The animation
layer listens to those events and moves dots; React owns node/badge state. Full design notes
live in `docs/`.
