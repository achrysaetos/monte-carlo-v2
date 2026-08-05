# Wealth Forecast — Monte Carlo Simulator

**Date:** 2026-08-05
**Status:** Approved for implementation

## Purpose

A personal, client-side Monte Carlo simulation tool that answers one question: *"How much will I have at each age?"* The user sets a handful of inputs (current age, forecast horizon, starting balance, flat annual saving, flat annual spending, expected market return, volatility, inflation) and instantly sees a percentile "fan" chart of their net worth as it might evolve, along with headline summary numbers.

The tool is deliberately a **personal tool**: no backend, no accounts, no persistence beyond the URL. It must be *intuitive* (readable in seconds), *powerful* (adjustable parameters drive everything), *flexible* (real/nominal view, re-rollable simulations, sample-path view), and *premium-feeling* (refined "Ivory" visual style).

## Core question

Owning the phrasing: *given how I save, spend, invest, and how old I start, what is the range of net worth I can expect to hold at ages from now to a horizon year?*

## Stack

- Vite (dev server + build) — React — TypeScript
- Tailwind CSS + shadcn/ui (Button, Slider-ish inputs, Toggle/segmented control, Tooltip; styled to the Ivory theme)
- ECharts (charting; native support for gradient area bands, crosshair tooltips, many faint line series, and unclipped y-values such as flat/zero runs)
- Vitest + React Testing Library (unit + component tests); Playwright for a small e2e check
- Inter font for UI + tabular numerals on numbers

## Architecture

```
monte-carlo-v2/
├── index.html
├── src/
│   ├── main.tsx / App.tsx          # app shell: params state + URL sync
│   ├── lib/
│   │   ├── types.ts               # Params, Results, percentile types
│   │   ├── rng.ts                 # mulberry32 seeded PRNG + Box–Muller normals
│   │   ├── simulate.ts            # pure engine: balance paths over time
│   │   ├── percentiles.ts         # per-age p5/p25/p50/p75/p95 computation
│   │   ├── convert.ts             # nominal → real transform, $ formatting
│   │   └── url.ts                 # params <-> query-string codec
│   ├── hooks/
│   │   └── useSimulation.ts       # debounce, run sims, memoize results
│   ├── components/
│   │   ├── controls/              # sidebar parameter rows (slider + input)
│   │   ├── chart/FanChart.tsx     # ECharts fan (bands, median, sample paths)
│   │   └── SummaryRow.tsx         # 3 headline numbers above the chart
│   └── styles / theme (Tailwind tokens for the Ivory palette)
├── tests/…                        # as per Testing section
```

**Units and interfaces** (each can be changed without affecting the others):

| Unit | What it does | Input → Output |
|---|---|---|
| `rng.ts` | Deterministic random normal draws | `(seed, n)` → `n` N(0,1) values |
| `simulate.ts` | Runs N life paths | `params (no UI shape)` → `rawPaths: number[][]`, per-path run-out flags |
| `percentiles.ts` | Collapses paths to bands | `rawPaths` → per-age `p5..p95` + `summary` |
| `convert.ts` | Display transform | nominal series + inflation + ages → real series (or identity) |
| `url.ts` | Persistence/enums | `params` ↔ `?a=…&b=…` string (lossless, invalid-tolerant) |

## Simulation engine

**Inputs** (`Params`):
- `currentAge` (number, e.g. 30)
- `endAge` (horizon, e.g. 95)
- `initialBalance` ($)
- `annualSaving` ($, flat every year)
- `annualSpending` ($, flat every year)
- `expectedReturn` (% / year)
- `volatility` (% / year)
- `inflation` (% / year)
- `simCount` (500…50,000, default 10,000)
- `seed` (integer, fixed default for boot determinism; "Re-roll" replaces it)
- `unit`: `'real' | 'nominal'`
- `showPaths`: boolean (faint sample-path overlay)

**Core recurrence** (per simulated life, per year):
1. `balance = max(0, balance + annualSaving − annualSpending)`
2. `balance *= (1 + r)`, with `r = exp(μ + σ·z) − 1`, `z ~ N(0,1)` from the seeded PRNG, and `μ = ln(1 + expectedReturn) − σ²/2`, `σ = volatility`.

- `balance` never goes negative; when it hits 0 the path is "run-out" and further years stay at 0.
- Years run from `currentAge` to `endAge` inclusive → `T = endAge − currentAge + 1` ages per path, `T ≤ 100` (guarded).
- Engine stays **nominal**; real dollars are a display transform applied after.
- Deterministic: identical `(params, seed)` ⇒ identical result.

**Outputs**

- `ages: number[]` — string of years behind
- `bands`: per age `{p5, p25, p50, p75, p95}`
- `summary`:
  - `medianAtEnd` — p50 at end age
  - `p5AtEnd`
  - `runOutProbability` — fraction of paths that touched 0 at any age
- `samplePaths: number[][]` — every ~`nth` future path (~40 faint lines), drawn once per sim run (not re-derived per toggle — cost is negligible)

