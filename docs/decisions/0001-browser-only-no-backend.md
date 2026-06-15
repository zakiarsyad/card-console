# ADR-0001 — Browser-only simulation, no backend

**Status:** Accepted  
**Date:** 2026-06

## Context

This is a portfolio piece intended to demonstrate distributed payments engineering depth to
engineers and hiring managers who visit a URL. The engineering concepts being showcased —
idempotency, fan-out, circuit breakers, DLQ, retry backoff — all live in a backend system.

The real backend (`manifold`) already exists as a separate repository. It implements every
concept correctly with real NATS JetStream, real Postgres, real consumers.

The question is: should this simulation connect to that backend (or a new backend), or should
it run entirely in the browser?

## Decision

Browser-only. No backend of any kind.

## Reasoning

**Availability.** A backend requires hosting that stays up. If the Fly.io instance is cold,
sleeping, or has a quota problem, the visitor sees a broken demo. A static site served from
Vercel/Netlify/GitHub Pages is available 100% of the time.

**Simplicity of deployment.** `vite build` → upload `dist/`. No Dockerfile, no environment
variables, no Postgres, no NATS. Anyone can fork and deploy in under five minutes.

**Control over the demo.** With a real backend, the "interesting" engineering cases (circuit
breaker tripping, DLQ filling up) only happen under specific conditions. The simulation can
guarantee every case is triggerable by the visitor on demand, every time.

**The engineering depth is in the knowledge, not the runtime.** What impresses an interviewer
is the accurate modelling of the causal chain — not whether the database write actually happened.
The simulation engine must model each scenario correctly; the same knowledge applies whether the
code runs a real consumer or a state machine.

**The real backend exists.** Anyone who wants to see actual code can look at the `manifold`
repo. The simulation is the legible surface; the backend is the proof of implementation.

## Consequences

- No API calls, no environment variables, no server config
- All scenarios must be modelled accurately in TypeScript — a wrong simulation is worse than none
- Timing values are representative (realistic feel) not exact (not benchmarked against real infra)
- Cannot show truly concurrent processing — parallelism is simulated via `Promise.all` with delays
