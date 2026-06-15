# Tasks

Living checklist. Check off as you go. Sync with PLAN.md.

## M0 — Scaffold
- [x] Vite + React + TS scaffolded in place (manual, repo root already had docs/ + .git)
- [x] Install: `gsap`, `@gsap/react`, `clsx`
- [x] `src/styles/tokens.css` created and imported in `main.tsx`
- [x] `src/styles/global.css` — reset + base
- [x] Two-column layout shell in `App.tsx` (scenario list left, pipeline right)
- [x] Dark background, no flash of light theme (`color-scheme: dark`, `--bg-base` on body)
- [ ] Deploy to Vercel — confirm build passes and URL is live (build passes; deploy deferred to M9 — needs account auth)

## M1 — Static topology
- [x] `src/engine/types.ts` — `NodeId` type with all 12 parties
- [x] `src/components/topology/nodes.ts` — node positions, colors, metadata + edge geometry
- [x] `src/components/topology/TopologySVG.tsx` — SVG with all 12 nodes and paths
- [x] All nodes: `<g data-node="node-id">` + `<rect>` + `<text>`
- [x] All paths have stable `id` attributes matching `PATH_IDS` in `topology.ts` (derived from one source; guarded by `topology.test.ts`)
- [x] Fan-out paths (Event Bus → 4 consumers) as cubic Bézier curves
- [x] Retry arc on Webhook Service (dashed, loops back)
- [x] DLQ connections from Webhook Service, Risk Engine, Notification Service (dashed)
- [x] CB badge on Webhook Service — static "CLOSED"
- [x] Database mini-node attached to Payment API and each consumer
- [x] SVG scales with column width via `viewBox` + `preserveAspectRatio`

## M2 — Scenario list
- [x] `ScenarioDefinition` type defined in `types.ts` (plus full engine type set)
- [x] All 21 scenario stubs in `src/engine/scenarios/` (id, name, group, concept, description, empty steps)
- [x] `src/engine/scenarios/index.ts` exports all as array
- [x] `ScenarioList.tsx` — left column, scenarios grouped by engineering concept
- [x] Clicking a scenario selects it, shows concept + description (left footer + topbar)
- [x] Run button below list — disabled while simulation running (also disabled until a scenario is selected)
- [x] Speed control in pipeline header (0.5×, 1×, 2×, instant)

## M3 — Simulation engine
- [x] `src/engine/runner.ts` — `runScenario()` implemented
- [x] Handles all step kinds: `traverse`, `process`, `fanout`, `retry`, `terminate`, `state`, `log`, `dlq`, `webhook`
- [x] `fanout` runs all targets via `Promise.all`
- [x] Speed multiplier: `actualDelay = step.delayMs / speedMultiplier`; Infinity = 0ms
- [x] All 21 scenario definitions completed with full steps + log entries + timings:
  - [x] `payment-success.ts`
  - [x] `burst.ts`
  - [x] `auth-approved-capture.ts`
  - [x] `auth-declined.ts`
  - [x] `card-network-timeout.ts`
  - [x] `duplicate-sequential.ts`
  - [x] `concurrent-duplicates.ts`
  - [x] `merchant-retry.ts`
  - [x] `partial-failure.ts`
  - [x] `consumer-redelivery.ts`
  - [x] `poison-message.ts`
  - [x] `slow-consumer.ts`
  - [x] `webhook-retry-backoff.ts`
  - [x] `max-retries-dlq.ts`
  - [x] `circuit-breaker.ts`
  - [x] `dlq-replay.ts`
  - [x] `reconciliation-drift.ts`
  - [x] `outbox-gap.ts`
  - [x] `non-critical-consumer-down.ts`
  - [x] `rate-limit.ts`
  - [x] `backpressure.ts`
- [x] Unit tests: step ordering, fanout parallelism, instant mode, reset

## M4 — Animation layer
- [ ] `src/animation/topology.ts` — `PATH_IDS` for all 12 node pairs
- [ ] `src/animation/dot.ts` — `animateDot(pathId, color, durationMs)` via GSAP MotionPath
- [ ] Multiple concurrent dots supported (each independent `<circle>`)
- [ ] Node pulse on dot arrival — CSS class toggle, opacity flash
- [ ] CB badge text updates on `state` step
- [ ] Node state badge updates (idle / active / done / error / dlq)
- [ ] Instant mode: GSAP `timeScale(Infinity)`, final state applied immediately
- [ ] `useSimulation.ts` — wires runner → React state + animation
- [ ] `prefers-reduced-motion`: dots jump to end, no pulse

## M5 — Log strip
- [ ] `LogStrip.tsx` — scrolling list at bottom of pipeline column
- [ ] Each row: `+{offsetMs}ms`, node name (colored), message
- [ ] Node name color matches `--color-{node}` token
- [ ] Auto-scrolls to bottom on new entry
- [ ] Cleared on reset
- [ ] Empty state: `— select a scenario and press Run —`

## M6 — Status panel
- [ ] `StatusPanel.tsx` — below or alongside log strip
- [ ] Per-consumer state: idle / active / done / error
- [ ] CB state badge: CLOSED / OPEN / HALF-OPEN (colored)
- [ ] DLQ count — increments as events land
- [ ] Replay button — appears when DLQ > 0, triggers `dlq-replay` scenario
- [ ] Queue depth counter (for backpressure scenario)
- [ ] All cleared on reset

## M7 — All 21 scenarios verified
- [ ] payment-success — full fan-out, all green
- [ ] burst — 10 concurrent dots, partitioned
- [ ] auth-approved-capture — two-phase, two events at Merchant
- [ ] auth-declined — dot stops at Card Network
- [ ] card-network-timeout — countdown in log, fail-fast
- [ ] duplicate-sequential — second dot stops at Payment API
- [ ] concurrent-duplicates — two dots arrive simultaneously, one rejected
- [ ] merchant-retry — same outcome, log shows idempotency key match
- [ ] partial-failure — Risk Engine DLQs, others complete
- [ ] consumer-redelivery — redelivery absorbed, no double post
- [ ] poison-message — dot disappears at Event Bus, stream continues
- [ ] slow-consumer — ack timeout, redelivery, idempotency
- [ ] webhook-retry-backoff — 3 attempts, succeeds on 3rd, jitter in log
- [ ] max-retries-dlq — 5 failures, DLQ: 1, Replay appears
- [ ] circuit-breaker — CB badge cycles CLOSED → OPEN → HALF-OPEN → CLOSED
- [ ] dlq-replay — re-enters at Outbox Worker, same corr ID in log
- [ ] reconciliation-drift — DRIFT badge on Ledger
- [ ] outbox-gap — gap then recovery, nothing lost
- [ ] non-critical-consumer-down — Notification DLQs, payment completes
- [ ] rate-limit — dot stops at API Gateway, 429 in log
- [ ] backpressure — queue depth grows and drains
- [ ] Reset verified between every scenario
- [ ] Instant mode verified for every scenario

## M8 — Polish
- [ ] `<title>console — payment processor internals</title>`
- [ ] `<meta name="description">` set
- [ ] Tab order: scenario list → Run → speed control
- [ ] All interactive elements keyboard accessible
- [ ] `prefers-reduced-motion` tested
- [ ] No console errors or warnings in production build
- [ ] Favicon

## M9 — Deploy
- [ ] `vite build` passes cleanly
- [ ] Deployed to Vercel / Netlify
- [ ] URL confirmed live
- [ ] Link added to portfolio / CV / GitHub README
