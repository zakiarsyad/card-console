# ADR-0003 — SVG for the topology diagram

**Status:** Accepted  
**Date:** 2026-06

## Context

The core visual is a pipeline topology: ~12 nodes connected by arrows, with animated dots
traveling along the connections. Options considered:

1. **SVG** — inline SVG in React, paths defined by hand or generated
2. **Canvas (2D)** — `<canvas>` with requestAnimationFrame loop
3. **HTML + CSS** — nodes as `<div>` elements, connections as absolutely-positioned lines
4. **D3.js** — force-directed or manual layout via D3
5. **React Flow** — graph library with built-in node/edge model

## Decision

Inline SVG, hand-authored.

## Reasoning

**Paths are stable and known.** The topology does not change at runtime — it is not a
dynamic graph. There are exactly 11 nodes and ~16 connections. Hand-authoring the SVG gives
precise control over the visual result with no library overhead.

**GSAP MotionPath requires SVG paths.** The dot animation follows named `<path>` elements.
This is native SVG — Canvas would require re-implementing path following from scratch, and HTML
divs cannot carry a path that curves around bends.

**No D3 or React Flow needed.** These libraries earn their weight when the graph is dynamic or
data-driven. A fixed 11-node diagram does not need a layout algorithm or a force simulation.
D3 would add ~50KB and significant conceptual overhead for a task that a hand-authored SVG
handles in 200 lines.

**Accessibility.** SVG supports `<title>` and `<desc>` elements on node groups. Canvas has
no accessible DOM representation.

**Styling with CSS custom properties.** SVG `fill`, `stroke`, and `color` attributes can
reference CSS custom properties (`var(--color-ledger)`), keeping node colors in sync with the
design token system. Canvas cannot.

## Consequences

- The SVG is authored by hand in `TopologySVG.tsx` — node positions are pixel values in a fixed
  `viewBox`, scaled responsively via `preserveAspectRatio`
- All `<path>` elements that carry dots must have stable `id` attributes matching `PATH_IDS`
- Curved fan-out paths use cubic Bézier (`C` commands) — hand-tune control points if the
  diagram needs adjusting
- Adding a new node requires editing the SVG by hand and adding its path entries to `topology.ts`
