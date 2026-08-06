# Desktop Wealth Forecast UI Redesign

**Date:** 2026-08-05  
**Status:** Approved

## Purpose

Refresh the Wealth Forecast desktop UI from the current sparse two-pane layout to the cleaner, minimalist, premium composition shown in the supplied second reference image. The redesign is visual-only: every existing simulation, control, URL, accessibility label, and interaction must continue to behave the same way.

## Goals

- Match the second reference's visual hierarchy: framed app canvas, compact header, three-column desktop layout, grouped summary metrics, chart card, insights card, and projection table card.
- Make the main question readable in seconds: current inputs are easy to scan, the three headline outcomes are prominent, and the chart has clear context.
- Improve perceived quality with warm white surfaces, hairline borders, soft shadows, consistent 16–18px radii, quiet secondary text, and the existing indigo accent.
- Keep the current mobile controls drawer and narrow-screen behavior intact; desktop is the target viewport for this pass.

## Non-goals and invariants

- Do not change `Params`, the simulation engine, percentile calculations, URL serialization, debounce behavior, scenario semantics, reset semantics, or chart data.
- Do not add persistence, navigation, backend calls, authentication, or new user workflows.
- Do not remove or rename existing control labels, roles, `aria-label` values, or test-facing interaction names.
- Do not change the default scenario or any displayed values produced by the current state.
- The new right-column insights are display-only interpretations of values already present in `App`; they do not create new state or actions.

## Visual direction

### Canvas and tokens

Use a cool off-white page background with a centered white app canvas on desktop. The canvas has a 14–16px inset, rounded 18px corners, and a soft diffused shadow. Cards use white surfaces, `#e7e9f0` hairlines, and subtle inner contrast rather than heavy borders.

Keep the existing Inter Variable font and indigo palette, tuned to the following roles:

| Role | Value | Use |
|---|---|---|
| Page background | `#f5f6fa` | desktop body around the canvas |
| Surface | `#ffffff` | canvas and cards |
| Ink | `#141625` | headings, labels, primary values |
| Secondary text | `#697187` | descriptions, table values, helper copy |
| Hairline | `#e7e9f0` | card and row separators |
| Accent | `#5a52e0` | active controls, primary action, risk value |
| Accent soft | `#efeeff` | icon circles and quiet highlights |
| Path | `#e6467f` | sample-path chart lines |

Use tabular numerals for all money, percentage, age, and simulation values. Preserve the existing compact money formatting.

### Desktop shell

At the large desktop breakpoint, `App` renders an inset canvas with:

1. Header spanning the canvas width.
2. A three-column content area below the header:
   - left controls card, approximately 288px wide;
   - flexible center column for headline summary and chart;
   - right column, approximately 304px wide, for insights and projections.
3. Consistent 14–16px gaps between columns and cards.

At widths below the large desktop breakpoint, the existing responsive structure remains the fallback. The mobile controls button continues to open the same fixed overlay drawer, and no control behavior changes.

### Header

Keep the existing `Header` props and callbacks. Restyle it as a compact in-canvas header with:

- a rounded indigo-to-violet logo tile containing a small decorative chart-line mark;
- a two-line brand lockup: `Wealth Forecast` and `Monte Carlo Portfolio Simulation`;
- the current age-to-end-age context retained as quiet supporting text where space allows;
- the existing Nominal $ / Real $ segmented control with the same `aria-pressed`, title, and callback behavior;
- the existing Re-run callback in a stronger indigo pill button, with its accessible name preserved.

The mobile `Controls` button remains available and retains its current accessible behavior.

### Controls card

Keep `ScenarioPicker`, `ControlPanel`, `ParamRow`, and Reset wired to the same callbacks. Present them inside one rounded card with:

- `Scenario` as the first, clearly boxed select;
- labels and values aligned on a consistent baseline;
- slider tracks with a visible indigo filled portion and a larger, softly bordered thumb;
- small non-interactive info marks only where they improve scanability, never as new actions;
- quiet separators between Plan, Market, and Simulation groups;
- seed microcopy and Reset in a restrained footer area.

The controls must remain native inputs/selects so keyboard, screen-reader, and existing tests continue to work.

### Summary card

Render the existing `SummaryCards` values inside one horizontal card. The three stats remain the same:

