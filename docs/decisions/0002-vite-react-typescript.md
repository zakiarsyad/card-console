# ADR-0002 — Vite + React + TypeScript

**Status:** Accepted  
**Date:** 2026-06

## Context

The project is a browser-only SPA. It needs:
- A component model for the three-column layout, checkout form, log strip, merchant view
- TypeScript for the simulation engine types (strict type safety on NodeId, StepKind, etc.)
- Fast local development iteration
- A build output that is a static folder deployable anywhere

Candidates considered: Vite + React, Astro + React island, SvelteKit, plain HTML + TS.

## Decision

Vite + React + TypeScript. No framework router, no SSR, no meta-framework.

## Reasoning

**React** is the right component model here. The UI has meaningful state (current scenario,
simulation status, log entries, node states, merchant events) that flows down to multiple
components. React's hook model (`useSimulation`) makes this clean to wire. The team (future
contributors, interviewers looking at the code) will be familiar with it.

**Vite** over CRA or webpack because: instant dev server start, fast HMR, small config surface,
first-class TypeScript support, produces a clean `dist/` with hashed asset filenames.

**No Astro.** Astro is excellent for content sites and partial hydration. This app is fully
interactive from the start — there is no static content that benefits from partial hydration.
Astro would add complexity (island boundaries, `client:only` directives) with no benefit.

**No Svelte/SvelteKit.** Svelte has a smaller bundle and good animation primitives, but the
simulation engine is pure TypeScript that would work in any framework. React is the more legible
choice for a portfolio piece that engineers will read.

**Plain HTML + TS** was considered for simplicity, but the component model for resetting and
updating the merchant view / log strip is genuinely complex enough to benefit from React.

## Consequences

- Standard React patterns apply: hooks for state, refs for DOM/SVG, context for speed multiplier
- GSAP is added for animation (React's animation story is weak for SVG path following)
- Bundle size is manageable: React + ReactDOM ~45KB gz, GSAP MotionPath ~20KB gz
- No router needed — single page, no URL changes
