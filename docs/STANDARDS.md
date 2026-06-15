# Standards

Quality bar for the simulation. A milestone isn't done until it meets these.

## Implementation principles

How every file should be written. These apply before any milestone-specific rule below.

- **Small** — a component, function, or module does one thing. If a file needs a section comment
  to explain its parts, it's two files. Prefer many small files over few large ones.
- **Simple over clever** — write the obvious version first. No abstraction until the same shape
  appears three times. A junior reader should follow it on first pass.
- **Write it, don't import it** — do not add a library or reach for a third-party helper when the
  same thing can be hand-written more simply and at least as fast. A few lines of plain TypeScript
  beat a dependency, its types, its bundle weight, and its API surface. This applies to utilities
  (formatting, clamping, debouncing, class-name joining, deep-equality, id generation) — write the
  three lines. Reserve dependencies for genuinely hard, load-bearing problems: React for the view,
  GSAP MotionPath for path animation (per `DESIGN.md`/`ARCHITECTURE.md`). When a dep *is* added,
  it must earn it — non-trivial to get right by hand, and worth the weight against the Performance
  budget.
- **No complex logic in components** — components render props and wire callbacks; they hold no
  business logic. Logic lives in the engine (pure) or hooks (state). A component with branching
  beyond simple conditional rendering is a smell.
- **Data over code** — express behaviour as data the runner interprets (scenarios are data, not
  functions). Adding a case should mean adding data, not writing new control flow.
- **Composition over configuration** — build from small pieces rather than one component with
  many flags. No boolean-prop explosions.
- **Performant by construction** — no work in render that belongs in a memo or effect; no new
  object/array/function identities passed to memoized children; animation touches the DOM
  directly, never React state per frame.
- **Maintainable** — names carry the meaning (no "what" comments); types are explicit and narrow
  (no `any`); dead code and unused props are deleted, not commented out.
- **Pure where possible** — the engine and any helper that can be pure, is. Side effects live at
  the edges (animation layer, hooks). Pure code is the only code we unit-test directly.
- **One source of truth** — state has a single owner; derive, don't duplicate. No syncing two
  copies of the same value.
- **No premature generality** — solve the 21 scenarios in front of us, not a hypothetical 100th.
  Delete speculative options.

## Engineering

**Engine correctness**
- Every scenario produces the same steps in the same order on every run — no randomness except
  where explicitly modelled (jitter values are bounded and shown in the log)
- Instant mode must reach identical final state as 1× mode — test this for every scenario
- Reset must fully clear all engine state, animation elements, and React state — no leakage
  between runs
- `fanout` steps must start all branches simultaneously — not sequentially

**Animation**
- No dot should travel faster than the eye can follow at 1× speed — minimum 300ms per segment
- Dots must follow the exact SVG path, not cut corners — use GSAP MotionPath
- Concurrent dots (burst scenario) must not interfere — each is an independent DOM element
- On `prefers-reduced-motion`: no animation at all; final state applied immediately

**Code**
- Engine (`src/engine/`) has zero DOM or React imports — pure TypeScript
- Animation layer has no business logic — only responds to `SimEvent`
- No `any` types
- No `console.log` in production code
- No comments explaining what the code does — rename instead
- Comments only for non-obvious whys (e.g. why a specific GSAP option is needed)

## Scenario accuracy

Each scenario must accurately represent the real engineering case it demonstrates:

