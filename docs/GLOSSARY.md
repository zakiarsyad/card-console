# Glossary

Terms used across the docs and in scenario log entries. Kept brief — one-line definitions
with a "why it matters" note where the concept is subtle.

---

**At-least-once delivery**
A message queue guarantee: every message will be delivered at least once, but may be delivered
more than once (e.g. after a crash-recovery). Consumers must be idempotent to handle duplicates.

**Backoff (exponential)**
A retry strategy where the delay between attempts grows exponentially: 1s → 5s → 15s → 30s →
60s. Prevents retrying clients from immediately hammering a recovering service.

**Backpressure**
The condition where consumers cannot keep up with the rate at which the Event Bus is receiving
events. Queue depth grows; consumers drain at their own pace. The Event Bus absorbs the spike,
decoupling producer throughput from consumer throughput.

**Card Network**
The authorization partner (e.g. Visa/Mastercard routing to the issuing bank). From the
processor's perspective, the Card Network is a single external party — the internal routing
between network and issuing bank is invisible. In this simulation, `card-network` represents
this boundary.

**Circuit breaker**
A state machine (CLOSED → OPEN → HALF-OPEN) that stops sending requests to a failing endpoint.
OPEN = fast-fail without attempting; HALF-OPEN = one probe request to test recovery.
Prevents cascading failures where retrying clients make a struggling service worse.

**Concurrent duplicates**
Two identical requests that arrive at the exact same moment and both reach the idempotency check
simultaneously. Only a DB UNIQUE constraint can resolve this race atomically — an in-memory lock
or a check-then-insert pattern has a race window. The constraint winner proceeds; the loser gets
a constraint violation and returns the cached response.

**Consumer**
A process that pulls messages from the Event Bus and processes them. In this system: Ledger,
Risk Engine, Notification Service, Webhook Service. Each is independent — one failing does not
block others.

**Correlation ID**
A unique identifier minted at ingest and attached to every log line, DB record, and downstream
event for a given payment. Makes it possible to trace a payment's full journey across services.

**Dead-letter queue (DLQ)**
A holding area for messages that have exhausted all retry attempts. Nothing is silently lost —
every failed event lands here with its error context and can be replayed once the cause is fixed.

**Durable consumer**
A queue consumer that retains its position (offset) across restarts. If the consumer crashes,
it resumes from where it left off rather than re-reading from the beginning of the stream.

**Event Bus**
The async message backbone. In this system this is equivalent to NATS JetStream (or Kafka):
durable, at-least-once, partitioned by payment ID. A single payment event fans out to multiple
consumers in parallel. Decouples producers from consumers.

**Fan-out**
Delivering one message to multiple independent consumers simultaneously. A single payment event
fans out to Ledger, Risk Engine, Notification Service, and Webhook Service — all four process
in parallel.

**HMAC-SHA256**
Hash-based message authentication code. Used at two points: (1) the API Gateway verifies that
inbound events were signed by the merchant (preventing spoofed events); (2) Webhook Service
signs outbound events so the merchant can verify they came from this processor.

**Idempotency**
The property of an operation where running it multiple times produces the same result as running
it once. In this system, idempotency is enforced by DB UNIQUE constraints — not in-memory checks —
so concurrent duplicate requests resolve atomically.

**Idempotency key**
A unique identifier for a payment event stored in the database with a UNIQUE constraint. A
second request with the same key hits the constraint and gets the cached response without
re-processing.

**Jitter**
Random variation added to backoff delays. Prevents synchronized retry storms: if 100 consumers
all back off for exactly 5s, they all retry simultaneously. Adding ±20% random jitter spreads
them out over time.

**msg.term()**
A NATS JetStream operation that acknowledges a message as permanently undeliverable, removing
it from the consumer's delivery queue without retry. Used for poison messages.

**ON CONFLICT DO NOTHING**
A Postgres clause that silently ignores an INSERT if it would violate a UNIQUE constraint.
Used by consumers to absorb duplicate deliveries — the second insert does nothing, the first
result stands.

**Outbox pattern**
Writing a message to a database table (the outbox) in the same transaction as the business
operation, then having a separate worker publish it to the Event Bus. Ensures the message is
never lost — if the worker crashes, the outbox row remains (dispatched=false) and will be
retried on restart.

**Outbox Worker**
The process that polls the outbox table (using SKIP LOCKED to avoid contention), publishes
undelivered rows to the Event Bus, and marks them as dispatched — atomically. Replaces the
name "Message Relay" which is sometimes used in other contexts. In this simulation: `outbox-worker`.

**Partition**
A subdivision of the Event Bus where messages with the same key are always routed to the same
partition, preserving their order. Partition key = `payment_id` — events for the same payment
stay ordered; events for different payments are independent.

**Poison message**
A message that a consumer cannot process regardless of how many times it is retried — e.g.
a malformed payload that fails JSON parsing. Must be terminated (not retried) to avoid
permanently stalling the consumer. See `msg.term()`.

**Rate limiting (sliding window)**
Restricting how many requests a client can make within a rolling time window. Implemented at
the API Gateway to protect downstream resources. Returns 429 with a `Retry-After` header.

**Reconciliation drift**
A condition where the ledger's debit entries (DR) do not match its credit entries (CR) for a
given payment — indicating a partial write that was not rolled back or retried to completion.
The reconciler detects this gap and surfaces it so it can be investigated and corrected.

**Retry**
Re-attempting a failed operation after a delay. Combined with backoff and jitter to avoid
overwhelming a recovering service.

**SKIP LOCKED**
A Postgres SELECT modifier that skips rows currently locked by another transaction. Used by
the Outbox Worker to allow multiple worker instances to run without contending for the same rows.
