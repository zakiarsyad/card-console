# ADR-0004 — GSAP for dot animation

**Status:** Accepted  
**Date:** 2026-06

## Context

Dots must travel along curved SVG `<path>` elements with:
- Precise path following (not just linear interpolation between endpoints)
- Speed control (multiply or pause all in-flight animations)
- Concurrent animations (multiple dots at the same time in burst / fan-out scenarios)
- `prefers-reduced-motion` support (skip to end instantly)

Options considered:
1. **GSAP + MotionPath plugin** — industry-standard animation library
2. **Web Animations API (WAAPI)** — native browser API
3. **CSS animations with `offset-path`** — pure CSS path following
4. **`requestAnimationFrame` + `getPointAtLength`** — hand-rolled

## Decision

GSAP with the MotionPath plugin.

## Reasoning

**`offset-path` CSS** supports path following but has limited browser support for complex paths
and no programmatic speed control at runtime. Pausing or speeding up requires CSS variable
hacks.

**Web Animations API** supports path following via `offsetPath` in the effect keyframes, but
the API for controlling playback rate across multiple concurrent animations is verbose, and
browser support for `offset-path` in WAAPI is inconsistent in 2025.

**`requestAnimationFrame` + `getPointAtLength`** is fully controllable but requires ~100 lines
of animation bookkeeping per dot (easing, completion callbacks, speed changes mid-flight,
cleanup). Reinventing what GSAP provides is not a good use of time in a portfolio project.

**GSAP MotionPath** is the standard tool for this exact use case:
- `gsap.to(dot, { motionPath: { path: '#path-id' }, duration, ease })` — one line per dot
- `gsap.globalTimeline.timeScale(n)` — scales all running animations instantly
- `tween.pause()` / `tween.resume()` — for instant mode (skip to end)
- Well-documented, stable, free for non-commercial use, ~20KB gz for MotionPath plugin

## Consequences

- GSAP and `@gsap/react` are production dependencies
- The MotionPath plugin must be registered: `gsap.registerPlugin(MotionPathPlugin)`
- Speed multiplier is implemented via `gsap.globalTimeline.timeScale(multiplier)` — affects
  all running tweens, not just dots (acceptable since no other tweens run simultaneously)
- For `prefers-reduced-motion`: `gsap.globalTimeline.timeScale(Infinity)` instantly completes
  all animations; alternatively, skip `gsap.to` entirely and apply final state immediately
- Dots are plain SVG `<circle>` elements created and removed by the animation layer, not
  managed by React — this keeps React out of the animation hot path
