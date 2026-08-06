# Desktop Wealth Forecast UI Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Recompose the Wealth Forecast desktop UI to match the supplied premium three-column reference while preserving every existing simulation, control, URL, accessibility, and interaction behavior.

**Architecture:** Keep `App` as the single source of truth for `Params`, simulation state, URL synchronization, and callbacks. Add one display-only `AtAGlance` component and one display-only chart-card wrapper, then restyle the existing header, controls, summary, notes table, and ECharts option. The desktop shell changes are presentational; the existing mobile drawer and all native controls remain intact.

**Tech Stack:** React 19, TypeScript 5, Vite 6, Tailwind CSS 4, ECharts 6, Inter Variable, Vitest + Testing Library, Playwright.

## Global Constraints

- The redesign is visual-only: do not change `Params`, the simulation engine, percentile calculations, URL serialization, debounce behavior, scenario semantics, reset semantics, or chart data.
- Do not add persistence, navigation, backend calls, authentication, or new user workflows.
- Do not remove or rename existing control labels, roles, `aria-label` values, or test-facing interaction names.
- Do not change the default scenario or any displayed values produced by the current state.
- Keep native `<input type="range">`, `<input>`, `<select>`, and existing callbacks for all controls.
- Keep the existing mobile controls drawer and narrow-screen behavior intact; desktop is the target viewport for this pass.
- Use the existing Inter Variable font and compact money formatting with tabular numerals for numeric values.
- Use the approved visual tokens: page background `#f5f6fa`, surface `#ffffff`, ink `#141625`, secondary text `#697187`, hairline `#e7e9f0`, accent `#5a52e0`, accent soft `#efeeff`, and path `#e6467f`.
- Use no new npm dependencies.
- Run `npm test`, `npm run typecheck`, `npm run build`, and `npm run e2e` before claiming completion.

---

## File Map

- Create: `src/components/AtAGlance.tsx` — display-only right-column insights card.
- Create: `src/components/AtAGlance.test.tsx` — render and interaction-surface tests for the insights card.
- Create: `src/components/ForecastChartCard.tsx` — display-only chart title, legend, status, and explanatory footer around `FanChart`.
- Create: `src/components/ForecastChartCard.test.tsx` — chart-card heading, legend, pending status, and footer tests with `FanChart` mocked.
- Modify: `src/lib/notes.ts` — add the pure insight-copy helper while preserving `buildNarrative`.
- Modify: `src/lib/notes.test.ts` — test risk, outlook, and net-flow insight copy.
- Modify: `src/lib/format.ts` — export the existing run-out probability formatting so `SummaryCards` and `App` share one display rule.
- Modify: `src/lib/format.test.ts` — cover the shared run-out formatter.
- Modify: `src/components/Header.tsx` — restyle the header and add decorative inline logo markup without changing props or callbacks.
- Modify: `src/components/ControlPanel.tsx` — style section separators and card spacing without changing field rendering.
- Modify: `src/components/ScenarioPicker.tsx` — restyle the native scenario select.
- Modify: `src/components/ParamRow.tsx` — restyle labels, values, focus states, and native sliders.
- Modify: `src/components/SummaryCards.tsx` — wrap the existing stats in the premium summary card and use the shared formatter.
- Modify: `src/components/Notes.tsx` — make the projection table card-only in `App`, while keeping the existing optional narrative prop for component compatibility and the existing table accessible name.
- Modify: `src/components/FanChart.tsx` — tune the card-safe chart height and loading fallback only.
- Modify: `src/lib/buildFanOption.ts` — update chart-only colors, grid, axis, and label presentation without changing series, tooltip data, or conversions.
- Modify: `src/styles/globals.css` — add page/canvas/card tokens, range-thumb CSS, and global focus treatment.
- Modify: `src/App.tsx` — compose the desktop canvas, three-column grid, `AtAGlance`, `ForecastChartCard`, and projection table while preserving all state/callback code.
- Modify: `src/App.test.tsx` — assert the new desktop card headings while retaining existing behavior assertions.
- Modify: `e2e/app.spec.ts` — assert the desktop hierarchy and keep the existing interaction smoke coverage.

---

### Task 1: Add pure insight copy and the At-a-glance card

**Files:**
- Modify: `src/lib/notes.ts`
- Modify: `src/lib/notes.test.ts`
- Modify: `src/lib/format.ts`
- Modify: `src/lib/format.test.ts`
- Create: `src/components/AtAGlance.tsx`
- Create: `src/components/AtAGlance.test.tsx`