**Performance target:** ~1M–3M operations for 10k sims × 60 yrs; debounced recompute (~150 ms debounce) while dragging, immediate recompute on discrete changes (toggle/button). 50k sims still sub-300 ms; we do not use a web worker in v1.

## UI & visual style ("Ivory")

Ivory is the approved visual direction: warm white/gray paper tones, hairline borders, black-and-white ink with one indigo accent (`#5a52e0`), an emerald for the saving value, thin large numerals (tabular, weight ~250–300) for headline numbers, soft diffused shadows, radius ~16 composition.

Layout (from the approved Ivory mockup, v3):
1. **Header**: cream-logo mark (indigo→violet gradient tile) + "Wealth forecast"; right-aligned `Real $ | Nominal $` segmented control + `↻ Re-run` primary indigo button.
2. **Sidebar** (~252px) — parameter groups `Plan` (age, forecast-to, start-with, save-each-year [+emerald], spend-each-year) and `Market` (expected return, volatility, inflation). Each row: label left, value right (tabular nums); a 3px slider track below with filled value accent. Footer microtext: `10,000 simulated futures · seed 42`.
3. **Main**: three headline numbers (uppercase micro-labels, 27px thin tabular): `Median at 95`, `Worst 5% still ends at`, `Chance of running out`.
4. **Fan chart**: gradient indigo area bands (layered), ink 2px median line, faint rose sample paths (toggleable), hover crosshair + tooltip chip `Age 77 · median $1.7M`, minimal x labels (`Age 30`, `45`, `60`, `75`, `90`, `95`), quiet legend at footer (90% of futures / median / paths / "Hover any age").
5. **Responsive**: sidebar collapses to a toggleable overlay/pane under ~900px (desktop-first is fine).

Typography/scale: use Tailwind's text-sm/base/lg; spacing on 4/8/12/16/24/32; one H1-equivalent (the plot title). Only accent color = indigo (#5a52e0); emerald reserved for the saving figure.

## Data flow & state

- Single `params` object is the source of truth, held in `App`.
- Any change → update `params` → (debounced) recompute → re-render. Slider drags set state continuously but the *simulation* memo only recomputes after the debounce window; the input value updates instantly.
- Real/`nominal` view and `showPaths are pure render-time toggles (no re-simulation; independent re-render cheap).
- URL sync: `history.replaceState` (not history spam) — `url.ts` codec round-trips lossless for all params. Parsing is tolerant: defaults fill any missing or invalid value, never throws on a bad query string.
- `seed` persistence in the URL ⇒ shared link reproduces the exact chart; default boot to a stable fixed default seed.

## Edge cases & failure

- `endAge ≤ currentAge` → inline block under the field + quiet empty chart with hint `"Set your forecast horizon"`. No crash.
- Bounds clamp (sliders + typed inputs share the range): ages 0–120 (hard caps), return −10%…20%, vol 0…50%, inflation 0…15%, saving/spending/starting all ≥ 0 (upper no limit), simCount 500…50,000.
- Money run-out: handled engine-side, floor at 0, affects both the chart and the run-out statistic.
- Extreme inputs (e.g. 100% vol, 0% return) → degenerate but valid output (wider/flat bands), never a crash; bounds prevent most nonsense.
- No backend ⇒ no network/loading/auth states.
- ECharts renders degenerate ranges fine by construction.

## Testing

- **Unit (Vitest)**: 
  - determinism (same params+seed ⇒ byte-identical output),
  - band ordering (p5 ≤ p25 ≤ p50 ≤ p75 ≤ p95 at each age),
  - floor-at-zero & run-out detection (crafted path cuts $0 exactly),
  - degenerate runs (0%/−100% returns) produce the analytic result (balance = initial + (saving−spend) × years, or 0),
  - distribution check (a fixed seed's mean/std) aligns with the requested μ/σ within tolerance,
  - real/nominal transform correctness (golden-value check),
  - url codec round-trip + corrupt-string tolerance.
- **Component tests**: param change → summary numbers render new outcome; re-roll changes seed; real/nominal toggle changes displayed values without a resim (spy on the hook).
- **E2E (Playwright)** — a small set: app boots to the default fan, drag a slider → chart + numbers update, toggle real↔nominal, click re-run → seed changes → still renders.
- **Manual**: compare to the mocked mockup shape for the default scenario; invoke the boundary slider values and confirm the "empty horizon" empty state.

## Acceptance

- Default scenario (age 30, $250k start, +$48k saving/yr, −$36k spending/yr, 7% return, 15% vol, 3% inflation, end 95) renders a fan + ~$4.9M median + < 1% run-out-style numbers in under a second (target ~200ms).
- Changing any param (including drags) reflects in chart and numbers within ~200ms.
- Same-effort same-app-reload/shared-link reproduces results (determinism).
- Empty/horizon-invalid inputs show the guided empty state, not a blank slate.
- Responsive: keyboard and screen-reader parity for all controls at minimum — labels, sliders use native input ranges, tooltip is mouse-optional (keyboard focus or tap reveals).