| Scenario | Must show |
|---|---|
| payment-success | Full fan-out to all 4 consumers; all green; DLQ: 0 |
| burst | 10 concurrent dots; partitioned by payment ID; log shows interleaved events |
| auth-approved-capture | Two separate events at Merchant; two ledger postings |
| auth-declined | Dot stops at Card Network; no fan-out; no ledger posting |
| card-network-timeout | Countdown in log; timeout fires at 5s; same outcome as declined |
| duplicate-sequential | Second dot stops at Payment API, not at Event Bus or consumers |
| concurrent-duplicates | Two dots arrive simultaneously at Payment API; one rejected by UNIQUE constraint |
| merchant-retry | Second request stopped at Payment API; same idempotency key in log |
| partial-failure | Risk Engine DLQs; Ledger, Notification, Webhook Service complete normally |
| consumer-redelivery | Redelivery detected; ON CONFLICT DO NOTHING absorbs duplicate; single posting |
| poison-message | msg.term() semantics — no retry, no DLQ entry, stream continues |
| slow-consumer | Ack timeout fires; redelivery to second instance; idempotency absorbs it |
| webhook-retry-backoff | Delays: 1.1s, 5.2s; each attempt logged individually with jitter shown |
| max-retries-dlq | Exactly 5 attempts before DLQ write; Replay button appears |
| circuit-breaker | Three state transitions visible: CLOSED → OPEN → HALF-OPEN → CLOSED |
| dlq-replay | Re-enters at Outbox Worker; same correlation ID; ledger unchanged |
| reconciliation-drift | DRIFT badge on Ledger; status panel flags the payment |
| outbox-gap | Worker crash shown; restart recovery; full fan-out completes late |
| non-critical-consumer-down | Notification DLQs; others complete; Merchant receives webhook |
| rate-limit | Dot stops at API Gateway (not Payment API); 429 in log |
| backpressure | Queue depth counter visible; grows then drains; no DLQ |

## Log strip quality

Every log entry must answer: **what happened, at which node, and why.**

Good: `+44ms  WEBHOOK-SERVICE  attempt 2/5 · 503 Service Unavailable · backoff 5.2s (+18% jitter)`
Bad:  `+44ms  WEBHOOK-SERVICE  webhook failed`

Good: `+3ms   PAYMENT-API  idempotency key pay_syn_01 already exists → returning cached 200`
Bad:  `+3ms   PAYMENT-API  duplicate detected`

Good: `+120ms  LEDGER  redelivery detected — ON CONFLICT DO NOTHING · skipping 2 entries`
Bad:  `+120ms  LEDGER  already processed`

## UI / design

- Dark theme throughout — no light backgrounds
- All colors from `tokens.css` — no hard-coded hex values in components
- Node colors are consistent across SVG, log strip, and status panel
- The topology SVG must be readable at the available width — no overlapping labels
- The log strip must be legible (min 10px monospace, sufficient contrast)
- The status panel must update in sync with the animation — not ahead or behind
- No checkout form, no merchant card view, no decorative UI elements

## Performance

- `vite build` output under 500 KB total (no heavy dependencies)
- First Contentful Paint under 1.5s on a 4G connection
- No layout shift after initial paint
- GSAP is the only animation library — no duplicates

## SEO & AEO

The app is a client-rendered SPA, so crawlers and AI answer engines see only what's in the
served HTML before JS runs. The describing content — what this is, which concepts each scenario
demonstrates — must be reachable without executing the simulation.

**SEO (search engines)**
- `index.html` `<head>` carries: unique `<title>`, `<meta name="description">`, `<link rel="canonical">`
- Open Graph + Twitter Card tags (`og:title`, `og:description`, `og:image`, `twitter:card`) with a
  real preview image in `public/`
- `public/robots.txt` and a `sitemap.xml` (single URL is fine) ship with the build
- One `<h1>` describing the page; scenario groups use real heading levels, not styled `<div>`s
- Semantic landmarks — `<main>`, `<nav>` for the scenario list — not `<div>` soup
- All meaningful text is real text, never baked into the SVG or images alone

**AEO (AI answer engines)**
- JSON-LD `<script type="application/ld+json">` describing the app (`WebApplication` /
  `SoftwareApplication`) and, where it fits, the concepts covered
- Each scenario's `concept` and `description` (already in `ScenarioDefinition`) render as readable
  text — these are the answer-worthy units; an engine should be able to extract "what demonstrates
  idempotency" from the markup
- Self-contained phrasing: each concept description stands alone without requiring the animation
  to be understood (an answer engine quotes text, it doesn't watch dots move)
- A `public/llms.txt` summarising the project and linking the key concepts
- Headings phrased as the questions a reader would ask ("What is a dead-letter queue?") where it
  reads naturally

**Constraint**
- None of this adds runtime weight that breaks the Performance budget above — metadata and
  structured data are static, not shipped JS

## Accessibility

- Scenario list, Run button, and speed control all reachable by keyboard (Tab)
- `role="log"` and `aria-live="polite"` on the log strip
- Node labels in SVG have `<title>` elements for screen readers
- Color is never the only indicator of state — CB badge always shows text (CLOSED / OPEN / HALF-OPEN)
- Focus rings visible on all interactive elements