**Interfaces:**
- `formatRunOutProbability(probability: number): string` returns the current summary text rule: `'< 1%'` below 0.01, otherwise `Math.round(probability * 100) + '%'`.
- `InsightKind` is `'risk' | 'outlook' | 'flow'`.
- `Insight` is `{ kind: InsightKind; title: string; detail: string }`.
- `InsightInput` is `{ runOutText: string; medianText: string; endAge: number; annualSaving: number; annualSpending: number }`.
- `buildInsights(input: InsightInput): Insight[]` returns exactly three display-only insight rows in risk, outlook, flow order.
- `AtAGlanceProps` is `{ narrative: string; insights: Insight[] }`.
- `AtAGlance` renders an `h2` named `At a glance`, the narrative, and three non-interactive insight rows.

- [ ] **Step 1: Write failing formatter and helper tests**

Add the following cases to `src/lib/format.test.ts` and `src/lib/notes.test.ts`:

```ts
import { formatRunOutProbability } from './format';
import { buildInsights } from './notes';

it('formats the run-out probability using the summary rule', () => {
  expect(formatRunOutProbability(0)).toBe('< 1%');
  expect(formatRunOutProbability(0.0099)).toBe('< 1%');
  expect(formatRunOutProbability(0.056)).toBe('6%');
});

it('builds risk, outlook, and savings insight rows', () => {
  expect(
    buildInsights({
      runOutText: '< 1%',
      medianText: '$3.3M',
      endAge: 56,
      annualSaving: 51_000,
      annualSpending: 73_000,
    }),
  ).toEqual([
    { kind: 'risk', title: 'Very low risk of running out', detail: '< 1% chance of portfolio depletion' },
    { kind: 'outlook', title: 'Strong long-term outlook', detail: 'Median portfolio of $3.3M at age 56' },
    { kind: 'flow', title: 'Net cash flow', detail: 'You spend $22K more than you save each year' },
  ]);
});

it('covers saving-only and zero-net-flow copy', () => {
  expect(buildInsights({ runOutText: '5%', medianText: '$100K', endAge: 60, annualSaving: 40_000, annualSpending: 0 })[2]).toEqual({
    kind: 'flow',
    title: 'Net cash flow',
    detail: 'You save $40K more than you spend each year',
  });
  expect(buildInsights({ runOutText: '5%', medianText: '$0', endAge: 60, annualSaving: 10_000, annualSpending: 10_000 })[2]).toEqual({
    kind: 'flow',
    title: 'Net cash flow',
    detail: 'You save and spend the same amount each year',
  });
});
```

- [ ] **Step 2: Run the focused tests to verify they fail**

Run: `npx vitest run src/lib/format.test.ts src/lib/notes.test.ts`

Expected: FAIL because `formatRunOutProbability` and `buildInsights` are not exported yet.

- [ ] **Step 3: Implement the pure display helpers**

Add `formatRunOutProbability` to `src/lib/format.ts`:

```ts
export function formatRunOutProbability(probability: number): string {
  return probability < 0.01 ? '< 1%' : `${Math.round(probability * 100)}%`;
}
```

Add the following types and function to `src/lib/notes.ts` below `buildNarrative`:

```ts
export type InsightKind = 'risk' | 'outlook' | 'flow';

export interface Insight {
  kind: InsightKind;
  title: string;
  detail: string;
}

export interface InsightInput {
  runOutText: string;
  medianText: string;
  endAge: number;
  annualSaving: number;
  annualSpending: number;
}

export function buildInsights({
  runOutText,
  medianText,
  endAge,
  annualSaving,
  annualSpending,
}: InsightInput): Insight[] {
  const net = annualSaving - annualSpending;
  const flowDetail =
    net > 0
      ? `You save ${formatMoney(net)} more than you spend each year`
      : net < 0
        ? `You spend ${formatMoney(-net)} more than you save each year`
        : "You save and spend the same amount each year";
  return [
    {
      kind: 'risk',
      title: runOutText === '< 1%' ? 'Very low risk of running out' : 'Chance of running out',
      detail: `${runOutText} chance of portfolio depletion`,
    },
    {
      kind: 'outlook',
      title: medianText === '$0' ? 'Long-term outlook' : 'Strong long-term outlook',
      detail: `Median portfolio of ${medianText} at age ${endAge}`,
    },
    { kind: 'flow', title: 'Net cash flow', detail: flowDetail },
  ];
}
```

- [ ] **Step 4: Run the focused tests to verify they pass**

Run: `npx vitest run src/lib/format.test.ts src/lib/notes.test.ts`

Expected: PASS with the existing tests plus the new formatter and insight cases.

- [ ] **Step 5: Write the failing AtAGlance component test**

Create `src/components/AtAGlance.test.tsx`:

