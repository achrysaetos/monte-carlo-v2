# Benchmark Overlay Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a Benchmark overlay to the fan chart — a 3-state overlay switch (Off | Sample paths | Benchmark) that shows real-world net-worth-by-age benchmark lines from the bundled CSV instead of Monte Carlo sample paths.

**Architecture:** New pure `src/lib/benchmark.ts` parses the CSV (Vite `?raw` import, ~20-line quoted-field parser, CNY→USD at `FX_RATE = 7.2`) into typed series. `Params.showPaths: boolean` becomes `overlay: 'off' | 'paths' | 'bench'` (URL key `overlay`, legacy `paths=true|false` shim). `buildFanOption` renders benchmark lines when `overlay === 'bench'`; the chart header gets a segmented Off|Paths|Benchmark control and per-mode legend chips.

**Tech Stack:** TypeScript, React 19, Vite 6, Vitest, Playwright, ECharts.

## Global Constraints

- TDD: every task starts with a failing test, verified red, then minimal implementation, verified green.
- `FX_RATE = 7.2` (CNY per USD) — named constant in `benchmark.ts`; China columns divide by it.
- Overlay default: `DEFAULT_PARAMS.overlay = 'paths'` (preserves today's default view).
- Legacy URL shim: when `overlay` absent and `paths` present → `paths=true` → `'paths'`, `paths=false` → `'off'`; anything else → fallback. `overlay` present always wins.
- Benchmark values displayed as-is — no real/nominal inflation conversion.
- `overlay` is display-only — never added to `engineParams` (switching overlays must not re-run the simulation).
- Benchmark series styling: us10 ink dashed (width 1), us1 ink solid (width 1.5), cn10 accent dashed (width 1), cn1 accent solid (width 1.5). Colors: ink `#0e0f13`, accent `#5a52e0`.
- China legend chips carry `title="Converted from CNY at 7.2/USD"`.
- No new dependencies.

---

### Task 1: Benchmark data module

**Files:**
- Create: `src/lib/benchmark.ts`
- Test: `src/lib/benchmark.test.ts`

**Interfaces:**
- Consumes: `data/us_china_net_worth_by_age.csv` (already committed; header `Age,"U.S. top 10% (USD, 2022)","U.S. top 1% (USD, 2022)","China top 10% (CNY, 2018)","China top 1% (CNY, 2018)"`, ages 22–80, 59 data rows).
- Produces:
  - `export const FX_RATE = 7.2`
  - `export interface BenchmarkSeries { id: 'us10' | 'us1' | 'cn10' | 'cn1'; label: string; vintage: string; values: Map<number, number> }`
  - `export const BENCHMARK_AGES: number[]` (22..80)
  - `export const BENCHMARK_SERIES: BenchmarkSeries[]` (4 entries, column order: us10, us1, cn10, cn1)
  - `export function benchmarkValueAt(age: number): (number | null)[]` — per-series USD value, `null` for ages outside 22–80.

- [ ] **Step 1: Write the failing test**

Create `src/lib/benchmark.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { BENCHMARK_AGES, BENCHMARK_SERIES, benchmarkValueAt, FX_RATE } from './benchmark';

describe('benchmark data', () => {
  it('parses the bundled CSV into ages 22..80', () => {
    expect(BENCHMARK_AGES).toHaveLength(59);
    expect(BENCHMARK_AGES[0]).toBe(22);
    expect(BENCHMARK_AGES.at(-1)).toBe(80);
    for (let i = 1; i < BENCHMARK_AGES.length; i++) {
      expect(BENCHMARK_AGES[i]).toBe(BENCHMARK_AGES[i - 1] + 1);
    }
  });

  it('handles quoted header commas and keeps USD columns intact', () => {
    expect(BENCHMARK_SERIES.map((s) => s.label)).toEqual([
      'U.S. top 10%', 'U.S. top 1%', 'China top 10%', 'China top 1%',
    ]);
    expect(BENCHMARK_SERIES.map((s) => s.vintage)).toEqual(['2022', '2022', '2018', '2018']);
    expect(BENCHMARK_SERIES[0].values.get(22)).toBe(200_000);
    expect(BENCHMARK_SERIES[0].values.get(80)).toBe(2_680_000);
    expect(BENCHMARK_SERIES[1].values.get(50)).toBe(11_200_000);
  });

  it('converts CNY columns to USD at the fixed rate', () => {
    const cn10 = BENCHMARK_SERIES[2].values;
    expect(cn10.get(22)).toBeCloseTo(1_330_000 / FX_RATE, 4);
    expect(cn10.get(80)).toBeCloseTo(4_100_000 / FX_RATE, 4);
  });

  it('returns nulls outside the benchmark age range', () => {
    expect(benchmarkValueAt(21)).toEqual([null, null, null, null]);
    expect(benchmarkValueAt(81)).toEqual([null, null, null, null]);
    expect(benchmarkValueAt(50)).toEqual([
      2_040_000, 11_200_000, 1_850_000 / FX_RATE, 9_900_000 / FX_RATE,
    ]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/benchmark.test.ts`
Expected: FAIL — "Cannot find module './benchmark'".

- [ ] **Step 3: Write minimal implementation**

Create `src/lib/benchmark.ts`:

```ts
import raw from '../../data/us_china_net_worth_by_age.csv?raw';

export const FX_RATE = 7.2; // CNY per USD — fixed conversion rate

export interface BenchmarkSeries {
  id: 'us10' | 'us1' | 'cn10' | 'cn1';
  label: string;
  vintage: string;
  values: Map<number, number>; // age → USD (CNY columns already converted)
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const fields: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        fields.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
    fields.push(current);
    rows.push(fields);
  }
  return rows;
}

const rows = parseCsv(raw);

const SERIES_DEFS = [
  { id: 'us10', label: 'U.S. top 10%', vintage: '2022', col: 1, cny: false },
  { id: 'us1', label: 'U.S. top 1%', vintage: '2022', col: 2, cny: false },
  { id: 'cn10', label: 'China top 10%', vintage: '2018', col: 3, cny: true },
  { id: 'cn1', label: 'China top 1%', vintage: '2018', col: 4, cny: true },
] as const;

export const BENCHMARK_AGES: number[] = rows.slice(1).map((r) => Number(r[0]));

export const BENCHMARK_SERIES: BenchmarkSeries[] = SERIES_DEFS.map((def) => {
  const values = new Map<number, number>();
  for (const row of rows.slice(1)) {
    const age = Number(row[0]);
    const value = Number(row[def.col]);
    values.set(age, def.cny ? value / FX_RATE : value);
  }
  return { id: def.id, label: def.label, vintage: def.vintage, values };
});

export function benchmarkValueAt(age: number): (number | null)[] {
  return BENCHMARK_SERIES.map((s) => s.values.get(age) ?? null);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/benchmark.test.ts`
Expected: PASS (4 tests)

- [ ] **Step 5: Run the full suite to check for regressions**

Run: `npm test`
Expected: all pass.

- [ ] **Step 6: Commit**

```bash
git add src/lib/benchmark.ts src/lib/benchmark.test.ts
git commit -m "feat: parse net-worth benchmark CSV with fixed CNY-to-USD conversion"
```

---

### Task 2: Overlay state — replace `showPaths` with `overlay` end to end

**Files:**
- Modify: `src/lib/types.ts`
- Modify: `src/lib/url.ts`
- Modify: `src/lib/url.test.ts`
- Modify: `src/lib/buildFanOption.ts`
- Modify: `src/lib/buildFanOption.test.ts`
- Modify: `src/components/FanChart.tsx`
- Modify: `src/components/FanChart.test.tsx`
- Modify: `src/components/ForecastChartCard.tsx`
- Modify: `src/components/ForecastChartCard.test.tsx`
- Modify: `src/App.tsx`
- Modify: `src/hooks/useSimulation.test.ts`

**Interfaces:**
- Consumes: nothing new.
- Produces:
  - `export type Overlay = 'off' | 'paths' | 'bench'` in `types.ts`; `Params.overlay: Overlay` (replaces `showPaths: boolean`); `DEFAULT_PARAMS.overlay = 'paths'`.
  - `parseParams` accepts `overlay` (key `'overlay'`, values `off|paths|bench`) with the legacy `paths` shim.
  - `buildFanOption` takes `overlay: Overlay` instead of `showPaths` (sample-path series render only when `overlay === 'paths'` — identical behavior to today's default).
  - `ForecastChartCard` props: `overlay: Overlay; onOverlayChange: (overlay: Overlay) => void` (replaces `showPaths`/`onTogglePaths`), with a 3-state segmented control (Off | Sample paths | Benchmark) in the same spot as today's toggle button.
  - `FanChart` prop `overlay: Overlay` (replaces `showPaths`).

- [ ] **Step 1: Write the failing tests**

Update `src/lib/url.test.ts`:

Replace `showPaths: false` with `overlay: 'off'` in the "round-trips a custom params object" test; in "tolerates garbage and partial query strings" replace `expect(p.showPaths).toBe(true)` with `expect(p.overlay).toBe('paths')` (its URL contains `paths=maybe`, which falls back to the default `'paths'`); append:

```ts
describe('overlay codec', () => {
  it('round-trips overlay values', () => {
    for (const overlay of ['off', 'paths', 'bench'] as const) {
      const p: Params = { ...DEFAULT_PARAMS, overlay };
      expect(parseParams(serializeParams(p)).overlay).toBe(overlay);
    }
  });

  it('maps legacy paths params onto overlay', () => {
    expect(parseParams('?paths=true', DEFAULT_PARAMS).overlay).toBe('paths');
    expect(parseParams('?paths=false', DEFAULT_PARAMS).overlay).toBe('off');
    expect(parseParams('?paths=maybe', DEFAULT_PARAMS).overlay).toBe('paths');
  });

  it('prefers an explicit overlay over a legacy paths param', () => {
    expect(parseParams('?overlay=bench&paths=true', DEFAULT_PARAMS).overlay).toBe('bench');
  });

  it('defaults to paths when neither is present', () => {
    expect(parseParams('', DEFAULT_PARAMS).overlay).toBe('paths');
  });
});
```

Update `src/hooks/useSimulation.test.ts` "does not recompute on display-only changes": `rerender({ ...DEFAULT_PARAMS, display: 'nominal', showPaths: false })` → `rerender({ ...DEFAULT_PARAMS, display: 'nominal', overlay: 'off' })`.

Update `src/lib/buildFanOption.test.ts`: the `view` fixture's `showPaths: true` → `overlay: 'paths'`; the "drops sample path series when showPaths is false" test → `{ ...view, overlay: 'off' }`.

Update `src/components/FanChart.test.tsx`: `display="real" showPaths` → `display="real" overlay="paths"`.

Update `src/components/ForecastChartCard.test.tsx`: the two render calls change `showPaths`/`onTogglePaths` props to `overlay`/`onOverlayChange`; the heading test's `aria-pressed` assertion becomes:

```tsx
  it('renders the heading and legend', () => {
    render(<ForecastChartCard result={result} inflationFactors={[1, 1.02]} display="nominal" overlay="paths" onOverlayChange={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Net worth over time' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sample paths' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Off' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('emits overlay changes', () => {
    const onOverlayChange = vi.fn();
    render(<ForecastChartCard result={result} inflationFactors={[1, 1.02]} display="real" overlay="off" onOverlayChange={onOverlayChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Benchmark' }));
    expect(onOverlayChange).toHaveBeenCalledWith('bench');
  });
```

(Remove the old "toggles the sample path visibility" test.)

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/lib/url.test.ts src/hooks/useSimulation.test.ts src/lib/buildFanOption.test.ts src/components/FanChart.test.tsx src/components/ForecastChartCard.test.tsx`
Expected: FAIL — `showPaths` does not exist on `Params` / missing `overlay` prop errors.

- [ ] **Step 3: Write minimal implementation**

In `src/lib/types.ts`:

```ts
export type Overlay = 'off' | 'paths' | 'bench';
```

Replace `showPaths: boolean;` in `Params` with `overlay: Overlay;`; in `DEFAULT_PARAMS` replace `showPaths: true,` with `overlay: 'paths',`.

In `src/lib/url.ts`:

1. In `KEY`, replace `showPaths: 'paths',` with `overlay: 'overlay',`.
2. Replace the `pathsRaw`/`showPaths` block and the return entry:

```ts
  const overlayRaw = q.get(KEY.overlay);
  const pathsRaw = q.get('paths'); // legacy param
  const overlay: Overlay =
    overlayRaw === 'off' || overlayRaw === 'paths' || overlayRaw === 'bench'
      ? overlayRaw
      : pathsRaw === 'true'
        ? 'paths'
        : pathsRaw === 'false'
          ? 'off'
          : fallback.overlay;
```

(and in the returned object: `showPaths,` → `overlay,`). Import `type Overlay` from `./types`.

In `src/lib/buildFanOption.ts`:

1. `FanViewData`: `showPaths: boolean` → `overlay: Overlay` (import `type Overlay` from `./types`).
2. Replace the `sampleSeries` computation:

```ts
  const sampleSeries =
    overlay === 'paths'
      ? view.samplePaths.map((row, idx) => ({
          name: `path ${idx}`,
          type: 'line' as const,
          data: toUnit(row, view.inflationFactors, display),
          showSymbol: false,
          lineStyle: { color: ROSE, width: 1, opacity: 0.25 },
          silent: true,
          emphasis: { disabled: true },
          tooltip: { show: false },
        }))
      : [];
```

(and destructure `overlay` from `view` instead of `showPaths`; the series spread stays `...sampleSeries`.)

In `src/components/FanChart.tsx`: props `showPaths: boolean` → `overlay: Overlay` (import type); pass `overlay` into `buildFanOption`; `useMemo` deps `[result, inflationFactors, display, showPaths]` → `[result, inflationFactors, display, overlay]`.

In `src/components/ForecastChartCard.tsx`:

```tsx
import { cn } from '../lib/cn';
import type { Overlay, SimulationResult, Unit } from '../lib/types';

export interface ForecastChartCardProps {
  result: SimulationResult;
  inflationFactors: number[];
  display: Unit;
  overlay: Overlay;
  onOverlayChange: (overlay: Overlay) => void;
}

const OVERLAY_LABEL: Record<Overlay, string> = {
  off: 'Off',
  paths: 'Sample paths',
  bench: 'Benchmark',
};
```

In the component body, replace the "Sample paths" toggle button with the segmented control (same flex row as the legend chips):

```tsx
        <div className="flex gap-1 rounded-xl bg-page p-1 text-[12px] text-muted">
          {(['off', 'paths', 'bench'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onOverlayChange(mode)}
              aria-pressed={overlay === mode}
              className={cn(
                'rounded-lg px-2.5 py-1 font-medium transition-colors',
                overlay === mode ? 'bg-white text-accent shadow-sm' : 'hover:text-ink',
              )}
            >
              {OVERLAY_LABEL[mode]}
            </button>
          ))}
        </div>
```

And keep the passive "Sample paths" chip only in `'paths'` mode (a `span`, not a button):

```tsx
          {overlay === 'paths' && (
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-[2px] w-5 bg-path/60" />Sample paths
            </span>
          )}
```

In `src/App.tsx`: `<ForecastChartCard ... showPaths={params.showPaths} onTogglePaths={() => patch({ showPaths: !params.showPaths })} />` becomes:

```tsx
                  <ForecastChartCard
                    result={result}
                    inflationFactors={inflationFactors}
                    display={params.display}
                    overlay={params.overlay}
                    onOverlayChange={(overlay) => patch({ overlay })}
                  />
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/lib/url.test.ts src/hooks/useSimulation.test.ts src/lib/buildFanOption.test.ts src/components/FanChart.test.tsx src/components/ForecastChartCard.test.tsx src/App.test.tsx`
Expected: PASS

- [ ] **Step 5: Run the full suite and typecheck**

Run: `npm test && npm run typecheck`
Expected: all pass; `tsc --noEmit` clean (no remaining `showPaths` references anywhere — grep `showPaths` to confirm zero hits).

- [ ] **Step 6: Commit**

```bash
git add src/lib/types.ts src/lib/url.ts src/lib/url.test.ts src/lib/buildFanOption.ts src/lib/buildFanOption.test.ts src/components/FanChart.tsx src/components/FanChart.test.tsx src/components/ForecastChartCard.tsx src/components/ForecastChartCard.test.tsx src/App.tsx src/hooks/useSimulation.test.ts
git commit -m "feat: replace showPaths with a three-state overlay param"
```

---

### Task 3: Benchmark series in the chart and legend chips

**Files:**
- Modify: `src/lib/buildFanOption.ts`
- Modify: `src/lib/buildFanOption.test.ts`
- Modify: `src/components/ForecastChartCard.tsx`
- Modify: `src/components/ForecastChartCard.test.tsx`

**Interfaces:**
- Consumes: `BENCHMARK_SERIES`, `benchmarkValueAt` from `./benchmark` (Task 1); `overlay` from Task 2.
- Produces: `export const BENCHMARK_STYLE: Record<BenchmarkSeries['id'], { color: string; dashed: boolean }>` in `buildFanOption.ts` (used by both the series and the chips); bench series in `buildFanOption` when `overlay === 'bench'`; four benchmark legend chips in `ForecastChartCard` in bench mode (China chips with `title="Converted from CNY at 7.2/USD"`).

- [ ] **Step 1: Write the failing tests**

Append to `src/lib/buildFanOption.test.ts`:

```ts
import { BENCHMARK_STYLE } from './buildFanOption';

describe('buildFanOption benchmark overlay', () => {
  const benchView = { ...view, overlay: 'bench' as const };

  it('renders the four benchmark lines when overlay is bench', () => {
    const opt = buildFanOption(benchView) as unknown as { series: { name?: string; silent?: boolean }[] };
    const names = opt.series.map((s) => s.name);
    for (const label of ['U.S. top 10%', 'U.S. top 1%', 'China top 10%', 'China top 1%']) {
      expect(names).toContain(label);
    }
    const bench = opt.series.filter((s) => s.name === 'U.S. top 10%')[0];
    expect(bench?.silent).toBe(true);
  });

  it('drops benchmark lines unless overlay is bench', () => {
    for (const overlay of ['off', 'paths'] as const) {
      const opt = buildFanOption({ ...view, overlay }) as unknown as { series: { name?: string }[] };
      expect(opt.series.some((s) => s.name === 'U.S. top 10%')).toBe(false);
    }
  });

  it('shows null gaps outside the benchmark age range', () => {
    const opt = buildFanOption({
      ...view, overlay: 'bench',
      ages: [20, 21, 22, 80, 81],
    }) as unknown as { series: { name: string; data: (number | null)[] }[] };
    const us10 = opt.series.find((s) => s.name === 'U.S. top 10%')!;
    expect(us10.data).toEqual([null, null, 200_000, 2_680_000, null]);
  });

  it('defines a style per benchmark id', () => {
    expect(BENCHMARK_STYLE).toEqual({
      us10: { color: '#0e0f13', dashed: true },
      us1: { color: '#0e0f13', dashed: false },
      cn10: { color: '#5a52e0', dashed: true },
      cn1: { color: '#5a52e0', dashed: false },
    });
  });
});
```

Append to `src/components/ForecastChartCard.test.tsx`:

```tsx
  it('shows benchmark legend chips in bench mode', () => {
    render(<ForecastChartCard result={result} inflationFactors={[1, 1.02]} display="nominal" overlay="bench" onOverlayChange={() => {}} />);
    expect(screen.getByText('U.S. top 10% (2022)')).toBeInTheDocument();
    expect(screen.getByText('China top 1% (2018)')).toBeInTheDocument();
    expect(screen.getByTitle('Converted from CNY at 7.2/USD')).toBeInTheDocument();
    expect(screen.getAllByText('Sample paths')).toHaveLength(1); // segmented button only, no chip
  });

  it('shows the sample-path chip in paths mode and nothing extra in off mode', () => {
    const { rerender } = render(<ForecastChartCard result={result} inflationFactors={[1, 1.02]} display="nominal" overlay="paths" onOverlayChange={() => {}} />);
    expect(screen.getAllByText('Sample paths')).toHaveLength(2); // segmented button + chip
    expect(screen.queryByText('U.S. top 10% (2022)')).not.toBeInTheDocument();
    rerender(<ForecastChartCard result={result} inflationFactors={[1, 1.02]} display="nominal" overlay="off" onOverlayChange={() => {}} />);
    expect(screen.getAllByText('Sample paths')).toHaveLength(1); // segmented button only
    expect(screen.queryByText('U.S. top 10% (2022)')).not.toBeInTheDocument();
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/lib/buildFanOption.test.ts src/components/ForecastChartCard.test.tsx`
Expected: FAIL — no benchmark series / chips yet.

- [ ] **Step 3: Write minimal implementation**

In `src/lib/buildFanOption.ts`:

1. Import `BENCHMARK_SERIES`, `benchmarkValueAt`, type `BenchmarkSeries` from `./benchmark`:

```ts
import { BENCHMARK_SERIES, benchmarkValueAt, type BenchmarkSeries } from './benchmark';
```

2. Add after `BAND_OPACITY`:

```ts
export const BENCHMARK_STYLE: Record<BenchmarkSeries['id'], { color: string; dashed: boolean }> = {
  us10: { color: INK, dashed: true },
  us1: { color: INK, dashed: false },
  cn10: { color: ACCENT, dashed: true },
  cn1: { color: ACCENT, dashed: false },
};
```

3. Replace the `sampleSeries` computation with an overlay-based one:

```ts
  const sampleSeries =
    overlay === 'paths'
      ? view.samplePaths.map((row, idx) => ({
          name: `path ${idx}`,
          type: 'line' as const,
          data: toUnit(row, view.inflationFactors, display),
          showSymbol: false,
          lineStyle: { color: ROSE, width: 1, opacity: 0.25 },
          silent: true,
          emphasis: { disabled: true },
          tooltip: { show: false },
        }))
      : [];

  const benchmarkSeries =
    overlay === 'bench'
      ? BENCHMARK_SERIES.map((series, i) => {
          const style = BENCHMARK_STYLE[series.id];
          return {
            name: series.label,
            type: 'line' as const,
            data: ages.map((age) => benchmarkValueAt(age)[i]),
            showSymbol: false,
            lineStyle: {
              color: style.color,
              width: style.dashed ? 1 : 1.5,
              type: style.dashed ? 'dashed' : 'solid',
            },
            silent: true,
            emphasis: { disabled: true },
            tooltip: { show: false },
          };
        })
      : [];
```

4. In the `series` array, spread both:

```ts
    series: [
      ...sampleSeries,
      ...benchmarkSeries,
      {
```

In `src/components/ForecastChartCard.tsx`:

1. Import the styles and series:

```tsx
import { BENCHMARK_SERIES } from '../lib/benchmark';
import { BENCHMARK_STYLE } from '../lib/buildFanOption';
```

2. In the legend chips area, add the bench chips (next to the existing "90% of futures" and "Median" chips):

```tsx
          {overlay === 'bench' &&
            BENCHMARK_SERIES.map((series) => {
              const style = BENCHMARK_STYLE[series.id];
              return (
                <span
                  key={series.id}
                  className="flex items-center gap-1.5 text-[11.5px] text-muted"
                  title={series.id.startsWith('cn') ? 'Converted from CNY at 7.2/USD' : undefined}
                >
                  <span
                    className="inline-block h-[2px] w-5"
                    style={{
                      borderTop: `2px ${style.dashed ? 'dashed' : 'solid'} ${style.color}`,
                    }}
                  />
                  {series.label} ({series.vintage})
                </span>
              );
            })}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/lib/buildFanOption.test.ts src/components/ForecastChartCard.test.tsx`
Expected: PASS

- [ ] **Step 5: Run the full suite and typecheck**

Run: `npm test && npm run typecheck`
Expected: all pass; typecheck clean.

- [ ] **Step 6: Commit**

```bash
git add src/lib/buildFanOption.ts src/lib/buildFanOption.test.ts src/components/ForecastChartCard.tsx src/components/ForecastChartCard.test.tsx
git commit -m "feat: benchmark overlay lines and legend chips"
```

---

### Task 4: e2e coverage and final verification

**Files:**
- Modify: `e2e/app.spec.ts`

**Interfaces:**
- Consumes: the finished app.

- [ ] **Step 1: Write the failing test**

In `e2e/app.spec.ts`, in the first test after the Real $ assertion, insert:

```ts
  await page.getByRole('button', { name: 'Benchmark' }).click();
  await expect
    .poll(() => new URL(page.url()).searchParams.get('overlay'))
    .toBe('bench');
  await expect(page.getByText('U.S. top 10% (2022)')).toBeVisible();

  await page.getByRole('button', { name: 'Sample paths' }).click();
  await expect
    .poll(() => new URL(page.url()).searchParams.get('overlay'))
    .toBe('paths');
```

- [ ] **Step 2: Run e2e to verify it fails**

Run: `npx playwright test`
Expected: FAIL — no "Benchmark" button in the running app.

- [ ] **Step 3: Re-run e2e (the app already supports this from Tasks 1–3)**

Run: `npx playwright test`
Expected: PASS (3 tests)

- [ ] **Step 4: Full verification**

Run: `npm run typecheck && npm test && npx playwright test`
Expected: typecheck clean; all unit tests pass; 3 e2e tests pass.

- [ ] **Step 5: Commit**

```bash
git add e2e/app.spec.ts
git commit -m "test: cover the benchmark overlay switch in the e2e smoke test"
```

---

## Self-review notes

- **Spec coverage:** data module + parser + FX (T1), overlay param + legacy shim + plumbing (T2), bench series + chips (T3), e2e (T4). Display-only/no-recompute covered by the hook test update in T2. "Benchmark as-is (no inflation)" is a negative requirement — enforced by T3 not touching `toUnit` for bench series.
- **Type consistency:** `Overlay`, `overlay`, `benchmarkValueAt`, `BENCHMARK_STYLE`, `BENCHMARK_SERIES` — same names/signatures across tasks. `ForecastChartCard` props `{ overlay, onOverlayChange }` consistent in T2/T3.
- **No placeholders:** every step has complete code and exact commands.
