# Scenarios Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a "Scenario" dropdown to the sidebar that applies named parameter presets (Leave it alone / Early retire / Big saver) through the existing `patch` + URL machinery.

**Architecture:** New data module `src/lib/scenarios.ts` holds an array of presets constrained to the five plan keys; a small `ScenarioPicker` `<select>` renders from that array in the sidebar; `App` tracks a UI-local `scenarioId` (never serialized to URL) and applies the preset by merging into `params`. No engine, codec, or `useSimulation` changes.

**Tech Stack:** Vite · React 19 · TypeScript · Vitest + Testing Library · Tailwind v4 · Playwright.

## Global Constraints

- Do not modify the `Params` type — the scenario is **not** a param and is **not** serialized in the URL codec.
- Scenario presets set only the five plan keys: `currentAge`, `endAge`, `initialBalance`, `annualSaving`, `annualSpending`. Market defaults come from `DEFAULT_PARAMS`.
- Scenario values must stay within their `FieldDef` bounds in `src/lib/fields.ts`.
- Selecting a scenario behaves exactly like filling the fields by hand (debounced simulation + URL sync via `replaceState`).
- Match existing styles: labels `text-[9.5px] font-semibold uppercase tracking-[0.14em] text-faint`; inputs `rounded-md border border-hairline bg-white px-3 py-1.5 text-[12.5px] font-medium text-ink focus:outline-none focus:ring-1 focus:ring-accent`.
- Test commands: `npm test` (vitest), `npm run typecheck` (`tsc --noEmit`), `npm run e2e` (Playwright).

---

### Task 1: Scenarios data module

**Files:**
- Create: `src/lib/scenarios.ts`
- Test: `src/lib/scenarios.test.ts`

**Interfaces:**
- Produces (consumed by Task 2 and Task 3):
  - `export type PlanValues = Pick<Params, 'currentAge' | 'endAge' | 'initialBalance' | 'annualSaving' | 'annualSpending'>`
  - `export interface Scenario { id: string; name: string; values: PlanValues }`
  - `export const SCENARIOS: Scenario[]` — ids exactly `'leave-it'`, `'early-retire'`, `'big-saver'`
  - `export function matchScenario(params: Params): Scenario`

- [ ] **Step 1: Write the failing test**

Create `src/lib/scenarios.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { DEFAULT_PARAMS, type Params } from './types';
import { matchScenario, SCENARIOS } from './scenarios';
import { PLAN_FIELDS, type FieldDef } from './fields';

const bounds = Object.fromEntries(
  PLAN_FIELDS.map((f: FieldDef) => [f.key, f]),
) as Record<'currentAge' | 'endAge' | 'initialBalance' | 'annualSaving' | 'annualSpending', FieldDef>;

describe('SCENARIOS', () => {
  it('has unique ids and non-empty names', () => {
    const ids = SCENARIOS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of SCENARIOS) expect(s.name.length).toBeGreaterThan(0);
  });

  it('keeps every value within its field bounds and gives a valid horizon', () => {
    for (const s of SCENARIOS) {
      for (const key of Object.keys(bounds) as (keyof typeof bounds)[]) {
        expect(s.values[key]).toBeGreaterThanOrEqual(bounds[key].min);
        expect(s.values[key]).toBeLessThanOrEqual(bounds[key].max);
      }
      expect(s.values.endAge).toBeGreaterThan(s.values.currentAge);
    }
  });
});

describe('matchScenario', () => {
  it('matches a params object to the scenario with identical plan values', () => {
    const params: Params = { ...DEFAULT_PARAMS, ...SCENARIOS[1].values };
    expect(matchScenario(params).id).toBe('early-retire');
  });

  it('falls back to the first scenario when nothing matches', () => {
    const params: Params = { ...DEFAULT_PARAMS, currentAge: 42 };
    expect(matchScenario(params).id).toBe(SCENARIOS[0].id);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/scenarios.test.ts`
Expected: FAIL — cannot find module `./scenarios`.

- [ ] **Step 3: Implement `src/lib/scenarios.ts`**