```tsx
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import AtAGlance from './AtAGlance';

const insights = [
  { kind: 'risk' as const, title: 'Very low risk of running out', detail: '< 1% chance of portfolio depletion' },
  { kind: 'outlook' as const, title: 'Strong long-term outlook', detail: 'Median portfolio of $3.3M at age 56' },
  { kind: 'flow' as const, title: 'Net cash flow', detail: 'You spend $22K more than you save each year' },
];

describe('AtAGlance', () => {
  it('renders the narrative and all insight rows', () => {
    render(<AtAGlance narrative="You are 27 years old. You have $1M." insights={insights} />);
    expect(screen.getByRole('heading', { name: 'At a glance' })).toBeInTheDocument();
    expect(screen.getByText(/You are 27 years old/)).toBeInTheDocument();
    expect(screen.getByText('Very low risk of running out')).toBeInTheDocument();
    expect(screen.getByText('Median portfolio of $3.3M at age 56')).toBeInTheDocument();
    expect(screen.getByText('You spend $22K more than you save each year')).toBeInTheDocument();
  });

  it('does not add an interactive control', () => {
    render(<AtAGlance narrative="Narrative" insights={insights} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 6: Run the component test to verify it fails**

Run: `npx vitest run src/components/AtAGlance.test.tsx`

Expected: FAIL because `src/components/AtAGlance.tsx` does not exist.

- [ ] **Step 7: Implement `AtAGlance` with decorative inline SVG icons**

Create `src/components/AtAGlance.tsx` with this public shape and rendering contract:

```tsx
import type { Insight, InsightKind } from '../lib/notes';

export interface AtAGlanceProps {
  narrative: string;
  insights: Insight[];
}

function InsightIcon({ kind }: { kind: InsightKind }) {
  const common = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true } as const;
  if (kind === 'risk') {
    return <svg {...common}><path d="M12 3 4.5 6v5.5c0 4.6 3.1 7.7 7.5 9.5 4.4-1.8 7.5-4.9 7.5-9.5V6L12 3Z" stroke="currentColor" strokeWidth="1.8" /><path d="m8.8 12 2.1 2.1 4.4-4.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
  }
  if (kind === 'outlook') {
    return <svg {...common}><path d="M4 17 9 12l3 3 7-8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /><path d="M15 7h4v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
  }
  return <svg {...common}><path d="M12 4v16M4 12h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.8" /></svg>;
}

