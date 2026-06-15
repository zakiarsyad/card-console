# Plan

Build phase by phase. Each milestone is a shippable slice. Complete one before starting the next.

## M0 — Scaffold

- Vite + React + TypeScript project initialised
- CSS tokens loaded globally (`tokens.css`)
- Two-column layout renders (empty panels, correct proportions)
- Dark theme applied, no flash of light background
- Deployed to Vercel / Netlify (empty shell, confirms deploy pipeline works)

## M1 — Static topology

- SVG topology diagram renders in the right column with all 12 nodes and paths
- All nodes correctly labelled and positioned:
  Merchant, Card Network, API Gateway, Payment API, Database, Outbox Worker,
  Event Bus, Ledger, Risk Engine, Notification Service, Webhook Service, DLQ
- All connection paths drawn with stable `id` attributes matching `PATH_IDS`
- Node colors match design tokens (each node has its own `--color-{node-id}`)
- CB badge renders on Webhook Service node (static: CLOSED)
- DLQ shown as dashed connections from Webhook Service, Risk Engine, Notification Service
- Retry arc visible on Webhook Service node (static, dashed)
- SVG scales to available column width via `viewBox` + `preserveAspectRatio`

## M2 — Scenario list

- Left column: scenario list renders, grouped by engineering concept (7 groups, 21 scenarios)
- Clicking a scenario selects it and shows the concept label + description
- Run button below the list — disabled while a simulation is running
- Speed control renders in the pipeline header (0.5×, 1×, 2×, instant)

## M3 — Simulation engine

- `ScenarioDefinition` type defined in `engine/types.ts`
- `runner.ts` implemented: sequential steps, parallel fanout, speed multiplier, reset
- All 21 scenario definitions written (steps + log entries + timings)
- Engine has zero DOM dependencies — pure TypeScript, unit testable
- Unit tests: correct step ordering, parallel fanout timing, instant mode, reset

## M4 — Animation layer

- `topology.ts` PATH_IDS maps all 12-node pairs to SVG path element IDs
- `dot.ts` animates `<circle>` along a path using GSAP MotionPath
- Dots are colored per source node (`--color-{node-id}`)
- Multiple dots travel simultaneously (fanout / burst scenarios)
- Nodes pulse (opacity flash) when a dot arrives
- CB badge on Webhook Service updates on `state` steps
- Node state badges update (idle / active / done / error / dlq)
- Instant mode: GSAP `timeScale(Infinity)`, final state applied immediately
- `prefers-reduced-motion`: dots jump to end, no pulse animation

## M5 — Log strip

- Log strip at bottom of pipeline column scrolls as entries arrive
- Each entry: `+{offsetMs}ms`, node name (colored), plain-English message
- Node name color matches `--color-{node-id}` token
- Log auto-scrolls to latest entry
- Log clears on reset
- Empty state message shown before first run

## M6 — Status panel

- Status panel between pipeline SVG and log strip
- Per-consumer status badges: idle / active / done / error
- CB state badge: CLOSED / OPEN / HALF-OPEN (colored per CB tokens)
- DLQ count increments as events land
- Replay button appears when DLQ > 0 — clicking triggers `dlq-replay` scenario
- Queue depth counter (used by backpressure scenario)
- All cleared on reset

## M7 — All 21 scenarios verified

- Every scenario runs end to end: correct animation, log entries, terminal state
- Reset works cleanly between runs (no leftover dots, no stale state)
- Instant mode verified for every scenario (same terminal state as 1×)
- Manual verification in Chrome, Firefox, Safari

## M8 — Polish

- Page `<title>` and `<meta name="description">` set
- Keyboard accessible: scenario list, Run button, speed control all reachable by Tab
- `prefers-reduced-motion`: animation suppressed, final state applied immediately
- `role="log"` and `aria-live="polite"` on the log strip
- Node labels in SVG have `<title>` elements for screen readers
- Favicon

## M9 — Deploy

- `vite build` output under 500 KB
- Deployed to Vercel / Netlify
- URL confirmed live
- Link added to portfolio / CV / GitHub README
