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
- [x] `src/animation/topology.ts` — `PATH_IDS` for all 12 node pairs
- [x] `src/animation/dot.ts` — `animateDot(pathId, color, durationMs)` via GSAP MotionPath
- [x] Multiple concurrent dots supported (each independent `<circle>`)
- [x] Node pulse on dot arrival — CSS class toggle, opacity flash
- [x] CB badge text updates on `state` step
- [x] Node state badge updates (idle / active / done / error / dlq)
- [x] Instant mode: GSAP `timeScale(Infinity)`, final state applied immediately
- [x] `useSimulation.ts` — wires runner → React state + animation
- [x] `prefers-reduced-motion`: dots jump to end, no pulse

## M5 — Log strip
- [x] `LogStrip.tsx` — scrolling list at bottom of pipeline column
- [x] Each row: `+{offsetMs}ms`, node name (colored), message
- [x] Node name color matches `--color-{node}` token
- [x] Auto-scrolls to bottom on new entry
- [x] Cleared on reset
- [x] Empty state: `— select a scenario and press Run —`

## M6 — Status panel
- [x] `StatusPanel.tsx` — below or alongside log strip
- [x] Per-consumer state: idle / active / done / error
- [x] CB state badge: CLOSED / OPEN / HALF-OPEN (colored)
- [x] DLQ count — increments as events land
- [x] Replay button — appears when DLQ > 0, triggers `dlq-replay` scenario
- [x] Queue depth counter (for backpressure scenario)
- [x] All cleared on reset

## M7 — All 21 scenarios verified
- [x] payment-success — full fan-out, all green
- [x] burst — 10 concurrent dots, partitioned
- [x] auth-approved-capture — two-phase, two events at Merchant
- [x] auth-declined — dot stops at Card Network
- [x] card-network-timeout — countdown in log, fail-fast
- [x] duplicate-sequential — second dot stops at Payment API
- [x] concurrent-duplicates — two dots arrive simultaneously, one rejected
- [x] merchant-retry — same outcome, log shows idempotency key match
- [x] partial-failure — Risk Engine DLQs, others complete
- [x] consumer-redelivery — redelivery absorbed, no double post
- [x] poison-message — dot disappears at Event Bus, stream continues
- [x] slow-consumer — ack timeout, redelivery, idempotency
- [x] webhook-retry-backoff — 3 attempts, succeeds on 3rd, jitter in log
- [x] max-retries-dlq — 5 failures, DLQ: 1, Replay appears
- [x] circuit-breaker — CB badge cycles CLOSED → OPEN → HALF-OPEN → CLOSED
- [x] dlq-replay — re-enters at Outbox Worker, same corr ID in log
- [x] reconciliation-drift — DRIFT badge on Ledger
- [x] outbox-gap — gap then recovery, nothing lost
- [x] non-critical-consumer-down — Notification DLQs, payment completes
- [x] rate-limit — dot stops at API Gateway, 429 in log
- [x] backpressure — queue depth grows and drains
- [x] Reset verified between every scenario
- [x] Instant mode verified for every scenario
- [ ] Manual Firefox + Safari spot-check (automated verification covers Chromium/Chrome via scripts/verify-scenarios.mjs)

## M8 — Polish
- [x] `<title>console — payment processor internals</title>`
- [x] `<meta name="description">` set
- [x] Tab order: scenario list → Run → speed control
- [x] All interactive elements keyboard accessible
- [x] `prefers-reduced-motion` tested
- [x] No console errors or warnings in production build
- [x] Favicon

## M9 — Deploy
- [x] `vite build` passes cleanly (316 KB total, 95 KB gzip — under 500 KB)
- [ ] Deployed to Vercel / Netlify (needs your account auth — see README)
- [ ] URL confirmed live
- [ ] Link added to portfolio / CV / GitHub README (README has a placeholder for the URL)
