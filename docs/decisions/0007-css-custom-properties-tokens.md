# ADR-0007 — CSS custom properties for design tokens

**Status:** Accepted  
**Date:** 2026-06

## Context

Colors, spacing, typography, and animation timings need to be consistent across three surfaces:
1. React components (CSS modules or inline styles)
2. SVG node attributes (`fill`, `stroke` — SVG attributes, not CSS properties)
3. GSAP animation durations

Options considered:
1. **CSS custom properties** (`--color-ledger: #4caf87`) in a global `tokens.css`
2. **Tailwind CSS** with a custom theme config
3. **CSS-in-JS** (styled-components, emotion)
4. **TypeScript constants** (`export const COLOR_LEDGER = '#4caf87'`)

## Decision

CSS custom properties in a global `tokens.css`, with a parallel TypeScript `tokens.ts` for
values needed in GSAP (durations) and SVG attributes that can't use `var()`.

## Reasoning

**SVG attribute compatibility.** SVG `stroke` and `fill` attributes support `var(--token)` in
modern browsers. This means node colors in the SVG diagram can reference the same tokens as
the React components — one source of truth.

**No Tailwind.** Tailwind's value proposition is utility-first class composition. This project
has a small, stable set of components; the overhead of a PostCSS pipeline and a custom theme
config is not justified. Tailwind also doesn't help with SVG attributes.

**No CSS-in-JS.** Adds runtime overhead and a build dependency. CSS custom properties give the
same dynamic theming capability (change a variable, everything updates) without any JavaScript.

**TypeScript constants for GSAP.** GSAP durations are JavaScript numbers — they can't read CSS
variables at authoring time. A small `src/styles/tokens.ts` exports duration constants that
mirror the CSS token values. These are the only duplicated values; a comment in both files
points to the other.

## Consequences

- `src/styles/tokens.css` is the authoritative source for all visual values
- `src/styles/tokens.ts` mirrors animation timing values only — kept in sync manually
- No CSS preprocessor (no Sass, no Less) — custom properties handle all dynamic values
- All component styles use `var(--token-name)` — no hard-coded hex, px, or ms values
- SVG node groups use `stroke="var(--color-ledger)"` syntax in JSX (valid in React SVG)
