# Design

Visual language for the simulation. All values must live in `tokens.css` — never hard-coded.

## Design principles

- **Dark, minimal, technical** — looks like a developer tool, not a marketing page
- **Color encodes meaning** — each pipeline node has one consistent color used everywhere:
  SVG border, log strip label, status panel
- **Motion tells the story** — the dot movement is the primary communication medium; everything
  else supports it
- **Density over decoration** — pack information tightly; use whitespace to separate concern
  boundaries, not to decorate

## Color tokens

```css
/* tokens.css */
:root {
  /* ── Backgrounds ── */
  --bg-base:       #0d0d0d;   /* page background */
  --bg-surface:    #141414;   /* cards, panels, nodes */
  --bg-surface-2:  #0f0f0f;   /* left/right column bg */
  --bg-overlay:    #1a1a1a;   /* hover states */

  /* ── Borders ── */
  --border-subtle: #1e1e1e;   /* panel dividers */
  --border-muted:  #252525;   /* node default border */
  --border-focus:  #5b8dff;   /* active / selected */

  /* ── Text ── */
  --text-primary:   #e0e0e0;
  --text-secondary: #888;
  --text-muted:     #444;
  --text-dim:       #2a2a2a;

  /* ── Node accent colors (border + label in SVG, log strip, status panel) ── */
  --color-merchant:             #555;      /* dim grey — external party */
  --color-card-network:         #7ba3cc;   /* steel blue — external partner */
  --color-api-gateway:          #666;      /* neutral grey */
  --color-payment-api:          #5b8dff;   /* blue */
  --color-database:             #888;      /* neutral */
  --color-outbox-worker:        #666;      /* neutral grey */
  --color-event-bus:            #aaa;      /* light grey */
  --color-ledger:               #4caf87;   /* green */
  --color-risk-engine:          #9b7dff;   /* purple */
  --color-notification-service: #e09940;   /* amber */
  --color-webhook-service:      #e07070;   /* red */
  --color-dlq:                  #e07070;   /* red — dead end */

  /* Node background tints (very subtle) */
  --bg-payment-api:          #0f1825;
  --bg-ledger:               #0d1f0d;
  --bg-risk-engine:          #0f0d1f;
  --bg-notification-service: #1f160a;
  --bg-webhook-service:      #1f0d0d;

  /* ── Dot colors ── */
  --dot-default:     #5b8dff;
  --dot-success:     #4caf87;
  --dot-warning:     #e09940;
  --dot-error:       #e07070;

  /* ── Status / state colors ── */
  --status-ok:       #4caf87;
  --status-warn:     #e09940;
  --status-error:    #e07070;

  /* ── Scenario group tag colors ── */
  --tag-happy-bg:        #0d1f0d;
  --tag-happy-fg:        #4caf87;
  --tag-failure-bg:      #1f0d0d;
  --tag-failure-fg:      #e07070;
  --tag-degradation-bg:  #1f160a;
  --tag-degradation-fg:  #e09940;

  /* ── Circuit breaker state colors ── */
  --cb-closed:       #4caf87;
  --cb-open:         #e07070;
  --cb-half-open:    #e09940;

  /* ── Typography ── */
  --font-mono: 'SF Mono', 'Fira Code', 'Cascadia Code', monospace;
  --font-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;

  --text-xs:   9px;
  --text-sm:   10px;
  --text-base: 11px;
  --text-md:   12px;
  --text-lg:   14px;
  --text-xl:   20px;

  /* ── Spacing ── */
  --space-1:  4px;
  --space-2:  8px;
  --space-3:  12px;
  --space-4:  16px;
  --space-5:  20px;

  /* ── Radii ── */
  --radius-sm: 3px;
  --radius-md: 5px;
  --radius-lg: 8px;

  /* ── Layout ── */
  --col-left:  200px;  /* scenario list */
  --topbar-h:  38px;
  --log-h:     100px;

  /* ── Animation ── */
  --dot-size:       9px;        /* dot diameter */
  --dot-blur:       0px;        /* no blur — clean */
  --traverse-min:   300ms;      /* minimum segment duration at 1× */
  --node-pulse-dur: 400ms;      /* node flash on dot arrival */
  --transition-ui:  150ms;      /* hover / selection transitions */
}
```

## Node styling rules

Every node in the SVG follows this pattern:
- `fill`: `--bg-surface`
- `stroke`: the node's `--color-{node-id}` token (e.g. `--color-ledger`, `--color-webhook-service`)
- `stroke-width`: `1.5` for primary pipeline nodes; `1.2` for secondary; `1` for DB mini-boxes
- Label text: the node's `--color-{node-id}` token, weight 700, 9.5px
- Sub-label text: a dimmer version (60% opacity of the color), 7.5px

The `--color-{node-id}` tokens use CSS custom property naming that mirrors the `NodeId` type exactly, with hyphens preserved.

## Dot styling rules

- Shape: `<circle>` with `r="4.5"` (diameter = `--dot-size`)
- Color: matches the segment's source node color
- No shadow, no glow — clean hard circle
- Opacity: 1 while traveling; removed from DOM on arrival
- Multiple dots travel independently — no merging

## Log strip styling

```
+28ms   LEDGER            DR_RECEIVABLE / CR_REVENUE_PENDING · 2 entries committed
  ↑       ↑                                     ↑
  dim   node color                       --text-secondary
  grey   bold 700                        with --text-primary for values
```

- Font: `--font-mono` throughout
- Node label color: matches `--color-{node-id}`
- Timestamp: `--text-dim`
- Message: `--text-secondary`, values highlighted in `--text-primary`

## Typography rules

- All UI chrome (labels, metadata, status): `--font-mono`
- Body text / descriptions: `--font-sans`
- Node labels in SVG: `font-family="monospace"` (SVG attribute)
- No font sizes below `--text-xs` (9px)
- No font weights other than 400, 600, 700, 800

## Layout rules

- Left column: fixed `--col-left` (200px) — scenario list, grouped buttons, Run button
- Right column: `flex: 1` — the pipeline diagram hero + log strip + status panel
- Topbar: `--topbar-h` (38px), full width — speed control + scenario title
- Log strip: `--log-h` (100px), pinned to bottom of right column
- Status panel: sits between pipeline SVG and log strip
- Panels separated by `1px solid var(--border-subtle)` — never shadows
- No checkout form, no merchant card panel — this is not a commerce UI

## Responsive

- Min supported width: 900px (both columns visible at comfortable width)
- Below 900px: scenario list collapses to a drawer or modal
- The SVG topology scales with `viewBox` — no fixed pixel widths on the SVG element
