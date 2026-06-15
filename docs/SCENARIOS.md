# Scenarios

Complete reference for all 21 scenarios. The code in `src/engine/scenarios/` must match this.

Each entry: what the visitor sees, the engineering concept, the causal chain, terminal state.

---

## Group 1 — Happy path

### 1. Payment succeeds
**Concept:** full distributed fan-out
**File:** `payment-success.ts`

Dot travels the full pipeline. Merchant → API Gateway → Payment API → Card Network (approved)
→ Database → Outbox Worker → Event Bus → all 4 consumers simultaneously → Merchant receives
`payment.succeeded` webhook.

**Terminal state:** all consumers green, DLQ: 0, CB: CLOSED

---

### 2. Burst × 10
**Concept:** partitioning guarantees per-entity ordering
**File:** `burst.ts`

Ten dots depart simultaneously. Each is routed to its own Event Bus partition by payment ID.
Events for the same payment stay ordered; different payments process in parallel. The log
shows interleaved entries from multiple payments.

**Terminal state:** all counters ×10, no DLQ

---

## Group 2 — Authorization

### 3. Auth approved → capture (two-phase)
**Concept:** two-phase with external party
**File:** `auth-approved-capture.ts`

Card Network authorises first. Merchant receives `payment.authorised`. Dot pauses at
Merchant. Then capture event fires — same pipeline, dot travels again. Merchant receives
`payment.captured`. Shows the async gap between the two phases.

**Terminal state:** two events at Merchant, ledger shows two postings (auth + capture)

---

### 4. Auth declined
**Concept:** graceful termination at external boundary
**File:** `auth-declined.ts`

Dot travels Merchant → API Gateway → Payment API → Card Network. Card Network returns
declined. Dot disappears. No fan-out. No ledger posting. Merchant receives `payment.declined`.
Log: `Card Network returned decline — no event published to bus`.

**Terminal state:** dot gone at Card Network, all consumers idle, DLQ: 0

---

### 5. Card Network timeout
**Concept:** timeout + fail-fast on external calls
**File:** `card-network-timeout.ts`

Dot reaches Card Network. Waits. Log shows countdown: `awaiting response… 1s… 3s… 5s`.
Timeout fires. Payment API returns decline. Dot disappears. Shows the processor must not
wait forever on an external party.

**Terminal state:** same as declined — nothing fans out

---

## Group 3 — Idempotency

### 6. Duplicate submission (sequential)
**Concept:** idempotency key dedup
**File:** `duplicate-sequential.ts`

First dot travels full pipeline. 200ms later second dot departs. Reaches Payment API —
idempotency check finds existing record — returns cached 200. Dot stops and disappears
at Payment API. Log: `idempotency key exists — returning cached response, no outbox write`.

**Terminal state:** ledger has entries from first request only

---

### 7. Concurrent duplicates
**Concept:** DB constraint resolves race atomically — no in-memory lock needed
**File:** `concurrent-duplicates.ts`

Two dots depart at the exact same millisecond. Both reach Payment API simultaneously.
Both attempt INSERT — one wins the UNIQUE constraint race; the other gets a constraint
violation and returns the cached response. Log shows both arriving and one being rejected.
This is harder than sequential dedup and the DB constraint is the only correct solution.

**Terminal state:** one set of ledger entries, second dot gone at Payment API

---

### 8. Merchant retry after timeout
**Concept:** idempotency makes retries safe
**File:** `merchant-retry.ts`

First request succeeds on our end but the merchant's connection timed out before receiving
200. Merchant retries with the same idempotency key. Payment API recognises it and returns
the cached response. No double charge. Log: `retry detected via idempotency key — payment
already processed, returning 200`.

**Terminal state:** one set of processing, second dot stopped at Payment API

---

## Group 4 — Consumer failures

### 9. Partial consumer failure
**Concept:** consumer isolation — one failing does not block others
**File:** `partial-failure.ts`

Fan-out fires to all 4 consumers. Risk Engine throws an error. It retries (backoff), exhausts
attempts, lands in DLQ. Ledger, Notification Service, and Webhook Service complete normally.
Shows independent consumers — a broken risk scorer doesn't block accounting or delivery.

**Terminal state:** Ledger green, Notification green, Webhook green, Risk Engine DLQ: 1

---

### 10. Consumer redelivery
**Concept:** at-least-once delivery + idempotency absorbs duplicates
**File:** `consumer-redelivery.ts`

Ledger consumer writes DR/CR entries to DB then crashes before acking the message.
Event Bus redelivers. Ledger consumer picks it up again — idempotency (ON CONFLICT DO NOTHING)
absorbs the duplicate. Log: `redelivery detected — entries already exist, skipping`.
No double posting. This is why at-least-once delivery requires idempotent consumers.

**Terminal state:** ledger has exactly 2 entries (not 4), consumer green

---

### 11. Poison message
**Concept:** graceful skip — malformed payload must not stall the stream
**File:** `poison-message.ts`

A malformed binary payload arrives on the Event Bus. Consumer fails to parse (JSON.parse
throws). Calls `msg.term()` — message permanently removed, no retry, no DLQ entry. Next
message behind it processes normally. Log: `poison message — unparseable, terminating
without retry. Stream continues.`

