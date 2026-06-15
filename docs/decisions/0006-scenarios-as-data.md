# ADR-0006 — Scenarios as declarative data, not imperative code

**Status:** Accepted  
**Date:** 2026-06

## Context

Each scenario could be implemented in two ways:

1. **Imperative:** a scenario is an `async function` that calls `await traverse('gateway',
   'ingest')`, `await process('ingest')`, etc. directly
2. **Declarative:** a scenario is a `ScenarioDefinition` object — an array of `ScenarioStep`
   values that the runner interprets

## Decision

Declarative. Scenarios are plain data objects exported from individual files.

## Reasoning

**Speed multiplier is trivial.** The runner divides every `delayMs` by the multiplier before
sleeping. In imperative scenarios, every `await sleep(ms)` call would need to read the current
multiplier at call time — a global or prop-drilled concern that leaks into every scenario file.
With declarative steps, the runner owns all timing and applies the multiplier in one place.

**Instant mode is trivial.** The runner can check `speedMultiplier === Infinity` once and
skip all `sleep` calls. Imperative scenarios would need a special code path in every function.

**Reset is trivial.** Cancelling a running scenario means aborting the runner's loop — one
`AbortController` in the runner. With imperative async functions, cancellation requires
careful cleanup in every scenario.

**Readability.** A `ScenarioDefinition` is a flat list of steps. Reading it top-to-bottom tells
you exactly what the scenario does without following async call chains. This matters for a
portfolio piece that will be read by engineers who didn't write it.

**Testability.** The runner can be tested against a synthetic scenario with known steps. Each
scenario file can be tested by asserting its step structure (correct node sequence, correct
log entries) without running the runner at all.

## Consequences

- `ScenarioStep` must cover all needed operations via `kind`: `traverse`, `process`, `fanout`,
  `retry`, `terminate`, `state`, `log`, `dlq`, `webhook`
- Complex patterns (e.g. circuit breaker state transitions mid-scenario) are expressed as
  `state` steps with `meta` — the runner and animation layer interpret `meta` by convention
- If a scenario needs behavior not expressible in the current step kinds, add a new `StepKind`
  rather than making a scenario imperative
- Fan-out steps (queue → 4 consumers) are expressed as `{ kind: 'fanout', to: ['ledger',
  'fraud', 'notification', 'webhook'] }` — the runner runs all target traversals in `Promise.all`