- Median at the selected end age;
- Even the worst 5% end with;
- Chance of running out.

Use uppercase micro-labels, 30–34px semibold/tabular values, vertical dividers on desktop, and the indigo accent only for the run-out value. The existing `aria-live` region remains on the summary group.

### Chart card

Wrap the existing `FanChart` and legend in a card with:

- title `Portfolio value over time`;
- subtitle showing the current simulation count, e.g. `10,000 Monte Carlo simulations`;
- the existing 90% of futures / Median / Sample paths legend aligned to the top right;
- the existing `showPaths` button and pending `Updating…` status preserved;
- a quiet explanatory footer below the chart describing that outcomes are simulated and use the selected display unit.

Only chart presentation changes: grid lines become lighter/dashed, axes and labels use the new secondary text color, the fan remains indigo, the median remains ink, sample paths remain rose, and tooltip/series behavior is unchanged.

### At-a-glance card

Add a display-only `AtAGlance` presentation component in the right column. It receives already-formatted, already-derived text from `App` and has no callbacks. It contains:

- the current narrative paragraph;
- a compact row for running-out risk using the existing probability;
- a compact row for long-term outlook using the existing end-age median;
- a compact row describing the current net saving/spending flow using existing plan values.

Each row has a simple inline SVG icon inside an accent-soft circle. The card must remain accurate for saving-only, spending-only, and zero-net-flow scenarios. It must not present a clickable affordance.

### Projection table card

Keep `Notes` as the existing source of the expected-balance table and preserve its `Expected balance by age` accessible table name and scrollable body. Move the narrative into `AtAGlance` and style the table as a separate right-column card with:

- heading `Projected portfolio at age…`;
- compact sticky table header;
- tabular right-aligned balances;
- a compact scroll region with the current rows and values.

No new table navigation or full-screen table action is introduced, because that would change functionality beyond the requested visual redesign.

## Component and data-flow changes

- `src/App.tsx`: preserve all state and callbacks; change only the desktop shell composition, card wrappers, and derived display-only text passed to `AtAGlance`.
- `src/components/Header.tsx`: presentational restyle and logo markup; keep props and callback behavior unchanged.
- `src/components/ControlPanel.tsx`, `src/components/ScenarioPicker.tsx`, `src/components/ParamRow.tsx`: styling and grouping changes only; preserve native control semantics and existing accessible labels.
- `src/components/SummaryCards.tsx`: card wrapper and desktop stat layout; preserve calculations and live region.
- `src/components/Notes.tsx`: table-card styling and heading structure; preserve narrative/table props and table accessibility.
- `src/components/AtAGlance.tsx`: new presentational card for display-only insight rows.
- `src/lib/notes.ts`: add a pure helper for the three display-only insight strings if needed; it must consume existing values and have no side effects.
- `src/components/FanChart.tsx` and `src/lib/buildFanOption.ts`: chart card sizing and visual option updates only; preserve series order, tooltip data, path toggle, and unit conversion.
- `src/styles/globals.css`: desktop canvas/card tokens, slider thumb styling, focus styles, and global background treatment.

The existing `useSimulation`, `lib/*` calculation modules, URL codec, and state transitions remain untouched.

## Loading, invalid, and error states

Keep the current invalid-horizon, simulation-error, and initial-calculation branches. Present their messages inside the same center-column card treatment so they remain visually consistent without changing text, roles, or timing.

## Testing and acceptance

- Existing Vitest component tests continue to pass without changing user-facing labels or callbacks.
- Add focused tests for `AtAGlance` display states: run-out text, median outlook, saving-only/spending-only/net-zero flow copy, and absence of interactive controls.
- Add or update App assertions for the new desktop headings/cards while retaining existing URL, scenario, reset, rerun, unit-toggle, pending-status, and mobile-drawer assertions.
- Run `npm test`, `npm run typecheck`, and `npm run build`.
- Run the Playwright smoke suite at the existing desktop and narrow viewports.
- Capture a desktop screenshot at approximately 1440×900 and visually verify: inset canvas, three columns, summary/chart hierarchy, right-column cards, readable chart, and no overflow or clipped controls.

Success means the desktop view visually follows the second supplied reference while every existing test-facing interaction and computed value remains intact.