**Terminal state:** DLQ: 0, stream continues, no stall

---

### 12. Slow consumer
**Concept:** ack timeout → redelivery → idempotency
**File:** `slow-consumer.ts`

Ledger consumer starts processing but takes too long. Ack timeout expires (30s shown as 3s
at 1×). Event Bus redelivers to another instance. Idempotency prevents double posting. Shows
why consumers must be fast to ack, and why idempotency is required for at-least-once delivery.

**Terminal state:** ledger entries from one processing only, second instance handled gracefully

---

## Group 5 — Delivery

### 13. Webhook retry + backoff
**Concept:** exponential backoff with jitter prevents thundering herd
**File:** `webhook-retry-backoff.ts`

Merchant endpoint returns 503. Webhook Service retries:
- Attempt 1: 503 → backoff 1.1s (+12% jitter)
- Attempt 2: 503 → backoff 5.2s (+4% jitter)
- Attempt 3: 200 OK → delivered

Log shows each attempt with HTTP status, delay, and jitter applied.
Retry arc on Webhook Service node animates on each attempt.

**Terminal state:** delivered on attempt 3, Merchant receives webhook

---

### 14. Max retries → DLQ
**Concept:** dead-letter queue — nothing is silently lost
**File:** `max-retries-dlq.ts`

All 5 retry attempts fail. After attempt 5 event is written to DLQ. Log: `attempt 5/5
failed — writing to DLQ`. DLQ count increments. Replay button appears.

**Terminal state:** DLQ: 1, Replay button enabled

---

### 15. Circuit breaker
**Concept:** CLOSED → OPEN → HALF-OPEN → CLOSED
**File:** `circuit-breaker.ts`

Three consecutive failures. CB badge transitions:
- After failure 3: CLOSED → OPEN (red)
- Subsequent events: fast-fail, no HTTP attempt. Log: `CB OPEN — fast-failing`
- After timeout: OPEN → HALF-OPEN (amber)
- Probe request: 200 OK → HALF-OPEN → CLOSED (green)

CB badge on Webhook Service node changes state visibly throughout.

**Terminal state:** CB: CLOSED (recovered), some DLQ events from OPEN window

---

### 16. DLQ replay
**Concept:** idempotent reprocessing — replay is safe
**File:** `dlq-replay.ts`

Starts from DLQ state. Visitor clicks Replay. Dot enters pipeline at Outbox Worker
(not at Payment API — already past idempotency). Consumers re-process. Ledger finds
existing entries — ON CONFLICT DO NOTHING. Webhook Service delivers successfully.
Log shows the same correlation ID, proving it is the same event.

**Terminal state:** DLQ: 0, Merchant receives webhook, ledger unchanged

---

## Group 6 — Data integrity

### 17. Reconciliation drift
**Concept:** detecting inconsistency after the fact
**File:** `reconciliation-drift.ts`

Ledger consumer writes DR entry then crashes before writing CR entry. Reconciler runs
(shown as a periodic trigger on the Ledger node). Detects DR ≠ CR for this payment.
Surfaces the drift in the status panel. Shows why reconciliation exists — partial writes
are detectable even after the consumer recovers.

**Terminal state:** Ledger shows DRIFT badge, status panel flags the payment

---

### 18. Outbox gap
**Concept:** transactional outbox recovery — eventual consistency without data loss
**File:** `outbox-gap.ts`

Payment API writes to Database (outbox row, dispatched=false). Outbox Worker crashes
immediately after. Dot disappears at Outbox Worker. On restart (shown after a pause),
Worker finds undelivered row (dispatched=false), publishes it. Event flows to consumers.
Nothing lost — the outbox row was the durability guarantee.

**Terminal state:** full fan-out completes late, no DLQ

---

## Group 7 — Graceful degradation

### 19. Non-critical consumer down
**Concept:** critical vs non-critical path — payment completes without notification
**File:** `non-critical-consumer-down.ts`

Notification Service is completely unavailable. Its events fail immediately and DLQ.
Ledger, Risk Engine, and Webhook Service complete normally. Merchant receives
`payment.succeeded`. Shows Notification Service is not on the critical path — a broken
email service does not block payment processing.

**Terminal state:** Notification DLQ: 1, all others green, Merchant receives webhook

---

### 20. Rate limit
**Concept:** ingress protection — gateway shields the system
**File:** `rate-limit.ts`

A burst of requests hits API Gateway. First N pass through. The (N+1)th exceeds the
sliding-window limit — 429 returned. Dot stops and disappears at API Gateway.
Log: `rate limit exceeded — 429 Retry-After: 1s`. Downstream pipeline untouched.

**Terminal state:** some dots stopped at API Gateway, others completed normally

---

### 21. Backpressure
**Concept:** consumer lag under load — queue depth grows and drains
**File:** `backpressure.ts`

Burst of 20 payments. Consumers fall behind. Queue depth counter on Event Bus node
increments visibly. Consumers drain at their natural pace. Queue depth decreases as
they catch up. Shows the Event Bus absorbing spike load and consumers processing at
their own rate — the decoupling that makes the system resilient.

**Terminal state:** all processed, queue depth: 0, no DLQ
