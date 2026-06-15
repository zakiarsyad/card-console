# ADR-0005 — Simulation engine decoupled from DOM and React

**Status:** Accepted  
**Date:** 2026-06

## Context

The simulation engine needs to model each scenario as a sequence of steps with timing,
fan-out, and state transitions. There are two architectural choices:

1. **Coupled:** engine is React state + `useEffect` chains that directly manipulate the DOM
   and update component state in place
2. **Decoupled:** engine is pure TypeScript (no DOM, no React imports), emits events that
   the animation layer and React components consume independently

## Decision

Decoupled. The engine (`src/engine/`) has zero DOM or React imports.

## Reasoning

**Testability.** A pure TypeScript runner can be unit-tested with Vitest without a DOM.
Step ordering, fanout parallelism, speed scaling, and instant mode can all be verified
programmatically. A React-coupled engine requires `renderHook` and async act() for every test.

**Separation of concerns.** The engine knows what happens and when. The animation layer
knows how to move dots. React knows how to render panels and log entries. None of these
need to know about each other's internals. Changes to the SVG layout (e.g. repositioning
a node) do not require touching scenario definitions.

**Instant mode simplicity.** Instant mode (speedMultiplier = Infinity) means `delayMs / Infinity
= 0` — all steps fire with no real delay, the simulation completes synchronously, and the
animation layer applies final state. This is trivial in a decoupled engine. In a React-coupled
engine it requires suppressing re-renders and batching state updates.

**Scenario definitions as data.** Because the engine is decoupled, a `ScenarioDefinition` is a
plain TypeScript object — no JSX, no hooks, no closures over component state. This makes
scenarios easy to read, easy to add, and impossible to accidentally couple to the UI.

## Consequences

- `src/engine/` contains only `.ts` files — no `.tsx`, no React imports, no `document` access
- `useSimulation.ts` is the boundary: it creates a runner instance, subscribes to `SimEvent`,
  and exposes derived React state to components
- The animation layer (`src/animation/`) is also separate from React — it receives `SimEvent`
  via a callback and directly manipulates SVG elements through `document.getElementById`
- Three layers, three responsibilities: engine → animation + hook → components