export default function AtAGlance({ narrative, insights }: AtAGlanceProps) {
  return (
    <section aria-labelledby="at-a-glance-heading" className="rounded-[18px] border border-hairline bg-card p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <h2 id="at-a-glance-heading" className="text-[16px] font-semibold tracking-[-0.02em] text-ink">At a glance</h2>
        <span aria-hidden="true" className="text-[24px] leading-none text-accent">✦</span>
      </div>
      <p className="mt-4 text-[12.5px] leading-[1.65] text-muted">{narrative}</p>
      <div className="mt-5 space-y-4">
        {insights.map((insight) => (
          <div key={insight.kind} className="flex gap-3">
            <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
              <InsightIcon kind={insight.kind} />
            </span>
            <div className="min-w-0">
              <p className="text-[12.5px] font-semibold text-ink">{insight.title}</p>
              <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">{insight.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
```

- [ ] **Step 8: Run the component and type tests**

Run: `npx vitest run src/components/AtAGlance.test.tsx src/lib/notes.test.ts src/lib/format.test.ts && npm run typecheck`

Expected: all focused tests pass and TypeScript reports no errors.

- [ ] **Step 9: Commit the display-only insights**

```bash
git add src/components/AtAGlance.tsx src/components/AtAGlance.test.tsx src/lib/notes.ts src/lib/notes.test.ts src/lib/format.ts src/lib/format.test.ts
git commit -m "feat: add display-only forecast insights"
```

---

### Task 2: Establish the premium canvas, header, and controls styling

**Files:**
- Modify: `src/styles/globals.css`
- Modify: `src/components/Header.tsx`
- Modify: `src/components/ControlPanel.tsx`
- Modify: `src/components/ScenarioPicker.tsx`
- Modify: `src/components/ParamRow.tsx`
- Test: `src/components/ControlPanel.test.tsx`
- Test: `src/components/ScenarioPicker.test.tsx`

**Interfaces:**
- Keep `HeaderProps`, `ControlPanelProps`, `ScenarioPickerProps`, and `ParamRowProps` exactly unchanged.
- Keep all existing labels, `aria-label` values, native element types, callback signatures, and edit/commit behavior exactly unchanged.
- Produce reusable Tailwind theme classes `bg-page`, `bg-card`, `border-hairline`, `text-ink`, `text-muted`, `text-faint`, `bg-accent-soft`, and `shadow-card` for later shell/card tasks.

- [ ] **Step 1: Add the visual token and slider CSS**

Update `src/styles/globals.css` so `@theme` contains these tokens in addition to the existing font and chart colors:

```css
--color-page: #f5f6fa;
--color-surface: #ffffff;
--color-ink: #141625;
--color-muted: #697187;
--color-faint: #9aa2b4;
--color-hairline: #e7e9f0;
--color-track: #e5e7ef;
--color-accent-soft: #efeeff;
--shadow-card: 0 10px 30px rgba(37, 39, 76, 0.055), 0 2px 8px rgba(37, 39, 76, 0.025);
```

Set `body` to `background-color: var(--color-page)` and add keyboard-visible focus styling plus custom native range thumbs:

```css
:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

input[type='range'] {
  accent-color: var(--color-accent);
}

input[type='range']::-webkit-slider-thumb {
  width: 17px;
  height: 17px;
  margin-top: -6px;
  border: 3px solid #fff;
  border-radius: 999px;
  background: var(--color-accent);
  box-shadow: 0 1px 5px rgba(90, 82, 224, 0.32);
  appearance: none;
}

input[type='range']::-moz-range-thumb {
  width: 11px;
  height: 11px;
  border: 3px solid #fff;
  border-radius: 999px;
  background: var(--color-accent);
  box-shadow: 0 1px 5px rgba(90, 82, 224, 0.32);
}
```

- [ ] **Step 2: Run the existing control tests before component edits**

Run: `npx vitest run src/components/ControlPanel.test.tsx src/components/ScenarioPicker.test.tsx`

Expected: PASS, establishing the behavior baseline for the styling-only edits.

- [ ] **Step 3: Restyle `Header` without changing its accessible contract**

Keep the current `h1` text exactly `Wealth forecast`, retain the existing mobile Controls button, unit buttons, `aria-pressed`, titles, and `onRerun` callback. Add a local decorative `LogoMark` SVG and a subtitle span with the exact text `Monte Carlo Portfolio Simulation`. The header root should use a flexible two-line brand lockup and compact action group:

```tsx
<header className="flex items-center gap-3 border-b border-hairline/80 px-5 py-4 lg:px-7">
  <div className="flex min-w-0 items-center gap-3">
    <LogoMark />
    <div className="min-w-0">
      <h1 className="text-[17px] font-semibold tracking-[-0.03em] text-ink">Wealth forecast</h1>
      <p className="text-[11.5px] text-muted">Monte Carlo Portfolio Simulation</p>
    </div>
    <span className="hidden text-[12px] text-muted xl:inline">age {currentAge} → {endAge}</span>
  </div>
  <div className="ml-auto flex items-center gap-2">
    <div className="flex gap-1 rounded-xl bg-page p-1 text-[12px] text-muted">
      {(['nominal', 'real'] as const).map((unit) => (
        <button
          key={unit}
          type="button"
          onClick={() => onDisplayChange(unit)}
          aria-pressed={display === unit}
          aria-label={UNIT_LABEL[unit]}
          title={UNIT_LABEL[unit]}
          className={cn(
            'rounded-lg px-3 py-1.5 font-medium transition-colors',
            display === unit ? 'bg-white text-accent shadow-sm' : 'hover:text-ink',
          )}
        >
          {unit === 'real' ? 'Real $' : 'Nominal $'}
        </button>
      ))}
    </div>
    <button
      type="button"
      onClick={onRerun}
      className="rounded-xl bg-accent px-4 py-2 text-[12px] font-semibold text-white shadow-[0_5px_14px_rgba(90,82,224,0.24)] transition-colors hover:bg-accent-strong"
    >
      ↻ Re-run
    </button>
  </div>
</header>
```

The `LogoMark` is `aria-hidden`, uses the accent gradient, and has no click handler.

- [ ] **Step 4: Restyle the controls components**

Keep each component's JSX semantics and callbacks. Apply these presentation rules:

- `ScenarioPicker`: label remains `Scenario`; the select stays native, full width, rounded 12px, 42px tall, and uses a subtle chevron-friendly padding treatment.
- `ControlPanel`: section headings remain `Plan`, `Market`, and `Simulation`; use `space-y-4`, `border-t` separators between groups, and `pb-1`/`pt-4` spacing instead of changing the field list.
- `ParamRow`: keep click-to-edit values and slider labels; make labels 12px medium, values 12px semibold, slider rows 6px tall, and use the custom range thumb from `globals.css`.
- Preserve the seed microcopy and Reset button location; style Reset as a full-width outlined button with the same accessible name `Reset`.

- [ ] **Step 5: Run the control tests after the styling edits**

Run: `npx vitest run src/components/ControlPanel.test.tsx src/components/ScenarioPicker.test.tsx src/App.test.tsx && npm run typecheck`

Expected: all existing control, mobile-toggle, URL, scenario, reset, rerun, and summary tests pass with no type errors.

- [ ] **Step 6: Commit the theme and control presentation**

```bash
git add src/styles/globals.css src/components/Header.tsx src/components/ControlPanel.tsx src/components/ScenarioPicker.tsx src/components/ParamRow.tsx
git commit -m "style: refine desktop header and controls"
```

---

### Task 3: Build the summary, chart, and projection card surfaces

**Files:**
- Create: `src/components/ForecastChartCard.tsx`
- Create: `src/components/ForecastChartCard.test.tsx`
- Modify: `src/components/SummaryCards.tsx`
- Modify: `src/components/Notes.tsx`
- Modify: `src/components/FanChart.tsx`
- Modify: `src/lib/buildFanOption.ts`
- Modify: `src/components/Notes.test.tsx`

**Interfaces:**
- `ForecastChartCardProps` is `{ result: SimulationResult; inflationFactors: number[]; display: Unit; showPaths: boolean; simCount: number; pending: boolean; onTogglePaths: () => void }`.
- `ForecastChartCard` renders the existing `FanChart`, preserves `Sample paths` as a button with `aria-pressed`, preserves the `Updating…` status text, and adds no new state.
- `NotesProps` becomes `{ rows: NotesRow[]; narrative?: string }`; an optional narrative continues to render for direct component compatibility, while `App` will pass the narrative to `AtAGlance` and render `Notes` as a table-only card.
- `Notes` keeps `aria-label="Expected balance by age"` on the table and keeps the scrollable body.
- `buildFanOption` keeps the same `FanViewData`, series count/order, `showPaths` conditional, tooltip formatter, and unit conversion.

- [ ] **Step 1: Write the failing chart-card test**

Create `src/components/ForecastChartCard.test.tsx` with a mocked chart:

```tsx
import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ForecastChartCard from './ForecastChartCard';

vi.mock('./FanChart', () => ({
  default: () => <div role="img" aria-label="Net worth fan chart" />,
}));

const result = {
  ages: [30, 31],
  bands: [
    { age: 30, p5: 100, p10: 120, p25: 150, p50: 200, p75: 250, p90: 280, p95: 300 },
    { age: 31, p5: 110, p10: 130, p25: 160, p50: 220, p75: 270, p90: 300, p95: 330 },
  ],
  summary: { medianAtEnd: 220, p5AtEnd: 110, runOutProbability: 0 },
  samplePaths: [[100, 200]],
};

describe('ForecastChartCard', () => {
  it('renders context, legend, status, and explanatory footer', () => {
    render(<ForecastChartCard result={result} inflationFactors={[1, 1.02]} display="nominal" showPaths onTogglePaths={() => {}} simCount={10_000} pending={false} />);
    expect(screen.getByRole('heading', { name: 'Portfolio value over time' })).toBeInTheDocument();
    expect(screen.getByText('10,000 Monte Carlo simulations')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sample paths/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/This chart shows simulated portfolio outcomes/)).toBeInTheDocument();
  });

  it('preserves the path toggle and pending status', () => {
    const onTogglePaths = vi.fn();
    render(<ForecastChartCard result={result} inflationFactors={[1, 1.02]} display="real" showPaths={false} onTogglePaths={onTogglePaths} simCount={500} pending />);
    fireEvent.click(screen.getByRole('button', { name: /Sample paths/ }));
    expect(onTogglePaths).toHaveBeenCalledOnce();
    expect(screen.getByRole('status')).toHaveTextContent('Updating…');
  });
});
```

- [ ] **Step 2: Run the chart-card test to verify it fails**

Run: `npx vitest run src/components/ForecastChartCard.test.tsx`

Expected: FAIL because `ForecastChartCard.tsx` does not exist.

- [ ] **Step 3: Implement `ForecastChartCard`**

Create the wrapper using the exact public props above. Its structure is:

```tsx
<section aria-labelledby="portfolio-value-heading" className="rounded-[18px] border border-hairline bg-card p-4 shadow-card sm:p-5">
  <div className="flex flex-wrap items-start justify-between gap-3">
    <div>
      <h2 id="portfolio-value-heading" className="text-[16px] font-semibold tracking-[-0.02em] text-ink">Portfolio value over time</h2>
      <p className="mt-0.5 text-[11.5px] text-muted">{simCount.toLocaleString()} Monte Carlo simulations</p>
    </div>
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11.5px] text-muted">
      <span className="flex items-center gap-1.5"><span className="inline-block h-2 w-5 rounded-full bg-accent/25" />90% of futures</span>
      <span className="flex items-center gap-1.5"><span className="inline-block h-[2px] w-5 bg-ink" />Median</span>
      <button type="button" aria-pressed={showPaths} onClick={onTogglePaths} className="flex items-center gap-1.5 text-muted hover:text-ink">
        <span className="inline-block h-[2px] w-5 bg-path/60" />Sample paths
      </button>
    </div>
  </div>
  <div className="mt-3">
    <FanChart result={result} inflationFactors={inflationFactors} display={display} showPaths={showPaths} />
  </div>
  <div className="mt-1 flex items-center justify-end gap-3 px-1 text-[11.5px] text-muted">
    <span role="status">{pending ? 'Updating…' : ''}</span>
  </div>
  <p className="mt-4 rounded-xl border border-hairline/80 bg-page/60 px-3.5 py-2.5 text-[11.5px] text-muted">This chart shows simulated portfolio outcomes ({display === 'nominal' ? 'nominal' : 'real'} dollars) based on your inputs.</p>
</section>
```

Keep the existing legend's `90% of futures`, `Median`, and `Sample paths` text. The `Sample paths` item remains the existing button, with `onTogglePaths` and `aria-pressed={showPaths}`.

- [ ] **Step 4: Run the chart-card test to verify it passes**

Run: `npx vitest run src/components/ForecastChartCard.test.tsx`

Expected: PASS with both chart-card tests.

- [ ] **Step 5: Restyle `SummaryCards` as a single metric card**

Keep `SummaryCardsProps`, `toUnit`, `formatMoney`, and the three stat labels unchanged. Move the existing `aria-live="polite" aria-atomic="true"` attributes onto the card root and render three `Stat` children in a `grid-cols-3` desktop layout. Use 30–34px semibold tabular values, 10px uppercase labels, and `border-l` separators on the second and third stats at `lg` widths; stack them below `lg`.

Replace the private run-out formatting expression with `formatRunOutProbability(summary.runOutProbability)` imported from `src/lib/format.ts`. The output must remain exactly `< 1%` or rounded percentage text.

- [ ] **Step 6: Restyle `Notes` as a projection table card**

Update `NotesProps` so `narrative` is optional. Render the heading `Projected portfolio at age…` above the current table. Render the optional narrative only when passed, so the existing direct `Notes` test remains valid while `App` can use the component as a table-only card. Keep the table's accessible name `Expected balance by age`, sticky header, row keys, numeric alignment, and `max-h`/`overflow-y-auto` behavior.

- [ ] **Step 7: Tune `FanChart` height and `buildFanOption` visuals without changing data**

Keep `FanChartProps`, lazy loading, `role="img"`, and `aria-label="Net worth fan chart"`. Set the regular chart height to 390px inside the card and the fallback to the same height. In `buildFanOption.ts`, change only visual options:

```ts
grid: { left: 54, right: 18, top: 28, bottom: 42 },
axisLabel: { color: '#697187', fontFamily: 'Inter Variable', fontSize: 11 },
axisLine: { lineStyle: { color: '#e7e9f0' } },
splitLine: { lineStyle: { color: '#e7e9f0', type: 'dashed' } },
```

Keep `seriesData`, band opacity values, sample path series, median series, tooltip formatter, and display conversion identical. Only update their color references to the approved tokens if necessary.

- [ ] **Step 8: Update projection component tests and run focused verification**

Keep existing `Notes.test.tsx` assertions for narrative, table name, rows, and empty body. Add an assertion for the `Projected portfolio at age…` heading. Run:

```bash
npx vitest run src/components/ForecastChartCard.test.tsx src/components/Notes.test.tsx src/components/FanChart.test.tsx src/lib/buildFanOption.test.ts
npm run typecheck
```

Expected: all focused tests pass and typecheck is clean. Do not create a redundant summary-only test file solely for this styling change; `App.test.tsx` covers the summary card through the composed shell.

- [ ] **Step 9: Commit the card surfaces**

```bash
git add src/components/ForecastChartCard.tsx src/components/ForecastChartCard.test.tsx src/components/SummaryCards.tsx src/components/Notes.tsx src/components/Notes.test.tsx src/components/FanChart.tsx src/lib/buildFanOption.ts
git commit -m "style: add premium summary chart and projection cards"
```

---

### Task 4: Compose the desktop shell and wire display-only insights

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/App.test.tsx`

**Interfaces:**
- Consume `AtAGlance`, `ForecastChartCard`, `buildInsights`, `formatRunOutProbability`, existing `Notes`, existing `SummaryCards`, and all current state/callback values.
- Keep `patch`, `applyScenario`, `rerun`, `resetPlan`, `sidebarOpen`, `invalid`, `error`, `pending`, URL sync, and `useSimulation` logic unchanged.
- Produce a desktop canvas with a left controls card, flexible center summary/chart column, and right `AtAGlance`/projection column at `xl` widths.

- [ ] **Step 1: Write failing App assertions for the new desktop composition**

Add these assertions to the existing `renders the shell and headline summary` test after the current summary assertions:

```tsx
expect(screen.getByRole('heading', { name: 'Portfolio value over time' })).toBeInTheDocument();
expect(screen.getByRole('heading', { name: 'At a glance' })).toBeInTheDocument();
expect(screen.getByRole('heading', { name: 'Projected portfolio at age…' })).toBeInTheDocument();
expect(screen.getByText('Monte Carlo Portfolio Simulation')).toBeInTheDocument();
```

Add a display-only insight assertion:

```tsx
expect(screen.getByText(/Net cash flow/)).toBeInTheDocument();
expect(screen.queryByRole('button', { name: /Net cash flow/ })).not.toBeInTheDocument();
```

- [ ] **Step 2: Run the App tests to verify the new assertions fail**

Run: `npx vitest run src/App.test.tsx`

Expected: FAIL because the new headings and insight card are not wired into `App` yet.

- [ ] **Step 3: Add App-level display-only derivations**

Import:

```tsx
import AtAGlance from './components/AtAGlance';
import ForecastChartCard from './components/ForecastChartCard';
import { buildInsights } from './lib/notes';
import { formatRunOutProbability } from './lib/format';
```

After `noteRows` is computed, add:

```tsx
  const insights = result
    ? buildInsights({
        runOutText: formatRunOutProbability(result.summary.runOutProbability),
        medianText: formatMoney(
          toUnit([result.summary.medianAtEnd], [lastFactor], params.display)[0],
        ),
        endAge: params.endAge,
        annualSaving: params.annualSaving,
        annualSpending: params.annualSpending,
      })
    : [];
```

Do not add any new state. `narrative`, `noteRows`, and `insights` remain derived from the current `params`/`result` values.

- [ ] **Step 4: Replace only the presentational shell markup**

Keep the existing header props, mobile overlay, `aside` accessible name, controls, and invalid/error branch. Wrap the current app in an inset desktop canvas:

```tsx
<div className="min-h-screen bg-page px-3 py-3 sm:px-4 sm:py-4">
  <div className="mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-[1680px] flex-col overflow-hidden rounded-[20px] border border-hairline/80 bg-card shadow-[0_18px_60px_rgba(37,39,76,0.08)] sm:min-h-[calc(100vh-2rem)]">
    <Header
      display={params.display}
      currentAge={params.currentAge}
      endAge={params.endAge}
      sidebarOpen={sidebarOpen}
      onDisplayChange={(display) => patch({ display })}
      onRerun={rerun}
      onToggleSidebar={() => setSidebarOpen((open) => !open)}
    />
    <div className="flex min-h-0 flex-1 flex-col gap-4 p-3 sm:p-4 xl:grid xl:grid-cols-[288px_minmax(0,1fr)_304px] xl:items-start xl:gap-4">
      {sidebarOpen && (
        <button type="button" aria-label="Close controls" onClick={() => setSidebarOpen(false)} className="fixed inset-0 z-20 bg-ink/20 md:hidden" />
      )}
      <aside
        id="forecast-controls"
        aria-label="Forecast controls"
        className={cn(
          'fixed inset-y-0 left-0 z-30 w-[292px] overflow-y-auto bg-card p-4 shadow-xl md:static md:z-auto md:block md:h-auto md:w-auto md:shrink-0 md:overflow-visible md:shadow-none xl:col-start-1 xl:row-start-1',
          sidebarOpen ? 'block' : 'hidden md:block',
        )}
      >
        <div className="rounded-[18px] border border-hairline bg-card p-4 shadow-card">
          <div className="mb-4 flex items-center justify-between md:hidden">
            <span className="text-[12px] font-semibold text-ink">Forecast controls</span>
            <button type="button" aria-label="Close controls" onClick={() => setSidebarOpen(false)} className="rounded-md px-2 py-1 text-muted hover:text-ink">×</button>
          </div>
          <ScenarioPicker value={scenarioId} onSelect={applyScenario} />
          <ControlPanel params={params} onChange={patch} />
          <p className="mt-5 text-[11px] text-faint">{params.simCount.toLocaleString()} simulated futures · seed {params.seed}</p>
          <button type="button" onClick={resetPlan} className="mt-3 w-full rounded-xl border border-hairline px-3 py-2 text-[12px] font-medium text-muted hover:border-ink/20 hover:text-ink">Reset</button>
        </div>
      </aside>
      <main className="min-w-0 overflow-y-auto xl:col-start-2 xl:row-start-1">
        {invalid || error || !result ? (
          <div role={invalid || error ? 'alert' : 'status'} className="flex min-h-[420px] items-center justify-center rounded-[18px] border border-hairline bg-card p-6 text-muted shadow-card">
            {invalid ? 'Set your forecast horizon' : error ?? 'Calculating forecast…'}
          </div>
        ) : (
          <>
            <SummaryCards summary={result.summary} lastFactor={lastFactor} endAge={params.endAge} display={params.display} />
            <div className="mt-4">
              <ForecastChartCard
                result={result}
                inflationFactors={inflationFactors}
                display={params.display}
                showPaths={params.showPaths}
                simCount={params.simCount}
                pending={pending}
                onTogglePaths={() => patch({ showPaths: !params.showPaths })}
              />
            </div>
          </>
        )}
      </main>
      {result && (
        <div className="flex min-w-0 flex-col gap-4 xl:col-start-3 xl:row-start-1">
          <AtAGlance narrative={narrative} insights={insights} />
          <Notes rows={noteRows} />
        </div>
      )}
    </div>
  </div>
</div>
```

In the result-ready center branch, render:

```tsx
<SummaryCards ... />
<div className="mt-4">
  <ForecastChartCard
    result={result}
    inflationFactors={inflationFactors}
    display={params.display}
    showPaths={params.showPaths}
    simCount={params.simCount}
    pending={pending}
    onTogglePaths={() => patch({ showPaths: !params.showPaths })}
  />
</div>
```

Remove the old inline chart legend and old notes column from `App`; those responsibilities now belong to `ForecastChartCard` and the right column. Keep the same `showPaths` callback and pending status text.

- [ ] **Step 5: Run the App tests to verify they pass**

Run: `npx vitest run src/App.test.tsx`

Expected: existing summary, loading, mobile drawer, URL, rerun, reset, invalid horizon, scenario, pending, narrative, table, and new desktop-card assertions all pass.

- [ ] **Step 6: Run the full unit/type suite**

Run: `npm test && npm run typecheck`

Expected: Vitest exits 0 with zero failed tests; TypeScript exits 0 with no diagnostics.

- [ ] **Step 7: Commit the desktop composition**

```bash
git add src/App.tsx src/App.test.tsx
git commit -m "style: compose premium desktop forecast layout"
```

---

### Task 5: Regression coverage, build verification, and desktop visual QA

**Files:**
- Modify: `e2e/app.spec.ts`
- No new production files.

**Interfaces:**
- Consume the existing accessible headings, buttons, sliders, scenario select, chart role, and URL behavior from the completed desktop shell.
- Produce a verified implementation with no changes to simulation behavior and no untracked production artifacts.

- [ ] **Step 1: Extend the desktop Playwright smoke test**

In the existing desktop smoke test, after the header and summary assertions, add:

```ts
await expect(page.getByRole('heading', { name: 'Portfolio value over time' })).toBeVisible();
await expect(page.getByRole('heading', { name: 'At a glance' })).toBeVisible();
await expect(page.getByRole('heading', { name: 'Projected portfolio at age…' })).toBeVisible();
await expect(page.getByText('Monte Carlo Portfolio Simulation')).toBeVisible();
```

Keep the existing slider, unit toggle, scenario select, rerun, narrow viewport, and malformed URL assertions unchanged.

- [ ] **Step 2: Run the production build**

Run: `npm run build`

Expected: `tsc --noEmit` and `vite build` both exit 0; no unused import or JSX/type errors.

- [ ] **Step 3: Run the full Playwright suite**

Run: `npm run e2e`

Expected: all desktop, narrow viewport, and URL normalization tests pass.

- [ ] **Step 4: Capture a desktop screenshot for visual QA**

Start the dev server with `npm run dev -- --port 4173 --strictPort`, then use Playwright against `http://localhost:4173/` at a 1440×900 viewport to save a temporary screenshot at `/private/tmp/wealth-forecast-desktop.png`. Inspect it with the image viewer.

Expected visual checklist:

- page background frames a rounded white canvas with no horizontal overflow;
- header brand, subtitle, unit toggle, and Re-run button align on one row;
- controls, center summary/chart, and right insights/projection cards form three clear desktop columns;
- chart is readable, not clipped, and retains indigo fan/ink median/rose path colors;
- table body scrolls inside its card and does not push the canvas wider;
- values and labels remain legible with consistent spacing;
- no control is visually hidden or replaced by a non-native interaction.

- [ ] **Step 5: Run final repository checks**

Run:

```bash
git diff --check
git status --short
npm test
npm run typecheck
npm run build
npm run e2e
```

Expected: diff check is clean, only intended source/test/docs changes are present, and all four verification commands exit 0.

- [ ] **Step 6: Commit the regression coverage**

```bash
git add e2e/app.spec.ts
git commit -m "test: verify premium desktop forecast layout"
```

---

## Plan Self-Review

- **Spec coverage:** Tasks 1–2 cover the approved display tokens, premium header, controls card, and display-only insight copy; Task 3 covers summary, chart, tooltip-preserving ECharts styling, and projection table; Task 4 covers the inset canvas, three-column desktop shell, preserved mobile drawer, and unchanged state/callback data flow; Task 5 covers the approved test/build/e2e/screenshot acceptance checks.
- **Behavior preservation:** `Params`, `useSimulation`, URL sync, scenario selection, reset, rerun, display unit changes, sample-path toggle, native controls, invalid-horizon branch, and existing accessible names are explicitly left in place.
- **Type consistency:** `Insight`, `InsightInput`, `buildInsights`, `AtAGlanceProps`, and `ForecastChartCardProps` are defined before their consumers. `NotesProps.narrative` becomes optional, so existing direct tests remain valid while `App` moves the visible narrative to `AtAGlance`.
- **Placeholder scan:** no `TBD`, `TODO`, “implement later”, or unspecified implementation step is present.
- **Dependency check:** no new package is required; all icons are inline SVG and all layout styling uses the existing Tailwind setup.
- **Verification check:** the plan includes focused red/green tests, full Vitest, typecheck, build, Playwright, screenshot inspection, diff check, and repository status review.
