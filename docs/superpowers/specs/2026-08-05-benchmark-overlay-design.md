# Benchmark Overlay Design

Date: 2026-08-05
Status: Approved

## Purpose

Add a benchmark overlay to the fan chart: switch the chart's overlay from Monte Carlo sample paths to real-world net-worth-by-age benchmark lines from `data/us_china_net_worth_by_age.csv` (U.S. top 10% / top 1% in USD 2022, China top 10% / top 1% in CNY 2018, ages 22–80). The fan bands and median line always stay; the overlay switches between paths and benchmark.

## Design decisions

- **Bundled raw import.** The CSV is imported at build time via Vite `?raw` and parsed once by a new pure `src/lib/benchmark.ts`. No runtime fetch, deterministic, works in dev/preview/dist, and the CSV file stays the editable single source of truth (2KB — bundling costs nothing).
- **All four columns, fixed FX rate.** China columns convert CNY→USD at `FX_RATE = 7.2` (named constant, documented; stale-rate risk accepted). Everything lands on the app's existing `$` axis and `formatMoney`.
- **Benchmark shown as-is.** No real/nominal inflation conversion — the benchmark is a historical real-dollar snapshot; deflating it by the sim's inflation factors would double-distort. Display-only note in the UI tooltip.
- **One overlay param.** `showPaths: boolean` becomes `overlay: 'off' | 'paths' | 'bench'` (type `Overlay`). Default `'paths'` preserves today's default view. URL key `overlay`, values `off|paths|bench`; legacy shim maps old `paths=true|false` links onto `'paths'`/`'off'`. Display-only: never in `engineParams`, so switching overlays never re-runs the simulation.
- **3-state segmented control** in the chart header, styled like the Real $ / Nominal $ switch: Off | Sample paths | Benchmark.

## Data model

New module `src/lib/benchmark.ts`:

```ts
export const FX_RATE = 7.2; // CNY per USD — fixed conversion rate

export interface BenchmarkSeries {
  id: 'us10' | 'us1' | 'cn10' | 'cn1';
  label: string;   // "U.S. top 10%", "U.S. top 1%", "China top 10%", "China top 1%"
  vintage: string; // "2022" (US), "2018" (China)
  values: Map<number, number>; // age → USD (CNY columns already divided by FX_RATE)
}

export const BENCHMARK_AGES: number[];                        // 22..80
export const BENCHMARK_SERIES: BenchmarkSeries[];             // 4 entries, CSV column order
export function benchmarkValueAt(age: number): (number | null)[]; // per-series value, null outside 22–80
```

- CSV imported as `import raw from '../../data/us_china_net_worth_by_age.csv?raw'` (`vite/client` types already cover `?raw`).
- Tiny parser (~20 lines, no dependency): handles double-quoted header fields with commas (`"U.S. top 10% (USD, 2022)"`) and strips quotes; numeric rows split on commas.
- `benchmarkValueAt(age)` returns the aligned values for the sim's age axis; `null` for ages outside the benchmark range (ECharts gap, `connectNulls` off).

## State & URL

- `Params.overlay: Overlay` replaces `showPaths: boolean`; `DEFAULT_PARAMS.overlay = 'paths'`.
- `KEY.overlay = 'overlay'`; serialize `off|paths|bench`.
- `parseParams` legacy shim: when `overlay` absent and `paths` present, `paths=true → 'paths'`, `paths=false → 'off'`; otherwise fallback default.
- `overlay` excluded from `engineParams` deps (display-only; existing no-recompute tests updated from `showPaths` to `overlay`).

## UI

- `ForecastChartCard`: the "Sample paths" toggle button becomes a 3-state segmented control — Off | Sample paths | Benchmark — styled like the Header's Real $ / Nominal $ segmented switch (`aria-pressed` on each segment). The legend chips row shows ONLY "90% of futures" and "Median" in every mode; the segmented control itself labels the current overlay (amended 2026-08-05: the per-mode benchmark/paths chips were removed).
- **Tooltip follows the overlay** (amended 2026-08-05): in `'paths'` mode the tooltip lists the P5–P95 bands (as before); in `'bench'` mode it shows the simulated **Median** plus the four benchmark values at the hovered age (`—` outside ages 22–80); in `'off'` mode it shows only the **Median**.
- Fan bands and median line always render; paths/benchmark are overlays.

## Chart

- `buildFanOption` takes `overlay` instead of `showPaths`; when `overlay === 'bench'`, adds four `line` series (thin, `silent: true`, per-series `tooltip: { show: false }`, `emphasis: { disabled: true }` — same treatment as sample paths):
  - U.S. top 10% — ink (`#0e0f13`), dashed
  - U.S. top 1% — ink, solid
  - China top 10% — accent (`#5a52e0`), dashed
  - China top 1% — accent, solid
- Series data aligned to the sim's ages via `benchmarkValueAt` per age.

## What does not change

Engine (`simulate`, `buildFlows`, `homeSchedule`), `summarize`, `useSimulation` result shape, notes table, ControlPanel, URL keys for all existing params, `formatMoney`.

## Testing

- `benchmark.ts`: parser handles quoted headers; values parse per column; CNY columns divide by 7.2; `benchmarkValueAt` returns nulls outside 22–80; ages 22..80 contiguous.
- `buildFanOption.test.ts`: bench series present only when `overlay === 'bench'`; absent in `'paths'`/`'off'`; existing sample-path tests updated to the overlay param.
- `url.test.ts`: overlay round-trip; legacy `paths=true/false` shim; lenient unknown values → fallback.
- `App.test.tsx`: segmented switch drives `overlay=bench` in the URL; bench chips render in bench mode.
- e2e: extend the smoke test — switch to Benchmark, assert `overlay=bench` in the URL and a benchmark chip visible.

## Out of scope (accepted simplifications)

- No live FX rates; 7.2 is a fixed documented constant.
- Benchmark values are not inflation-adjusted to the sim's vintage.
- One bundled benchmark file; no upload/import UI for user CSVs.
