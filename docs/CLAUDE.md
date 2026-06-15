# CLAUDE.md

Read ALL of these before writing any code:

1. `PRD.md` — framing, 12 parties, all 21 scenarios
2. `ARCHITECTURE.md` — file structure, engine types, animation layer
3. `DESIGN.md` — CSS tokens, node colors, typography, layout
4. `PLAN.md` — milestones M0–M9
5. `TASKS.md` — granular checklist; start at first unchecked item
6. `STANDARDS.md` — quality bar per milestone
7. `SCENARIOS.md` — deep reference for every scenario's causal chain
8. `PROCESS.md` — commit format, workflow, example scenario definition
9. `GLOSSARY.md` — engineering terms used in log entries
10. `decisions/` — ADRs for every major technical decision

## What this is

A browser-only simulation of payment processor internals. No backend. Portfolio piece.

**The framing:** card payment is the example. The engineering patterns are the point.
Every scenario demonstrates a real distributed-systems concept — idempotency, circuit breaker,
DLQ, backpressure, poison message, reconciliation drift. The visitor sees the concept play out
visually, not just reads about it.

**Layout:** two columns.
- Left — scenario list, grouped by engineering concept. Click to select, press Run.
- Right — the pipeline diagram (hero). Dots travel between nodes. Log strip at the bottom
  narrates each step. Status panel shows terminal state.

## Stack

- Vite + React + TypeScript
- GSAP + MotionPath for dot animation along SVG paths
- Inline hand-authored SVG for the topology
- CSS custom properties (`tokens.css`) — no Tailwind, no CSS-in-JS
- No backend, no API calls, no environment variables

## The 12 parties

**External**
- `merchant` — sends payment, receives webhooks
- `card-network` — authorization partner (Visa / MC + issuing bank)

**Internal**
- `api-gateway` — rate limit, HMAC verify
- `payment-api` — idempotency, outbox write
- `database` — Postgres; outbox, ledger, consumer state
- `outbox-worker` — polls outbox (SKIP LOCKED), publishes to bus
- `event-bus` — NATS JetStream; fan-out, partitioned by payment ID
- `ledger` — double-entry DR/CR posting
- `risk-engine` — fraud scoring
- `notification-service` — email / SMS dispatch
- `webhook-service` — HMAC-sign, retry, circuit breaker

**Dead ends**
- `dlq` — dead-letter queue; events land here after max retries

## Pipeline flow

```
Merchant → API Gateway → Payment API → Card Network
                              ↓ (auth approved)
                         Database ← Outbox Worker → Event Bus
                                              ↓ fan-out
                     Ledger · Risk Engine · Notification · Webhook Service
                       DB        DB/DLQ         DB/DLQ      Merchant (webhook)
                                                                  ↓ (if fail)
                                                                 DLQ
```

## Design tokens

All colors, spacing, and typography live in `src/styles/tokens.css`. Never hard-code values in components.

```css
:root {
  /* ── Backgrounds ── */
  --bg-base:       #0d0d0d;
  --bg-surface:    #141414;
  --bg-surface-2:  #0f0f0f;
  --bg-overlay:    #1a1a1a;

  /* ── Borders ── */
  --border-subtle: #1e1e1e;
  --border-muted:  #252525;
  --border-focus:  #5b8dff;

  /* ── Text ── */
  --text-primary:   #e0e0e0;
  --text-secondary: #888;
  --text-muted:     #444;
  --text-dim:       #2a2a2a;

  /* ── Node accent colors — border + label in SVG, log strip, status panel ── */
  --color-merchant:             #555;
  --color-card-network:         #7ba3cc;
  --color-api-gateway:          #666;
  --color-payment-api:          #5b8dff;
  --color-database:             #888;
  --color-outbox-worker:        #666;
  --color-event-bus:            #aaa;
  --color-ledger:               #4caf87;
  --color-risk-engine:          #9b7dff;
  --color-notification-service: #e09940;
  --color-webhook-service:      #e07070;
  --color-dlq:                  #e07070;

  /* ── Node background tints ── */
  --bg-payment-api:          #0f1825;
  --bg-ledger:               #0d1f0d;
  --bg-risk-engine:          #0f0d1f;
  --bg-notification-service: #1f160a;
  --bg-webhook-service:      #1f0d0d;

  /* ── Dot colors ── */
  --dot-default:  #5b8dff;
  --dot-success:  #4caf87;
  --dot-warning:  #e09940;
  --dot-error:    #e07070;

  /* ── Status / state ── */
  --status-ok:    #4caf87;
  --status-warn:  #e09940;
  --status-error: #e07070;

  /* ── Circuit breaker states ── */
  --cb-closed:    #4caf87;
  --cb-open:      #e07070;
  --cb-half-open: #e09940;

  /* ── Typography ── */
  --font-mono: 'SF Mono', 'Fira Code', 'Cascadia Code', monospace;
  --font-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --text-xs:   9px;
  --text-sm:   10px;
  --text-base: 11px;
  --text-md:   12px;
  --text-lg:   14px;
  --text-xl:   20px;

  /* ── Spacing ── */
  --space-1: 4px;  --space-2: 8px;  --space-3: 12px;
  --space-4: 16px; --space-5: 20px;

  /* ── Radii ── */
  --radius-sm: 3px;  --radius-md: 5px;  --radius-lg: 8px;

  /* ── Layout ── */
  --col-left:  200px;
  --topbar-h:  38px;
  --log-h:     100px;

  /* ── Animation ── */
  --dot-size:       9px;
  --traverse-min:   300ms;
  --node-pulse-dur: 400ms;
  --transition-ui:  150ms;
}
```

Token naming rule: node accent tokens match the `NodeId` exactly — `--color-{node-id}`.
Full styling guidance is in `DESIGN.md`.

## Hard rules

1. Engine (`src/engine/`) — zero DOM or React imports. Pure TypeScript, unit testable.
2. Every scenario accurately models the causal chain — see `SCENARIOS.md`.
3. Log strip narrates *why*, not just *what*. Timing, attempt count, backoff, jitter.
4. Instant mode reaches the same terminal state as 1× — test every scenario.
5. Reset fully clears all state before a new scenario runs.
6. All colors from `tokens.css` — no hard-coded hex in components.
7. Synthetic data only — test cards, fictional amounts, no real endpoints.

## How to start

Start at the first unchecked milestone in `TASKS.md`. The docs are complete — implement,
test, verify in browser, commit.