```ts
import { PLAN_FIELDS } from './fields';
import type { Params } from './types';

export type PlanValues = Pick<
  Params,
  'currentAge' | 'endAge' | 'initialBalance' | 'annualSaving' | 'annualSpending'
>;

export interface Scenario {
  id: string;
  name: string;
  values: PlanValues;
}

export const SCENARIOS: Scenario[] = [
  { id: 'leave-it', name: 'Leave it alone', values: { currentAge: 25, endAge: 60, initialBalance: 200_000, annualSaving: 0, annualSpending: 0 } },
  { id: 'early-retire', name: 'Early retire', values: { currentAge: 30, endAge: 60, initialBalance: 1_000_000, annualSaving: 0, annualSpending: 40_000 } },
  { id: 'big-saver', name: 'Big saver', values: { currentAge: 22, endAge: 60, initialBalance: 0, annualSaving: 100_000, annualSpending: 0 } },
];

const PLAN_KEYS = PLAN_FIELDS.map((f) => f.key) as (keyof PlanValues)[];

export function matchScenario(plan: Params): Scenario {
  const matched = SCENARIOS.find((s) => PLAN_KEYS.every((k) => s.values[k] === plan[k]));
  return matched ?? SCENARIOS[0];
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/lib/scenarios.test.ts`
Expected: PASS — 4 tests.

- [ ] **Step 5: Run the full suite**

Run: `npm run typecheck` and `npm test`
Expected: both clean.

- [ ] **Step 6: Commit**

```bash
git add src/lib/scenarios.ts src/lib/scenarios.test.ts
git commit -m "feat: add scenario preset data module"
```

---

### Task 2: ScenarioPicker component

**Files:**
- Create: `src/components/ScenarioPicker.tsx`
- Test: `src/components/ScenarioPicker.test.tsx`

**Interfaces:**
- Consumes: `SCENARIOS` from `src/lib/scenarios`.
- Produces (consumed by Task 3): `export interface ScenarioPickerProps { value: string; onSelect: (id: string) => void }` and `export default function ScenarioPicker({ value, onSelect }: ScenarioPickerProps)` — a `<select id="forecast-scenario">` with visible label "Scenario".

- [ ] **Step 1: Write the failing component test**

Create `src/components/ScenarioPicker.test.tsx`:

```tsx
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import ScenarioPicker from './ScenarioPicker';
import { SCENARIOS } from '../lib/scenarios';

describe('ScenarioPicker', () => {
  it('renders a select with every scenario option', () => {
    render(<ScenarioPicker value="leave-it" onSelect={() => {}} />);
    expect(screen.getByLabelText('Scenario')).toBeInTheDocument();
    for (const s of SCENARIOS) {
      expect(screen.getByRole('option', { name: s.name })).toBeInTheDocument();
    }
  });

  it('emits the selected id', () => {
    const onSelect = vi.fn();
    render(<ScenarioPicker value="leave-it" onSelect={onSelect} />);
    fireEvent.change(screen.getByLabelText('Scenario'), { target: { value: 'big-saver' } });
    expect(onSelect).toHaveBeenCalledWith('big-saver');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/ScenarioPicker.test.tsx`
Expected: FAIL — cannot find module `./ScenarioPicker`.

- [ ] **Step 3: Implement the component**

Create `src/components/ScenarioPicker.tsx`:

```tsx
import { SCENARIOS } from '../lib/scenarios';

export interface ScenarioPickerProps {
  value: string;
  onSelect: (id: string) => void;
}

export default function ScenarioPicker({ value, onSelect }: ScenarioPickerProps) {
  return (
    <div className="mb-5">
      <label
        htmlFor="forecast-scenario"
        className="mb-2 block text-[9.5px] font-semibold uppercase tracking-[0.14em] text-faint"
      >
        Scenario
      </label>
      <select
        id="forecast-scenario"
        value={value}
        onChange={(e) => onSelect(e.target.value)}
        className="w-full rounded-md border border-hairline bg-white px-3 py-1.5 text-[12.5px] font-medium text-ink focus:outline-none focus:ring-1 focus:ring-accent"
      >
        {SCENARIOS.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
    </div>
  );
}
```

- [ ] **Step 4: Run the component test**

Run: `npx vitest run src/components/ScenarioPicker.test.tsx`
Expected: PASS — 2 tests.

- [ ] **Step 5: Run the full suite**

Run: `npm run typecheck` and `npm test`
Expected: both clean.

- [ ] **Step 6: Commit**

```bash
git add src/components/ScenarioPicker.tsx src/components/ScenarioPicker.test.tsx
git commit -m "feat: add scenario picker select"
```

---

