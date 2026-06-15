# Architecture

## Overview

A fully static single-page application. No server. No API. The simulation engine runs entirely
in the browser as a TypeScript state machine. The animation layer listens to engine events and
moves dots along named SVG paths.

## File structure

```
src/
├── engine/
│   ├── types.ts              # All shared types — NodeId, StepKind, ScenarioStep, etc.
│   ├── runner.ts             # Executes ScenarioDefinition, emits SimEvents
│   └── scenarios/
│       ├── index.ts          # Exports all ScenarioDefinitions as a flat array
│       ├── payment-success.ts
│       ├── burst.ts
│       ├── auth-approved-capture.ts
│       ├── auth-declined.ts
│       ├── card-network-timeout.ts
│       ├── duplicate-sequential.ts
│       ├── concurrent-duplicates.ts
│       ├── merchant-retry.ts
│       ├── partial-failure.ts
│       ├── consumer-redelivery.ts
│       ├── poison-message.ts
│       ├── slow-consumer.ts
│       ├── webhook-retry-backoff.ts
│       ├── max-retries-dlq.ts
│       ├── circuit-breaker.ts
│       ├── dlq-replay.ts
│       ├── reconciliation-drift.ts
│       ├── outbox-gap.ts
│       ├── non-critical-consumer-down.ts
│       ├── rate-limit.ts
│       └── backpressure.ts
├── animation/
│   ├── topology.ts           # PATH_IDS map — NodeId pairs → SVG path element IDs
│   └── dot.ts                # Creates, animates, removes dots along paths via GSAP
├── components/
│   ├── App.tsx
│   ├── ScenarioList.tsx      # Left column — grouped scenario buttons + Run
│   ├── Pipeline.tsx          # Right column — SVG topology + log strip + status
│   ├── topology/
│   │   ├── TopologySVG.tsx   # The SVG with all nodes and paths
│   │   └── nodes.ts          # NodeId positions, path definitions, node metadata
│   ├── LogStrip.tsx          # Scrolling log at bottom of pipeline
│   └── StatusPanel.tsx       # Per-consumer status + DLQ count + Replay button
├── hooks/
│   ├── useSimulation.ts      # Wires engine runner → React state + animation calls
│   └── useSpeed.ts           # Speed multiplier context (0.5×, 1×, 2×, instant)
├── styles/
│   ├── tokens.css            # All CSS custom properties
│   └── global.css            # Reset + base styles
└── main.tsx
```

## Types

```typescript
// engine/types.ts

export type NodeId =
  | 'merchant'
  | 'card-network'
  | 'api-gateway'
  | 'payment-api'
  | 'database'
  | 'outbox-worker'
  | 'event-bus'
  | 'ledger'
  | 'risk-engine'
  | 'notification-service'
  | 'webhook-service'
  | 'dlq';

export type StepKind =
  | 'traverse'    // dot moves from node A to node B
  | 'process'     // node pulses (active), no movement
  | 'fanout'      // dot splits to multiple targets simultaneously
  | 'retry'       // dot loops back on same node with delay
  | 'terminate'   // dot disappears (declined, rate limit, poison)
  | 'state'       // node badge changes (CB state, consumer status)
  | 'log'         // emit log entry without dot movement
  | 'dlq'         // increment DLQ counter, add to DLQ panel
  | 'webhook'     // add event card to merchant panel

export interface ScenarioStep {
  kind: StepKind;
  from?: NodeId;
  to?: NodeId | NodeId[];   // NodeId[] for fanout
  delayMs: number;          // scaled by speed multiplier
  logEntry?: LogEntry;
  meta?: Record<string, unknown>;
}

export interface ScenarioDefinition {
  id: string;
  name: string;
  group: 'happy-path' | 'authorization' | 'idempotency' | 'consumer-failures' | 'delivery' | 'data-integrity' | 'degradation';
  concept: string;          // one-line engineering concept label
  description: string;      // shown in scenario list on hover / selection
  steps: ScenarioStep[];
}

export interface LogEntry {
  offsetMs: number;
  node: NodeId;
  message: string;
  level: 'info' | 'warn' | 'error';
}

export interface SimEvent {
  type: 'step:start' | 'step:done' | 'scenario:done' | 'scenario:reset';
  step?: ScenarioStep;
  index?: number;
}

export type NodeState = 'idle' | 'active' | 'done' | 'error' | 'dlq';
export type CBState = 'CLOSED' | 'OPEN' | 'HALF-OPEN';
```

## Simulation engine

The engine has no knowledge of the DOM or React.

`runner.ts` — `runScenario(def, emit, speedMultiplier)`:
- Iterates steps sequentially
- `fanout` steps run all targets via `Promise.all` — true concurrency within the step
- `delayMs / speedMultiplier` = actual delay; `Infinity` = 0ms (instant mode)
- Emits `SimEvent` after each step

Scenarios are pure data. The runner interprets them — no scenario file imports the runner.

## Animation layer

`topology.ts` maps `[from, to]` NodeId pairs to SVG path element IDs:

```typescript
const PATH_IDS: Record<string, string> = {
  'merchant→api-gateway':         'path-merchant-api-gateway',
  'api-gateway→payment-api':      'path-api-gateway-payment-api',
  'payment-api→database':         'path-payment-api-database',
  'payment-api→card-network':     'path-payment-api-card-network',
  'payment-api→outbox-worker':    'path-payment-api-outbox-worker',
  'outbox-worker→event-bus':      'path-outbox-worker-event-bus',
  'event-bus→ledger':             'path-event-bus-ledger',
  'event-bus→risk-engine':        'path-event-bus-risk-engine',
  'event-bus→notification-service': 'path-event-bus-notification-service',
  'event-bus→webhook-service':    'path-event-bus-webhook-service',
  'webhook-service→merchant':     'path-webhook-service-merchant',
  'webhook-service→dlq':          'path-webhook-service-dlq',
  'risk-engine→dlq':              'path-risk-engine-dlq',
  'notification-service→dlq':     'path-notification-service-dlq',
};
```

`dot.ts` — `animateDot(pathId, color, durationMs)`:
- Creates a `<circle>` in the SVG
- GSAP MotionPath animates it along the named path
- Removed from DOM on completion
- Multiple concurrent dots supported; each is independent

## React integration

`useSimulation` exposes:
```typescript
{
  status: 'idle' | 'running' | 'done';
  logs: LogEntry[];
  nodeStates: Record<NodeId, NodeState>;
  cbState: CBState;
  dlqCount: number;
  run: (scenarioId: string) => void;
  reset: () => void;
}
```

The animation layer is wired via a `ref` on the SVG — React does not manage dot elements.

## SVG topology

All nodes: `<g data-node="node-id">` wrapping `<rect>` + `<text>`.
All paths: `<path id="path-{from}-{to}">` with stable IDs matching `PATH_IDS`.
Fan-out paths: cubic Bézier curves from Event Bus to each consumer.
Retry arc on Webhook Service: loops back visibly, dashed stroke.
DLQ connections: dashed strokes from Webhook, Risk Engine, Notification Service.

## Speed control

`speedMultiplier` via React context. Values: `0.5`, `1`, `2`, `Infinity`.
Runner: `actualDelay = step.delayMs / speedMultiplier`.
GSAP: `gsap.globalTimeline.timeScale(multiplier)`.

## Deployment

`vite build` → static `dist/`. Deploy to Vercel, Netlify, or GitHub Pages.
No environment variables. No server config.
