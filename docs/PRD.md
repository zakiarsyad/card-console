# PRD — console

> A browser-only simulation of payment processor internals. The legible front-end surface
> for the real `manifold` backend (see ADR-0001).

## What this is

A browser-only interactive simulation of payment processor internals. Portfolio piece.

**The framing:** card payment is the example. The engineering patterns are the point.
The visitor picks a scenario, presses Run, and watches a dot travel through the pipeline —
seeing exactly where the system succeeds, fails, retries, or degrades. Every scenario
demonstrates a real distributed-systems concept.

**There is no backend.** Everything runs in the browser. The simulation engine models
realistic timing, failure modes, retries, and state transitions in TypeScript.

## The 12 parties

**External**
| Party | Role |
|---|---|
| Merchant | Sends the payment request; receives webhooks back |
| Card Network | Authorization partner — Visa/MC routing to issuing bank |

**Internal**
| Party | Role |
|---|---|
| API Gateway | Rate limiting, HMAC signature verify |
| Payment API | Idempotency check, transactional outbox write |
| Database | Postgres — outbox, ledger entries, consumer state |
| Outbox Worker | Polls outbox (SKIP LOCKED), publishes to Event Bus |
| Event Bus | NATS JetStream — fan-out, partitioned by payment ID |
| Ledger | Double-entry DR/CR posting, reconciliation |
| Risk Engine | Fraud scoring and flagging |
| Notification Service | Email / SMS dispatch |
| Webhook Service | HMAC-sign outbound events, retry, circuit breaker |

**Dead ends**
| Party | Role |
|---|---|
| DLQ | Dead-letter queue — events land here after max retries |

## UI layout

Two columns:

**Left (200px)** — scenario list grouped by engineering concept. Click selects; Run executes.
One-line description per scenario explains the engineering case being demonstrated.

**Right (flex)** — the pipeline diagram. This is the hero. Dots travel between nodes.
Speed control (0.5×, 1×, 2×, instant). Log strip at the bottom narrates each step
with timing and reasoning. Status panel shows terminal state per consumer.

## The 21 scenarios

### Group 1 — Happy path

**1. Payment succeeds**
_Engineering concept: full distributed fan-out_
Dot travels the entire pipeline. All consumers complete. Merchant receives webhook.

**2. Burst × 10**
_Engineering concept: partitioning guarantees ordering per entity_
Ten dots travel concurrently. Each is routed to its own partition by payment ID.
Events for the same payment stay ordered; different payments process in parallel.

---

### Group 2 — Authorization

**3. Auth approved → capture**
_Engineering concept: two-phase commit with external party_
Card Network authorises. Flow continues. Merchant receives `payment.authorised` then
`payment.captured`. Shows the async gap between the two events.

**4. Auth declined**
_Engineering concept: graceful termination on external failure_
Dot reaches Card Network and stops. No fan-out. No ledger posting. Merchant receives
`payment.declined`. Shows the system failing cleanly at the boundary.

**5. Card Network timeout**
_Engineering concept: timeout + fail-fast on external calls_
Card Network never responds. Payment API cuts off at 5s, returns decline. Dot disappears
at Card Network. Log shows the timeout tick.

---

### Group 3 — Idempotency

**6. Duplicate submission (sequential)**
_Engineering concept: idempotency key dedup_
Customer double-clicks Pay. Second request arrives 200ms after first. Payment API finds
existing record by idempotency key — returns cached 200 without re-processing. Dot stops
at Payment API.

**7. Concurrent duplicates**
_Engineering concept: DB constraint resolves race atomically_
Two identical requests arrive at the exact same millisecond. Both hit the UNIQUE constraint
simultaneously. One wins the insert; the other gets a constraint violation and returns the
cached response. No in-memory lock needed.

**8. Merchant retry after timeout**
_Engineering concept: idempotency makes retries safe_
Merchant's first request timed out on their end (but succeeded on ours). They retry with the
same idempotency key. Payment API recognises it — returns cached 200. No double charge.

---

### Group 4 — Consumer failures

**9. Partial consumer failure**
_Engineering concept: consumer isolation_
Risk Engine throws an error. It retries, eventually lands in DLQ. Ledger, Notification,
and Webhook Service complete normally — they are unaffected. Shows independent consumers.

**10. Consumer redelivery**
_Engineering concept: at-least-once delivery + idempotency_
Ledger consumer writes to DB then crashes before acking the message. Event Bus redelivers.
Ledger consumer picks it up again — idempotency absorbs the duplicate. No double posting.

**11. Poison message**
_Engineering concept: graceful skip, no stream stall_
A malformed binary payload arrives on the Event Bus. Consumer cannot parse it. Calls
`msg.term()` — removes from queue without retry. Next message processes normally.

**12. Slow consumer**
_Engineering concept: ack timeout + redelivery_
Ledger consumer takes too long. Ack timeout expires. Event Bus redelivers to another
consumer instance. Idempotency prevents double processing.

---

### Group 5 — Delivery

**13. Webhook retry + backoff**
_Engineering concept: exponential backoff with jitter_
Merchant endpoint returns 503. Webhook Service retries: 1s → 5s → 15s → 30s → 60s,
each with ±20% jitter. Succeeds on attempt 3. Log shows each attempt and delay.

**14. Max retries → DLQ**
_Engineering concept: dead-letter queue — nothing silently lost_
All 5 attempts fail. Event written to DLQ with full context. DLQ count increments.
Replay button appears.

**15. Circuit breaker**
_Engineering concept: CLOSED → OPEN → HALF-OPEN → recovery_
Merchant endpoint fails 3 times. CB transitions OPEN — fast-fail, no requests sent.
After timeout: HALF-OPEN, one probe. Probe succeeds: CLOSED. Badge changes state visibly.

**16. DLQ replay**
_Engineering concept: idempotent reprocessing_
Event replayed from DLQ back into the pipeline at Outbox Worker. Consumers re-process.
Ledger finds existing entries — ON CONFLICT DO NOTHING. No duplicate posting.
Correlation ID in log proves it is the same event.

---

### Group 6 — Data integrity

**17. Reconciliation drift**
_Engineering concept: detecting inconsistency after the fact_
Ledger consumer writes one side of a DR/CR pair then crashes. Reconciler runs, detects
DR ≠ CR for this payment. Surfaces the drift. Shows why reconciliation exists.

**18. Outbox gap**
_Engineering concept: transactional outbox recovery_
Payment API writes to outbox then Outbox Worker crashes before publishing. On restart,
worker picks up the undelivered row (dispatched = false). Event publishes late but correctly.
Nothing lost.

---

### Group 7 — Graceful degradation

**19. Non-critical consumer down**
_Engineering concept: optional vs critical consumers_
Notification Service is completely unavailable. Its events DLQ. Ledger, Risk Engine,
and Webhook Service complete normally. Payment succeeds. Shows which consumers are
on the critical path and which are not.

**20. Rate limit**
_Engineering concept: ingress protection_
Too many requests hit API Gateway. Sliding-window limiter kicks in — 429 returned.
Dot stops at API Gateway. Downstream pipeline untouched.

**21. Backpressure**
_Engineering concept: consumer lag under load_
Burst of 20 payments. Consumers fall behind. Queue depth grows visibly. Shows the lag
building and then draining as consumers catch up.

---

## What each scenario must show

- Dot travels through every relevant node
- Log narrates each step: node, timing, and reason
- Terminal state is correct: consumer badges, CB state, DLQ count
- Reset clears everything cleanly before next run
- Instant mode reaches the same terminal state as 1×