### Task 3: Wire the picker into App

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/App.test.tsx`

**Interfaces:**
- Consumes: `ScenarioPicker` from Task 2; `matchScenario`, `SCENARIOS` from `src/lib/scenarios`; existing `useSimulation`, `PLAN_FIELDS`, `MARKET_FIELDS`, `parseParams`, `DEFAULT_PARAMS`, `Params`.
- Produces: `App` gains UI-local `scenarioId` state; `applyScenario(id)` handler; Reset also resets `scenarioId` to `SCENARIOS[0].id`.

- [ ] **Step 1: Write the failing App tests**

Append these three `it` blocks inside the existing `describe('App', ...)` in `src/App.test.tsx`:

```tsx
  it('applies a scenario to the plan fields', async () => {
    render(<App />);
    fireEvent.change(await screen.findByLabelText('Scenario'), { target: { value: 'early-retire' } });
    await waitFor(() => {
      const q = new URLSearchParams(window.location.search);
      expect(q.get('age')).toBe('30');
      expect(q.get('horizon')).toBe('60');
      expect(q.get('bal')).toBe('1000000');
      expect(q.get('spend')).toBe('40000');
    });
  });

  it('highlights the matching scenario on load from a URL', () => {
    window.history.replaceState(null, '', '/?age=30&horizon=60&bal=1000000&spend=40000');
    render(<App />);
    expect(screen.getByLabelText('Scenario')).toHaveValue('early-retire');
  });

  it('Reset returns the scenario picker to the default scenario', async () => {
    render(<App />);
    fireEvent.change(await screen.findByLabelText('Scenario'), { target: { value: 'early-retire' } });
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    await waitFor(() => expect(screen.getByLabelText('Scenario')).toHaveValue('leave-it'));
  });
```

- [ ] **Step 2: Run the App tests to verify they fail**

Run: `npx vitest run src/App.test.tsx`
Expected: FAIL — `getByLabelText('Scenario')` not found (picker not rendered yet).

- [ ] **Step 3: Implement the wiring in `src/App.tsx`**

Add to the imports:

```tsx
import ScenarioPicker from './components/ScenarioPicker';
import { matchScenario, SCENARIOS } from './lib/scenarios';
```

Replace the first lines of the `App` component (the existing `params` initializer):

```tsx
  const [initialParams] = useState(() => parseParams(window.location.search));
  const [params, setParams] = useState<Params>(initialParams);
  const [scenarioId, setScenarioId] = useState(() => matchScenario(initialParams).id);
```

Add an `applyScenario` callback after `patch`:

```tsx
  const applyScenario = useCallback(
    (id: string) => {
      const scenario = SCENARIOS.find((s) => s.id === id);
      if (!scenario) return;
      setScenarioId(id);
      patch(scenario.values);
    },
    [patch],
  );
```

Update `resetPlan` to also reset the picker:

```tsx
  const resetPlan = useCallback(() => {
    const defaults = Object.fromEntries(
      [...PLAN_FIELDS, ...MARKET_FIELDS].map((f) => [f.key, DEFAULT_PARAMS[f.key]]),
    ) as Partial<Params>;
    patch(defaults);
    setScenarioId(SCENARIOS[0].id);
  }, [patch]);
```

Add the picker to the sidebar, directly above `<ControlPanel ...>`:

```tsx
          <ScenarioPicker value={scenarioId} onSelect={applyScenario} />
          <ControlPanel params={params} onChange={patch} />
```

- [ ] **Step 4: Run the App tests to verify they pass**

Run: `npx vitest run src/App.test.tsx`
Expected: PASS — 10 tests (7 existing + 3 new).

- [ ] **Step 5: Run the full suite**

Run: `npm run typecheck` and `npm test`
Expected: both clean; 61 tests pass total.

- [ ] **Step 6: Commit**

```bash
git add src/App.tsx src/App.test.tsx
git commit -m "feat: wire scenario picker into the app"
```

---

### Task 4: e2e coverage

**Files:**
- Modify: `e2e/app.spec.ts`

**Interfaces:**
- Consumes: the scenario `<select>` rendered by `ScenarioPicker` (accessible name "Scenario", options keyed by scenario id).

- [ ] **Step 1: Extend the smoke test**

In `e2e/app.spec.ts`, inside the first test `'loads, adjusts a slider, toggles units, and re-runs'`, after the unit-toggle assertion and before the re-run step, add:

```ts
  await page.getByLabel('Scenario').selectOption('early-retire');
  await expect
    .poll(() => new URL(page.url()).searchParams.get('bal'))
    .toBe('1000000');
```

- [ ] **Step 2: Run e2e**

Run: `npm run e2e`
Expected: PASS — 3 tests.

- [ ] **Step 3: Commit**

```bash
git add e2e/app.spec.ts
git commit -m "test: cover scenario picker in e2e smoke test"
```

---

## Self-Review

- **Spec coverage:** data module (Task 1), picker (Task 2), wiring, matched-on-load highlight, and Reset sync (Task 3), e2e (Task 4) — every spec section maps to a task.
- **Placeholder scan:** no TBD/TODO/elliptical steps; all code blocks complete.
- **Type consistency:** `Scenario { id, name, values }`, `SCENARIOS[0].id` fallback, `matchScenario(params): Scenario`, `ScenarioPicker { value: string; onSelect: (id: string) => void }` — identical names/signatures across all tasks.