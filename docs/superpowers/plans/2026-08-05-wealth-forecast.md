# Wealth Forecast Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a personal, client-side Monte Carlo retirement simulator ("Wealth forecast") — adjustable parameters in an Ivory-styled sidebar, a percentile fan chart of net worth at every age, headline summary numbers, real/nominal toggle, seeded reproducibility, and URL-encoded state.

**Architecture:** Pure TypeScript simulation core (`rng` → `simulate` → `percentiles`) producing nominal balance paths; a display layer (`convert`, `format`) transforms to real dollars without re-simulating; a small React shell (`App` + `useSimulation` hook) owns one `Params` object synced to the URL, feeding `ControlPanel`, `SummaryCards`, and an ECharts `FanChart`.

**Tech Stack:** Vite 6, React 19, TypeScript 5 (strict), Tailwind CSS v4 (CSS-first via `@tailwindcss/vite`), ECharts 5 (raw, no wrapper lib), Vitest 3 + Testing Library (jsdom), Playwright (e2e smoke), `@fontsource-variable/inter`.

## Global Constraints

- App title/copy (verbatim): header `Wealth forecast`; header subtitle `age {currentAge} → {endAge}`; sidebar section titles `Plan`, `Market`, `Simulation`; field labels `Your age`, `Forecast to`, `Start with`, `Save each year`, `Spend each year`, `Expected return`, `Volatility`, `Inflation`, `Simulations`; sidebar footer `{simCount} simulated futures · seed {seed}` (plain integer for simCount, e.g. `10,000 simulated futures · seed 42`); empty/horizon error message exactly `Set your forecast horizon`; chart legend `90% of futures`, `Median`, `Sample paths`, `Hover any age`; header buttons `Real $`, `Nominal $`, `↻ Re-run`.
- Default params (verbatim): currentAge 30, endAge 95, initialBalance 250000, annualSaving 48000, annualSpending 36000, expectedReturn 7, volatility 15, inflation 3, simCount 10000, seed 42, display `'real'`, showPaths `true`.
- Field bounds: currentAge 1–120 step 1; endAge 2–120 step 1; initialBalance 0–10_000_000 step 1000; annualSaving 0–1_000_000 step 1000; annualSpending 0–1_000_000 step 1000; expectedReturn −10–20 step 0.5; volatility 0–50 step 0.5; inflation 0–15 step 0.5; simCount 500–50_000 step 500.
- Ivory palette (verbatim hexes): ink `#0e0f13`, muted `#9a9fa7`, faint `#b9bdc4`, paper `#f5f5f4`, card `#ffffff`, hairline `#f0efee`, track `#eeedee`, accent `#5a52e0`, accent-strong `#4a43c9`, save `#188a52`, path `#e6467f`. Chart accents: INK `#0e0f13`, ACCENT `#5a52e0`, ROSE `#e6467f`.
- Engine semantics: `data[t]` = balance at age `currentAge + t`; `data[0] = initialBalance` (no flow/growth in the first slot); for `t ≥ 1`: `balance = max(0, balance + annualSaving − annualSpending)` then `balance = max(0, balance × exp(μ + σ·z))` with `μ = ln(1 + expectedReturn/100) − (volatility/100)²/2`, `σ = volatility/100`, `z ~ N(0,1)` from the seeded PRNG. Engine is nominal-only; real conversion is display-only.
- Seeded determinism: identical `(params, seed)` ⇒ identical `Float64Array` data and identical percentile output. Default seed 42. `SAMPLE_PATHS = 40` faint overlay paths; sample stride `max(1, floor(simCount/40))`.
- Real conversion: real value at index `i` = nominal / `inflationFactors[i]`, where `inflationFactors[0] = 1` and `inflationFactors[t] = (1 + inflation/100)^t`.
- Percentiles: nearest-rank per age column, p = [0.05, 0.25, 0.5, 0.75, 0.95], index `max(0, ceil(p·n) − 1)`.
- Run-out definition: a path "ran out" if any `data[t] === 0` for `t ≥ 1`. `runOutProbability = ranOut / simCount`. Summary: `medianAtEnd` = p50 of last age, `p5AtEnd` = p5 of last age. Run-out text: `< 1%` when `runOutProbability < 0.01`, else `Math.round(p * 100)%`.
- URL keys (verbatim): `age`, `horizon`, `bal`, `save`, `spend`, `ret`, `vol`, `cpi`, `sims`, `seed`, `unit` (`real`|`nominal`), `paths` (`true`|`false`). Unknown/missing/invalid values fall back to defaults — never throw.
- Re-roll: `seed = Math.floor(Math.random() * 2**31)`.
- Debounce: 150 ms for simulation recompute; URL sync via `history.replaceState` immediately on every params change.
- Font: `@fontsource-variable/inter`, `--font-sans: 'Inter Variable', ui-sans-serif, system-ui, sans-serif`; tabular numerals on all numeric values (`.tnum`).
- Scripts (verbatim): `dev` = `vite`, `build` = `tsc --noEmit && vite build`, `preview` = `vite preview`, `typecheck` = `tsc --noEmit`, `test` = `vitest run`, `test:watch` = `vitest`, `e2e` = `playwright test`.
- No backend, no accounts, no web worker, no router, no state library. Single `Params` object is the source of truth.

---

### Task 1: Project scaffold + Ivory theme

**Files:**
- Create: `package.json`, `index.html`, `tsconfig.json`, `vite.config.ts`, `src/vite-env.d.ts`, `src/styles/globals.css`, `src/main.tsx`, `src/lib/cn.ts`, `src/test/setup.ts`, `src/App.tsx`, `src/App.test.tsx`

**Interfaces:**
- Produces: `src/lib/cn.ts` exports `cn(...inputs: ClassValue[]): string`. Everything else in this task is scaffolding for later tasks.

- [ ] **Step 1: Write `package.json`**

```json
{
  "name": "monte-carlo-v2",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "e2e": "playwright test"
  },
  "dependencies": {
    "@fontsource-variable/inter": "^5.1.0",
    "class-variance-authority": "^0.7.1",
    "clsx": "^2.1.1",
    "echarts": "^5.6.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "tailwind-merge": "^2.6.0"
  },
  "devDependencies": {
    "@playwright/test": "^1.49.0",
    "@tailwindcss/vite": "^4.0.0",
    "@testing-library/jest-dom": "^6.6.0",
    "@testing-library/react": "^16.1.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@vitejs/plugin-react": "^4.3.0",
    "jsdom": "^25.0.0",
    "tailwindcss": "^4.0.0",
    "typescript": "^5.6.0",
    "vite": "^6.0.0",
    "vitest": "^3.0.0"
  }
}
```

- [ ] **Step 2: Write `index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Wealth forecast</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 3: Write `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src", "vite.config.ts"]
}
```

- [ ] **Step 4: Write `vite.config.ts`**

```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
});
```

- [ ] **Step 5: Write `src/vite-env.d.ts`**

```ts
/// <reference types="vite/client" />
```

- [ ] **Step 6: Write `src/styles/globals.css`**

```css
@import 'tailwindcss';

@theme {
  --font-sans: 'Inter Variable', ui-sans-serif, system-ui, sans-serif;
  --color-ink: #0e0f13;
  --color-muted: #9a9fa7;
  --color-faint: #b9bdc4;
  --color-paper: #f5f5f4;
  --color-card: #ffffff;
  --color-hairline: #f0efee;
  --color-track: #eeedee;
  --color-accent: #5a52e0;
  --color-accent-strong: #4a43c9;
  --color-save: #188a52;
  --color-path: #e6467f;
}

html,
body,
#root {
  height: 100%;
}

body {
  background-color: var(--color-paper);
  color: var(--color-ink);
  font-family: var(--font-sans);
  -webkit-font-smoothing: antialiased;
}

.tnum {
  font-variant-numeric: tabular-nums;
}
```

- [ ] **Step 7: Write `src/main.tsx`**

```tsx
import '@fontsource-variable/inter';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/globals.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

- [ ] **Step 8: Write `src/lib/cn.ts`**

```ts
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
```

- [ ] **Step 9: Write `src/test/setup.ts`**

```ts
import '@testing-library/jest-dom/vitest';
```

- [ ] **Step 10: Write `src/App.tsx` (shell only for now)**

```tsx
export default function App() {
  return (
    <div className="flex h-screen flex-col items-center justify-center text-muted">
      <h1 className="text-[13.5px] font-semibold text-ink">Wealth forecast</h1>
    </div>
  );
}
```

- [ ] **Step 11: Write the failing test `src/App.test.tsx`**

```tsx
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from '../App';

describe('App', () => {
  it('renders the app title', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Wealth forecast' })).toBeInTheDocument();
  });
});
```

- [ ] **Step 12: Install dependencies**

Run: `npm install`
Expected: clean install, `npm ls` exits 0.

- [ ] **Step 13: Run tests + typecheck**

Run: `npm run typecheck && npm test`
Expected: typecheck passes with no errors; `App.test.tsx` passes (1 test).

- [ ] **Step 14: Verify dev server boots**

Run: `npm run dev` (background), then `curl -s http://localhost:5173 | head -20`
Expected: HTML with `Wealth forecast` title served. Stop the dev server.

- [ ] **Step 15: Commit**

```bash
git add package.json package-lock.json index.html tsconfig.json vite.config.ts src .gitignore
git commit -m "chore: scaffold vite+react+tailwind app with ivory theme"
```

---

### Task 2: Seeded PRNG — `rng.ts`

**Files:**
- Create: `src/lib/rng.ts`
- Test: `src/lib/rng.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `mulberry32(seed: number): () => number` — deterministic uniform PRNG returning values in `[0, 1)`.
  - `createGaussian(seed: number): () => number` — deterministic standard normal draws (`N(0,1)`), Box–Muller.

- [ ] **Step 1: Write the failing test `src/lib/rng.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { createGaussian, mulberry32 } from './rng';

describe('mulberry32', () => {
  it('is deterministic for the same seed', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const seqA = Array.from({ length: 10 }, () => a());
    const seqB = Array.from({ length: 10 }, () => b());
    expect(seqA).toEqual(seqB);
  });

  it('produces values in [0, 1)', () => {
    const r = mulberry32(1);
    for (let i = 0; i < 1000; i++) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('differs for different seeds', () => {
    const a = mulberry32(42);
    const b = mulberry32(43);
    expect(a()).not.toBe(b());
  });
});

describe('createGaussian', () => {
  it('is deterministic', () => {
    const g1 = createGaussian(7);
    const g2 = createGaussian(7);
    expect(Array.from({ length: 50 }, () => g1())).toEqual(
      Array.from({ length: 50 }, () => g2()),
    );
  });

  it('draws values with mean ~0 and stddev ~1', () => {
    const g = createGaussian(1234);
    const n = 50_000;
    const draws = Array.from({ length: n }, () => g());
    const mean = draws.reduce((a, b) => a + b, 0) / n;
    const variance = draws.reduce((a, b) => a + (b - mean) ** 2, 0) / n;
    expect(Math.abs(mean)).toBeLessThan(0.02);
    expect(Math.abs(Math.sqrt(variance) - 1)).toBeLessThan(0.05);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/rng.test.ts`
Expected: FAIL — `Cannot find module './rng'`.

- [ ] **Step 3: Write `src/lib/rng.ts`**

```ts
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createGaussian(seed: number): () => number {
  const u = mulberry32(seed);
  let spare: number | null = null;
  return function next() {
    if (spare !== null) {
      const out = spare;
      spare = null;
      return out;
    }
    let a: number;
    let b: number;
    let r2: number;
    do {
      a = u();
      b = u();
      r2 = a * a + b * b;
    } while (r2 >= 1 || r2 === 0);
    const f = Math.sqrt((-2 * Math.log(r2)) / r2);
    spare = a * f;
    return b * f;
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/rng.test.ts`
Expected: PASS (6 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/rng.ts src/lib/rng.test.ts
git commit -m "feat: add seeded mulberry32 and gaussian prng"
```

---

### Task 3: Simulation engine — `simulate.ts`

**Files:**
- Create: `src/lib/simulate.ts`
- Test: `src/lib/simulate.test.ts`

**Interfaces:**
- Consumes: `createGaussian(seed: number): () => number` from `src/lib/rng.ts`.
- Produces:
  - `EngineParams` — `{ currentAge, endAge, initialBalance, annualSaving, annualSpending, expectedReturn, volatility, simCount, seed }` where `expectedReturn`/`volatility` are percentages (7 means 7%).
  - `EngineResult` — `{ data: Float64Array, simCount: number, steps: number, sampleStride: number }`; `data[s * steps + t]` = nominal balance of path `s` at age `currentAge + t`.
  - `simulate(p: EngineParams): EngineResult` — throws `Error('endAge must be > currentAge')` if `steps < 2`.
  - `buildInflationFactors(steps: number, annualInflation: number): number[]` — `[1, (1+inf/100), (1+inf/100)², …]`.
  - `extractSamplePaths(result: EngineResult): number[][]` — rows at stride `sampleStride`, up to `SAMPLE_PATHS` rows.
  - `SAMPLE_PATHS = 40`.

- [ ] **Step 1: Write the failing test `src/lib/simulate.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { buildInflationFactors, extractSamplePaths, simulate } from './simulate';

const base = {
  currentAge: 30,
  endAge: 40,
  initialBalance: 1000,
  annualSaving: 500,
  annualSpending: 300,
  expectedReturn: 0,
  volatility: 0,
  simCount: 5,
  seed: 42,
};

describe('simulate', () => {
  it('is deterministic for identical params', () => {
    const a = simulate({ ...base, expectedReturn: 7, volatility: 15 });
    const b = simulate({ ...base, expectedReturn: 7, volatility: 15 });
    expect(a.data).toEqual(b.data);
  });

  it('grows by exactly net flow when return and volatility are 0', () => {
    const res = simulate(base);
    expect(res.steps).toBe(11);
    expect(Array.from(res.data)).toEqual(
      Array.from({ length: res.steps }, (_, i) => 1000 + 200 * i),
    );
  });

  it('keeps initial balance at the first age slot', () => {
    const res = simulate(base);
    for (let s = 0; s < res.simCount; s++) {
      expect(res.data[s * res.steps]).toBe(1000);
    }
  });

  it('floors at zero and stays there', () => {
    const res = simulate({
      ...base,
      initialBalance: 0,
      annualSaving: 100,
      annualSpending: 300,
    });
    expect(Array.from(res.data)).toEqual(Array.from({ length: res.steps }, () => 0));
  });

  it('throws when the horizon is invalid', () => {
    expect(() => simulate({ ...base, endAge: 30 })).toThrow('endAge must be > currentAge');
  });
});

describe('buildInflationFactors', () => {
  it('starts at 1 and compounds annually', () => {
    const f = buildInflationFactors(3, 10);
    expect(f[0]).toBe(1);
    expect(f[1]).toBeCloseTo(1.1, 10);
    expect(f[2]).toBeCloseTo(1.21, 10);
  });

  it('is all ones for 0% inflation', () => {
    expect(buildInflationFactors(4, 0)).toEqual([1, 1, 1, 1]);
  });
});

describe('extractSamplePaths', () => {
  it('returns up to SAMPLE_PATHS rows of length steps', () => {
    const res = simulate({ ...base, simCount: 10_000, expectedReturn: 7, volatility: 15 });
    const paths = extractSamplePaths(res);
    expect(paths.length).toBeLessThanOrEqual(40);
    expect(paths.length).toBeGreaterThan(0);
    expect(paths[0]).toHaveLength(res.steps);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/simulate.test.ts`
Expected: FAIL — `Cannot find module './simulate'`.

- [ ] **Step 3: Write `src/lib/simulate.ts`**

```ts
import { createGaussian } from './rng';

export interface EngineParams {
  currentAge: number;
  endAge: number;
  initialBalance: number;
  annualSaving: number;
  annualSpending: number;
  expectedReturn: number; // percent, e.g. 7
  volatility: number; // percent, e.g. 15
  simCount: number;
  seed: number;
}

export interface EngineResult {
  data: Float64Array;
  simCount: number;
  steps: number;
  sampleStride: number;
}

export const SAMPLE_PATHS = 40;

export function simulate(p: EngineParams): EngineResult {
  const steps = p.endAge - p.currentAge + 1;
  if (steps < 2) throw new Error('endAge must be > currentAge');
  const random = createGaussian(p.seed);
  const mu = Math.log(1 + p.expectedReturn / 100) - (p.volatility / 100) ** 2 / 2;
  const sigma = p.volatility / 100;
  const netFlow = p.annualSaving - p.annualSpending;
  const data = new Float64Array(p.simCount * steps);
  for (let s = 0; s < p.simCount; s++) {
    let balance = p.initialBalance;
    data[s * steps] = balance;
    for (let t = 1; t < steps; t++) {
      balance = Math.max(0, balance + netFlow);
      balance = Math.max(0, balance * Math.exp(mu + sigma * random()));
      data[s * steps + t] = balance;
    }
  }
  const sampleStride = Math.max(1, Math.floor(p.simCount / SAMPLE_PATHS));
  return { data, simCount: p.simCount, steps, sampleStride };
}

export function buildInflationFactors(steps: number, annualInflation: number): number[] {
  const factors: number[] = new Array(steps);
  let f = 1;
  for (let t = 0; t < steps; t++) {
    factors[t] = f;
    f *= 1 + annualInflation / 100;
  }
  return factors;
}

export function extractSamplePaths(result: EngineResult): number[][] {
  const { data, simCount, steps, sampleStride } = result;
  const paths: number[][] = [];
  for (let s = 0; s < simCount && paths.length < SAMPLE_PATHS; s += sampleStride) {
    const row = new Array<number>(steps);
    for (let t = 0; t < steps; t++) row[t] = data[s * steps + t];
    paths.push(row);
  }
  return paths;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/simulate.test.ts`
Expected: PASS (8 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/simulate.ts src/lib/simulate.test.ts
git commit -m "feat: add monte carlo engine with inflation factors"
```

---

### Task 4: Percentiles + summary — `percentiles.ts`

**Files:**
- Create: `src/lib/percentiles.ts`
- Test: `src/lib/percentiles.test.ts`

**Interfaces:**
- Consumes: `EngineResult` shape from `src/lib/simulate.ts` (only `data`, `simCount`, `steps` used).
- Produces:
  - `PCTS = [0.05, 0.25, 0.5, 0.75, 0.95] as const`.
  - `summarize(data: Float64Array, simCount: number, steps: number, ages: number[]): { bands: BandPoint[]; summary: Summary }` where `BandPoint = { age: number; p5: number; p25: number; p50: number; p75: number; p95: number }` and `Summary = { medianAtEnd: number; p5AtEnd: number; runOutProbability: number }` (types defined in Task 5's `types.ts` — copy the shapes here as imports from `./types`).
  - Run-out rule: path ran out if `data[s*steps+t] === 0` for any `t ≥ 1`. Nearest-rank percentile with index `max(0, ceil(p·n) − 1)`.

- [ ] **Step 1: Write the failing test `src/lib/percentiles.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { summarize } from './percentiles';

const steps = 3;
const simCount = 5;
const ages = [30, 31, 32];

// Columns (per age): t0 [100,200,300,400,500], t1 [90,210,330,440,510], t2 [80,220,360,480,520]
const data = new Float64Array([
  100, 90, 80,
  200, 210, 220,
  300, 330, 360,
  400, 440, 480,
  500, 510, 520,
]);

describe('summarize', () => {
  it('computes nearest-rank percentiles per age', () => {
    const { bands } = summarize(data, simCount, steps, ages);
    expect(bands[0]).toEqual({ age: 30, p5: 100, p25: 200, p50: 300, p75: 400, p95: 500 });
    expect(bands[2]).toEqual({ age: 32, p5: 80, p25: 220, p50: 360, p75: 480, p95: 520 });
  });

  it('derives summary from the last age column', () => {
    const { summary } = summarize(data, simCount, steps, ages);
    expect(summary.medianAtEnd).toBe(360);
    expect(summary.p5AtEnd).toBe(80);
    expect(summary.runOutProbability).toBe(0);
  });

  it('counts paths that touched zero at t >= 1 as run-outs', () => {
    const d = new Float64Array([
      10, 5, 0,
      10, 20, 30,
      10, 20, 30,
      10, 20, 30,
    ]);
    const { summary } = summarize(d, 4, 3, ages);
    expect(summary.runOutProbability).toBe(0.25);
  });

  it('does not count a zero at t = 0 as a run-out', () => {
    const d = new Float64Array([
      0, 5, 10,
      10, 20, 30,
    ]);
    const { summary } = summarize(d, 2, 3, ages);
    expect(summary.runOutProbability).toBe(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/percentiles.test.ts`
Expected: FAIL — `Cannot find module './percentiles'`.

- [ ] **Step 3: Write `src/lib/types.ts` (shared types)**

```ts
export type Unit = 'real' | 'nominal';

export interface Params {
  currentAge: number;
  endAge: number;
  initialBalance: number;
  annualSaving: number;
  annualSpending: number;
  expectedReturn: number;
  volatility: number;
  inflation: number;
  simCount: number;
  seed: number;
  display: Unit;
  showPaths: boolean;
}

export interface BandPoint {
  age: number;
  p5: number;
  p25: number;
  p50: number;
  p75: number;
  p95: number;
}

export interface Summary {
  medianAtEnd: number;
  p5AtEnd: number;
  runOutProbability: number;
}

export interface SimulationResult {
  ages: number[];
  bands: BandPoint[];
  summary: Summary;
  samplePaths: number[][];
  inflationFactors: number[];
}

export const DEFAULT_PARAMS: Params = {
  currentAge: 30,
  endAge: 95,
  initialBalance: 250000,
  annualSaving: 48000,
  annualSpending: 36000,
  expectedReturn: 7,
  volatility: 15,
  inflation: 3,
  simCount: 10000,
  seed: 42,
  display: 'real',
  showPaths: true,
};
```

- [ ] **Step 4: Write `src/lib/percentiles.ts`**

```ts
import type { BandPoint, Summary } from './types';

export const PCTS = [0.05, 0.25, 0.5, 0.75, 0.95] as const;

function nearestRankIndex(p: number, n: number): number {
  return Math.max(0, Math.ceil(p * n) - 1);
}

export function summarize(
  data: Float64Array,
  simCount: number,
  steps: number,
  ages: number[],
): { bands: BandPoint[]; summary: Summary } {
  const sorted = new Float64Array(simCount);
  let ranOut = 0;
  for (let s = 0; s < simCount; s++) {
    for (let t = 1; t < steps; t++) {
      if (data[s * steps + t] === 0) {
        ranOut++;
        break;
      }
    }
  }
  const bands: BandPoint[] = [];
  for (let t = 0; t < steps; t++) {
    for (let s = 0; s < simCount; s++) sorted[s] = data[s * steps + t];
    sorted.sort();
    bands.push({
      age: ages[t],
      p5: sorted[nearestRankIndex(0.05, simCount)],
      p25: sorted[nearestRankIndex(0.25, simCount)],
      p50: sorted[nearestRankIndex(0.5, simCount)],
      p75: sorted[nearestRankIndex(0.75, simCount)],
      p95: sorted[nearestRankIndex(0.95, simCount)],
    });
  }
  const last = bands[steps - 1];
  return {
    bands,
    summary: {
      medianAtEnd: last.p50,
      p5AtEnd: last.p5,
      runOutProbability: ranOut / simCount,
    },
  };
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/lib/percentiles.test.ts`
Expected: PASS (4 tests). Also run `npx vitest run` to confirm no regressions.

- [ ] **Step 6: Commit**

```bash
git add src/lib/types.ts src/lib/percentiles.ts src/lib/percentiles.test.ts
git commit -m "feat: add percentile bands and run-out summary"
```

---

### Task 5: Display transforms — `convert.ts` + `format.ts`

**Files:**
- Create: `src/lib/convert.ts`, `src/lib/format.ts`
- Test: `src/lib/convert.test.ts`, `src/lib/format.test.ts`

**Interfaces:**
- Consumes: `Unit` type from `src/lib/types.ts`.
- Produces:
  - `toUnit(values: number[], inflationFactors: number[], unit: Unit): number[]` — `'nominal'` returns a copy; `'real'` divides each `values[i]` by `inflationFactors[i]`.
  - `formatMoney(n: number): string` — `Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 })`.
  - `formatPercent(n: number): string` — `` `${n}%` ``.

- [ ] **Step 1: Write the failing tests**

`src/lib/convert.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { toUnit } from './convert';

describe('toUnit', () => {
  it('converts nominal values to real by dividing inflation factors', () => {
    expect(toUnit([100, 110, 121], [1, 1.1, 1.21], 'real')).toEqual([100, 100, 100]);
  });

  it('returns a copy for nominal display', () => {
    const v = [1, 2, 3];
    const out = toUnit(v, [1, 1, 1], 'nominal');
    expect(out).toEqual(v);
    expect(out).not.toBe(v);
  });
});
```

`src/lib/format.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { formatMoney, formatPercent } from './format';

describe('formatMoney', () => {
  it('compacts large amounts', () => {
    expect(formatMoney(4_900_000)).toBe('$4.9M');
    expect(formatMoney(250_000)).toBe('$250K');
    expect(formatMoney(48_000)).toBe('$48K');
  });
});

describe('formatPercent', () => {
  it('formats percents', () => {
    expect(formatPercent(7)).toBe('7%');
    expect(formatPercent(15)).toBe('15%');
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/lib/convert.test.ts src/lib/format.test.ts`
Expected: FAIL — `Cannot find module`.

- [ ] **Step 3: Write `src/lib/convert.ts`**

```ts
import type { Unit } from './types';

export function toUnit(values: number[], inflationFactors: number[], unit: Unit): number[] {
  if (unit === 'nominal') return values.slice();
  return values.map((v, i) => v / inflationFactors[i]);
}
```

- [ ] **Step 4: Write `src/lib/format.ts`**

```ts
const compact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});

export function formatMoney(n: number): string {
  return compact.format(n);
}

export function formatPercent(n: number): string {
  return `${n}%`;
}
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run src/lib/convert.test.ts src/lib/format.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 6: Commit**

```bash
git add src/lib/convert.ts src/lib/convert.test.ts src/lib/format.ts src/lib/format.test.ts
git commit -m "feat: add unit conversion and formatting helpers"
```

---

### Task 6: URL codec — `url.ts`

**Files:**
- Create: `src/lib/url.ts`
- Test: `src/lib/url.test.ts`

**Interfaces:**
- Consumes: `Params`, `DEFAULT_PARAMS`, `Unit` from `src/lib/types.ts`.
- Produces:
  - `serializeParams(p: Params): string` — URLSearchParams string with keys `age,horizon,bal,save,spend,ret,vol,cpi,sims,seed,unit,paths`.
  - `parseParams(search: string, fallback: Params = DEFAULT_PARAMS): Params` — tolerant: missing/invalid numeric → fallback value; `unit` only `'real'`/`'nominal'`; `paths` only `'true'`/`'false'`; never throws.

- [ ] **Step 1: Write the failing test `src/lib/url.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { parseParams, serializeParams } from './url';
import { DEFAULT_PARAMS, type Params } from './types';

describe('url codec', () => {
  it('round-trips defaults', () => {
    expect(parseParams(serializeParams(DEFAULT_PARAMS))).toEqual(DEFAULT_PARAMS);
  });

  it('round-trips a custom params object', () => {
    const p: Params = {
      ...DEFAULT_PARAMS,
      currentAge: 35,
      endAge: 90,
      annualSaving: 60000,
      expectedReturn: 6.5,
      volatility: 12,
      inflation: 2.5,
      simCount: 20000,
      seed: 99,
      display: 'nominal',
      showPaths: false,
    };
    expect(parseParams(serializeParams(p))).toEqual(p);
  });

  it('tolerates garbage and partial query strings', () => {
    const p = parseParams(
      '?age=abc&bal=1e999&unit=banana&paths=maybe&horizon=88',
      DEFAULT_PARAMS,
    );
    expect(p.currentAge).toBe(DEFAULT_PARAMS.currentAge);
    expect(p.initialBalance).toBe(DEFAULT_PARAMS.initialBalance);
    expect(p.display).toBe('real');
    expect(p.showPaths).toBe(true);
    expect(p.endAge).toBe(88);
  });

  it('handles an empty search string', () => {
    expect(parseParams('')).toEqual(DEFAULT_PARAMS);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/url.test.ts`
Expected: FAIL — `Cannot find module './url'`.

- [ ] **Step 3: Write `src/lib/url.ts`**

```ts
import { DEFAULT_PARAMS, type Params, type Unit } from './types';

const KEY: Record<keyof Params, string> = {
  currentAge: 'age',
  endAge: 'horizon',
  initialBalance: 'bal',
  annualSaving: 'save',
  annualSpending: 'spend',
  expectedReturn: 'ret',
  volatility: 'vol',
  inflation: 'cpi',
  simCount: 'sims',
  seed: 'seed',
  display: 'unit',
  showPaths: 'paths',
};

export function serializeParams(p: Params): string {
  const q = new URLSearchParams();
  (Object.keys(KEY) as (keyof Params)[]).forEach((k) => {
    q.set(KEY[k], String(p[k]));
  });
  return q.toString();
}

export function parseParams(search: string, fallback: Params = DEFAULT_PARAMS): Params {
  const q = new URLSearchParams(search);
  const num = (k: keyof Params): number => {
    const raw = q.get(KEY[k]);
    const n = raw === null ? NaN : Number(raw);
    return Number.isFinite(n) ? n : (fallback[k] as number);
  };
  const unitRaw = q.get(KEY.display);
  const unit: Unit = unitRaw === 'real' || unitRaw === 'nominal' ? unitRaw : fallback.display;
  const pathsRaw = q.get(KEY.showPaths);
  const showPaths =
    pathsRaw === 'true' ? true : pathsRaw === 'false' ? false : fallback.showPaths;
  return {
    currentAge: num('currentAge'),
    endAge: num('endAge'),
    initialBalance: num('initialBalance'),
    annualSaving: num('annualSaving'),
    annualSpending: num('annualSpending'),
    expectedReturn: num('expectedReturn'),
    volatility: num('volatility'),
    inflation: num('inflation'),
    simCount: num('simCount'),
    seed: num('seed'),
    display: unit,
    showPaths,
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/url.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/url.ts src/lib/url.test.ts
git commit -m "feat: add tolerant params url codec"
```

---

### Task 7: ECharts option builder — `buildFanOption.ts`

**Files:**
- Create: `src/lib/buildFanOption.ts`
- Test: `src/lib/buildFanOption.test.ts`

**Interfaces:**
- Consumes: `BandPoint`, `Unit` from `src/lib/types.ts`; `toUnit` from `./convert`; `formatMoney` from `./format`.
- Produces: `FanViewData = { ages: number[]; bands: BandPoint[]; samplePaths: number[][]; inflationFactors: number[]; display: Unit; showPaths: boolean }` and `buildFanOption(view: FanViewData): EChartsOption` (imported type `EChartsOption` from `echarts`). Series contract (used by FanChart + tests):
  - Sample path series named `path 0`, `path 1`, … (omitted entirely when `showPaths` is false), faint rose.
  - Fan series all with `stack: 'fan'`: first a `p5` base line, then four gap series `p5–p25`, `p25–p50`, `p50–p75`, `p75–p95` whose `data[i] = hi − lo` at each age — stacked totals reproduce the actual percentile curves.
  - A `Median` line series with real-adjusted data.
  - `tooltip` axis-cross formatter returning a string containing the age, median, and 90% band; `xAxis[0].data` = ages.

- [ ] **Step 1: Write the failing test `src/lib/buildFanOption.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { buildFanOption } from './buildFanOption';

const view = {
  ages: [30, 31],
  bands: [
    { age: 30, p5: 100, p25: 200, p50: 300, p75: 400, p95: 500 },
    { age: 31, p5: 110, p25: 220, p50: 330, p75: 440, p95: 550 },
  ],
  samplePaths: [
    [100, 300],
    [200, 150],
  ],
  inflationFactors: [1, 1.1],
  display: 'real' as const,
  showPaths: true,
};

describe('buildFanOption', () => {
  it('x-axis carries the ages', () => {
    const opt = buildFanOption(view) as unknown as { xAxis: { data: number[] }[] };
    expect(opt.xAxis[0].data).toEqual([30, 31]);
  });

  it('stacked fan series sum to the real p95 at every age', () => {
    const opt = buildFanOption(view) as unknown as { series: { stack?: string; data: number[] }[] };
    const fan = opt.series.filter((s) => s.stack === 'fan');
    const totals = view.ages.map((_, i) => fan.reduce((sum, s) => sum + (s.data[i] ?? 0), 0));
    expect(totals).toEqual([500, 500]);
  });

  it('median line uses real-adjusted values', () => {
    const opt = buildFanOption(view) as unknown as { series: { name?: string; data: number[] }[] };
    const median = opt.series.find((s) => s.name === 'Median');
    expect(median?.data).toEqual([300, 300]);
  });

  it('drops sample path series when showPaths is false', () => {
    const opt = buildFanOption({ ...view, showPaths: false }) as unknown as {
      series: { name?: string }[];
    };
    const paths = opt.series.filter((s) => s.name?.startsWith('path'));
    expect(paths).toHaveLength(0);
  });

  it('keeps nominal values when display is nominal', () => {
    const opt = buildFanOption({ ...view, display: 'nominal' }) as unknown as {
      series: { name?: string; data: number[] }[];
    };
    const median = opt.series.find((s) => s.name === 'Median');
    expect(median?.data).toEqual([300, 330]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/buildFanOption.test.ts`
Expected: FAIL — `Cannot find module './buildFanOption'`.

- [ ] **Step 3: Write `src/lib/buildFanOption.ts`**

```ts
import type { EChartsOption } from 'echarts';
import { formatMoney } from './format';
import type { BandPoint, Unit } from './types';

export interface FanViewData {
  ages: number[];
  bands: BandPoint[];
  samplePaths: number[][];
  inflationFactors: number[];
  display: Unit;
  showPaths: boolean;
}

const INK = '#0e0f13';
const ACCENT = '#5a52e0';
const ROSE = '#e6467f';

export function buildFanOption(view: FanViewData): EChartsOption {
  const { ages, bands, display, showPaths } = view;
  const at = (i: number, key: 'p5' | 'p25' | 'p50' | 'p75' | 'p95'): number =>
    display === 'nominal' ? bands[i][key] : bands[i][key] / view.inflationFactors[i];
  const p5 = ages.map((_, i) => at(i, 'p5'));
  const p25 = ages.map((_, i) => at(i, 'p25'));
  const p50 = ages.map((_, i) => at(i, 'p50'));
  const p75 = ages.map((_, i) => at(i, 'p75'));
  const p95 = ages.map((_, i) => at(i, 'p95'));

  const gapSeries = (name: string, hi: number[], lo: number[], opacity: number) => ({
    name,
    type: 'line' as const,
    stack: 'fan' as const,
    data: hi.map((h, i) => h - lo[i]),
    showSymbol: false,
    lineStyle: { width: 0 },
    areaStyle: { color: ACCENT, opacity },
    silent: true,
    emphasis: { disabled: true },
  });

  const sampleSeries = showPaths
    ? view.samplePaths.map((row, idx) => ({
        name: `path ${idx}`,
        type: 'line' as const,
        data: display === 'nominal' ? row : row.map((v, i) => v / view.inflationFactors[i]),
        showSymbol: false,
        lineStyle: { color: ROSE, width: 1, opacity: 0.25 },
        silent: true,
        emphasis: { disabled: true },
        tooltip: { show: false },
      }))
    : [];

  const option: EChartsOption = {
    animation: false,
    grid: { left: 72, right: 20, top: 40, bottom: 44 },
    xAxis: [
      {
        type: 'category',
        boundaryGap: false,
        data: ages,
        axisLabel: {
          color: '#9a9fa7',
          fontFamily: 'Inter Variable',
          fontSize: 11,
          formatter: (value: string, index: number) => (index === 0 ? `Age ${value}` : `${value}`),
        },
        axisLine: { lineStyle: { color: '#f0efee' } },
        axisTick: { show: false },
      },
    ],
    yAxis: {
      type: 'value',
      axisLabel: {
        color: '#9a9fa7',
        fontFamily: 'Inter Variable',
        fontSize: 11,
        formatter: (value: number) => formatMoney(value),
      },
      splitLine: { lineStyle: { color: '#f0efee' } },
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'cross',
        lineStyle: { color: '#d0d2d8', type: 'dashed' },
        label: { backgroundColor: INK },
      },
      formatter: (raw: unknown) => {
        const params = raw as Array<{ dataIndex: number }>;
        const i = params[0]?.dataIndex ?? 0;
        return [
          `<b>${ages[i]} years old</b>`,
          `Median ${formatMoney(p50[i])}`,
          `90% band ${formatMoney(p5[i])} – ${formatMoney(p95[i])}`,
        ].join('<br/>');
      },
    },
    series: [
      ...sampleSeries,
      {
        name: 'p5',
        type: 'line',
        stack: 'fan',
        data: p5,
        showSymbol: false,
        lineStyle: { color: ACCENT, width: 1, opacity: 0.5 },
        areaStyle: { color: ACCENT, opacity: 0 },
        silent: true,
        emphasis: { disabled: true },
        tooltip: { show: false },
      },
      gapSeries('p5–p25', p25, p5, 0.1),
      gapSeries('p25–p50', p50, p25, 0.09),
      gapSeries('p50–p75', p75, p50, 0.08),
      gapSeries('p75–p95', p95, p75, 0.07),
      {
        name: 'Median',
        type: 'line',
        data: p50,
        showSymbol: false,
        lineStyle: { color: INK, width: 2 },
        z: 10,
        tooltip: { show: false },
      },
    ],
  };
  return option;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/buildFanOption.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/buildFanOption.ts src/lib/buildFanOption.test.ts
git commit -m "feat: add pure fan-chart option builder for echarts"
```

---

### Task 8: Simulation hook — `useSimulation.ts`

**Files:**
- Create: `src/hooks/useSimulation.ts`
- Test: `src/hooks/useSimulation.test.ts`

**Interfaces:**
- Consumes: `simulate`, `buildInflationFactors`, `extractSamplePaths`, `EngineParams` from `src/lib/simulate.ts`; `summarize` from `src/lib/percentiles.ts`; `Params`, `SimulationResult` from `src/lib/types.ts`.
- Produces: `SimulationState = { result: SimulationResult | undefined; error: string | null; pending: boolean }` and `useSimulation(params: Params, debounceMs = 150): SimulationState`. Recomputes (debounced) only when engine-relevant params change (`currentAge`, `endAge`, `initialBalance`, `annualSaving`, `annualSpending`, `expectedReturn`, `volatility`, `inflation`, `simCount`, `seed`); `display`/`showPaths` changes do NOT recompute. When `endAge <= currentAge` → `{ result: undefined, error: 'Set your forecast horizon', pending: false }`.

- [ ] **Step 1: Write the failing test `src/hooks/useSimulation.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useSimulation } from './useSimulation';
import { DEFAULT_PARAMS } from '../lib/types';

describe('useSimulation', () => {
  it('runs the engine and returns bands plus summary', async () => {
    const { result } = renderHook((p) => useSimulation(p), {
      initialProps: DEFAULT_PARAMS,
    });
    await waitFor(() => expect(result.current.error).toBeNull());
    await waitFor(() => expect(result.current.result).toBeDefined());
    expect(result.current.result!.ages).toEqual(
      Array.from({ length: 66 }, (_, i) => 30 + i),
    );
    expect(result.current.result!.bands).toHaveLength(66);
    expect(result.current.result!.summary.medianAtEnd).toBeGreaterThan(0);
  });

  it('errors for an invalid horizon', async () => {
    const { result } = renderHook((p) => useSimulation(p), {
      initialProps: { ...DEFAULT_PARAMS, endAge: 30 },
    });
    await waitFor(() => expect(result.current.error).toBe('Set your forecast horizon'));
    expect(result.current.result).toBeUndefined();
  });

  it('recomputes after a seed change', async () => {
    const { result, rerender } = renderHook((p) => useSimulation(p), {
      initialProps: DEFAULT_PARAMS,
    });
    await waitFor(() => expect(result.current.result).toBeDefined());
    const firstMedian = result.current.result!.summary.medianAtEnd;
    rerender({ ...DEFAULT_PARAMS, seed: 999 });
    await waitFor(() =>
      expect(result.current.result!.summary.medianAtEnd).not.toBe(firstMedian),
    );
  });

  it('does not recompute on display-only changes', async () => {
    const { result, rerender } = renderHook((p) => useSimulation(p, 50), {
      initialProps: DEFAULT_PARAMS,
    });
    await waitFor(() => expect(result.current.result).toBeDefined());
    const before = result.current.result!.summary.medianAtEnd;
    rerender({ ...DEFAULT_PARAMS, display: 'nominal', showPaths: false });
    await waitFor(() => expect(result.current.pending).toBe(false));
    expect(result.current.result!.summary.medianAtEnd).toBe(before);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/hooks/useSimulation.test.ts`
Expected: FAIL — `Cannot find module './useSimulation'`.

- [ ] **Step 3: Write `src/hooks/useSimulation.ts`**

```ts
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  buildInflationFactors,
  extractSamplePaths,
  simulate,
  type EngineParams,
} from '../lib/simulate';
import { summarize } from '../lib/percentiles';
import type { Params, SimulationResult } from '../lib/types';

export interface SimulationState {
  result: SimulationResult | undefined;
  error: string | null;
  pending: boolean;
}

export function useSimulation(params: Params, debounceMs = 150): SimulationState {
  const [state, setState] = useState<SimulationState>({
    result: undefined,
    error: null,
    pending: true,
  });
  const timer = useRef<number | undefined>(undefined);

  const engineParams = useMemo<EngineParams>(
    () => ({
      currentAge: params.currentAge,
      endAge: params.endAge,
      initialBalance: params.initialBalance,
      annualSaving: params.annualSaving,
      annualSpending: params.annualSpending,
      expectedReturn: params.expectedReturn,
      volatility: params.volatility,
      simCount: params.simCount,
      seed: params.seed,
    }),
    [
      params.currentAge,
      params.endAge,
      params.initialBalance,
      params.annualSaving,
      params.annualSpending,
      params.expectedReturn,
      params.volatility,
      params.simCount,
      params.seed,
    ],
  );

  useEffect(() => {
    if (engineParams.endAge <= engineParams.currentAge) {
      setState({ result: undefined, error: 'Set your forecast horizon', pending: false });
      return;
    }
    setState((prev) => ({ ...prev, pending: true }));
    timer.current = window.setTimeout(() => {
      const res = simulate(engineParams);
      const ages: number[] = [];
      for (let a = engineParams.currentAge; a <= engineParams.endAge; a++) ages.push(a);
      const { bands, summary } = summarize(res.data, res.simCount, res.steps, ages);
      setState({
        result: {
          ages,
          bands,
          summary,
          samplePaths: extractSamplePaths(res),
          inflationFactors: buildInflationFactors(res.steps, params.inflation),
        },
        error: null,
        pending: false,
      });
    }, debounceMs);
    return () => window.clearTimeout(timer.current);
  }, [engineParams, params.inflation, debounceMs]);

  return state;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/hooks/useSimulation.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/hooks/useSimulation.ts src/hooks/useSimulation.test.ts
git commit -m "feat: add debounced simulation hook"
```

---

### Task 9: Sidebar controls — `ParamRow.tsx` + `ControlPanel.tsx`

**Files:**
- Create: `src/lib/fields.ts`, `src/components/ParamRow.tsx`, `src/components/ControlPanel.tsx`
- Test: `src/components/ControlPanel.test.tsx`

**Interfaces:**
- Consumes: `Params` from `src/lib/types.ts`; `cn` from `src/lib/cn.ts`; `formatMoney`, `formatPercent` from `src/lib/format.ts`.
- Produces:
  - `FieldDef = { key: keyof Params; label: string; min: number; max: number; step: number; kind: 'money' | 'pct' | 'count' | 'age' }`; `PLAN_FIELDS`, `MARKET_FIELDS`, `SIM_FIELD` (values per Global Constraints); `clamp(value, min, max)`.
  - `ParamRow(props: { def: FieldDef; value: number; onChange: (v: number) => void })` — label + click-to-edit value (button shows formatted value; input commits on Enter/blur, clamps; Esc cancels) + native range slider with `aria-label "{label} slider"`; value button `aria-label "Edit {label}"`; edit input `aria-label "{label} value"`. Saving value renders in `text-save`.
  - `ControlPanel(props: { params: Params; onChange: (patch: Partial<Params>) => void })` — three sections (`Plan`, `Market`, `Simulation`), rows per field.

- [ ] **Step 1: Write the failing test `src/components/ControlPanel.test.tsx`**

```tsx
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import ControlPanel from '../components/ControlPanel';
import { DEFAULT_PARAMS } from '../lib/types';

describe('ControlPanel', () => {
  it('renders sliders for every field', () => {
    render(<ControlPanel params={DEFAULT_PARAMS} onChange={() => {}} />);
    expect(screen.getByLabelText('Your age slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Forecast to slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Start with slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Save each year slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Spend each year slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Expected return slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Volatility slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Inflation slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Simulations slider')).toBeInTheDocument();
  });

  it('emits patches when a slider moves', () => {
    const onChange = vi.fn();
    render(<ControlPanel params={DEFAULT_PARAMS} onChange={onChange} />);
    fireEvent.change(screen.getByLabelText('Volatility slider'), { target: { value: '20' } });
    expect(onChange).toHaveBeenCalledWith({ volatility: 20 });
  });

  it('edits a value via the input and clamps to bounds', () => {
    const onChange = vi.fn();
    render(<ControlPanel params={DEFAULT_PARAMS} onChange={onChange} />);
    fireEvent.click(screen.getByLabelText('Edit Expected return'));
    const input = screen.getByLabelText('Expected return value');
    fireEvent.change(input, { target: { value: '99' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith({ expectedReturn: 20 });
  });

  it('cancels editing on Escape without emitting', () => {
    const onChange = vi.fn();
    render(<ControlPanel params={DEFAULT_PARAMS} onChange={onChange} />);
    fireEvent.click(screen.getByLabelText('Edit Volatility'));
    const input = screen.getByLabelText('Volatility value');
    fireEvent.change(input, { target: { value: '9' } });
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(onChange).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/ControlPanel.test.tsx`
Expected: FAIL — `Cannot find module '../components/ControlPanel'`.

- [ ] **Step 3: Write `src/lib/fields.ts`**

```ts
import type { Params } from './types';

export interface FieldDef {
  key: keyof Params;
  label: string;
  min: number;
  max: number;
  step: number;
  kind: 'money' | 'pct' | 'count' | 'age';
}

export const PLAN_FIELDS: FieldDef[] = [
  { key: 'currentAge', label: 'Your age', min: 1, max: 120, step: 1, kind: 'age' },
  { key: 'endAge', label: 'Forecast to', min: 2, max: 120, step: 1, kind: 'age' },
  { key: 'initialBalance', label: 'Start with', min: 0, max: 10_000_000, step: 1000, kind: 'money' },
  { key: 'annualSaving', label: 'Save each year', min: 0, max: 1_000_000, step: 1000, kind: 'money' },
  { key: 'annualSpending', label: 'Spend each year', min: 0, max: 1_000_000, step: 1000, kind: 'money' },
];

export const MARKET_FIELDS: FieldDef[] = [
  { key: 'expectedReturn', label: 'Expected return', min: -10, max: 20, step: 0.5, kind: 'pct' },
  { key: 'volatility', label: 'Volatility', min: 0, max: 50, step: 0.5, kind: 'pct' },
  { key: 'inflation', label: 'Inflation', min: 0, max: 15, step: 0.5, kind: 'pct' },
];

export const SIM_FIELD: FieldDef = {
  key: 'simCount',
  label: 'Simulations',
  min: 500,
  max: 50_000,
  step: 500,
  kind: 'count',
};

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
```

- [ ] **Step 4: Write `src/components/ParamRow.tsx`**

```tsx
import { useState } from 'react';
import { cn } from '../lib/cn';
import { clamp, type FieldDef } from '../lib/fields';
import { formatMoney, formatPercent } from '../lib/format';

export interface ParamRowProps {
  def: FieldDef;
  value: number;
  onChange: (value: number) => void;
}

function formatValue(def: FieldDef, value: number): string {
  switch (def.kind) {
    case 'money':
      return formatMoney(value);
    case 'pct':
      return formatPercent(value);
    default:
      return String(value);
  }
}

export default function ParamRow({ def, value, onChange }: ParamRowProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  const start = () => {
    setDraft(String(value));
    setEditing(true);
  };

  const commit = () => {
    const n = Number(draft);
    if (Number.isFinite(n)) onChange(clamp(n, def.min, def.max));
    setEditing(false);
  };

  return (
    <div className="mb-3">
      <div className="flex items-baseline justify-between">
        <span className="text-[12.5px] text-[#4c4f56]">{def.label}</span>
        {editing ? (
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commit();
              if (e.key === 'Escape') setEditing(false);
            }}
            aria-label={`${def.label} value`}
            className="tnum w-24 rounded border border-[#e4e5e8] px-1.5 py-0.5 text-right text-[12.5px] font-semibold text-ink focus:outline-none focus:ring-1 focus:ring-accent"
          />
        ) : (
          <button
            type="button"
            onClick={start}
            aria-label={`Edit ${def.label}`}
            className={cn(
              'tnum text-[12.5px] font-semibold text-ink hover:text-accent',
              def.key === 'annualSaving' && 'text-save',
            )}
          >
            {formatValue(def, value)}
          </button>
        )}
      </div>
      <input
        type="range"
        min={def.min}
        max={def.max}
        step={def.step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={`${def.label} slider`}
        className="mt-1.5 h-1 w-full cursor-pointer appearance-none rounded-full bg-track accent-accent"
      />
    </div>
  );
}
```

- [ ] **Step 5: Write `src/components/ControlPanel.tsx`**

```tsx
import type { ReactNode } from 'react';
import { MARKET_FIELDS, PLAN_FIELDS, SIM_FIELD, type FieldDef } from '../lib/fields';
import type { Params } from '../lib/types';
import ParamRow from './ParamRow';

export interface ControlPanelProps {
  params: Params;
  onChange: (patch: Partial<Params>) => void;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-5">
      <h2 className="mb-3 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-faint">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function ControlPanel({ params, onChange }: ControlPanelProps) {
  const row = (def: FieldDef) => (
    <ParamRow
      key={def.key}
      def={def}
      value={params[def.key] as number}
      onChange={(v) => onChange({ [def.key]: v } as Partial<Params>)}
    />
  );
  return (
    <div>
      <Section title="Plan">{PLAN_FIELDS.map(row)}</Section>
      <Section title="Market">{MARKET_FIELDS.map(row)}</Section>
      <Section title="Simulation">{row(SIM_FIELD)}</Section>
    </div>
  );
}
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npx vitest run src/components/ControlPanel.test.tsx`
Expected: PASS (4 tests).

- [ ] **Step 7: Commit**

```bash
git add src/lib/fields.ts src/components/ParamRow.tsx src/components/ControlPanel.tsx src/components/ControlPanel.test.tsx
git commit -m "feat: add sidebar parameter controls"
```

---

### Task 10: Chart components — `EChart.tsx` + `FanChart.tsx`

**Files:**
- Create: `src/components/EChart.tsx`, `src/components/FanChart.tsx`
- Test: `src/components/FanChart.test.tsx`

**Interfaces:**
- Consumes: `buildFanOption`, `FanViewData` from `src/lib/buildFanOption.ts`; `SimulationResult`, `Unit` from `src/lib/types.ts`.
- Produces:
  - `EChart({ option }: { option: EChartsOption })` — inits echarts on mount, `setOption(option, { notMerge: true })` on option change, `ResizeObserver` → `chart.resize()`, disposes on unmount. Root div: `role="img"` + `aria-label="Net worth fan chart"`, `className="h-[420px] w-full"`.
  - `FanChart({ result, display, showPaths })` — memoizes `buildFanOption` from `FanViewData` and renders `EChart`.

- [ ] **Step 1: Write the failing test `src/components/FanChart.test.tsx`**

```tsx
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import FanChart from './FanChart';

const { mockSetOption } = vi.hoisted(() => ({ mockSetOption: vi.fn() }));

vi.mock('echarts', () => ({
  init: () => ({ setOption: mockSetOption, resize: vi.fn(), dispose: vi.fn() }),
}));

const result = {
  ages: [30, 31],
  bands: [
    { age: 30, p5: 100, p25: 200, p50: 300, p75: 400, p95: 500 },
    { age: 31, p5: 110, p25: 220, p50: 330, p75: 440, p95: 550 },
  ],
  summary: { medianAtEnd: 330, p5AtEnd: 110, runOutProbability: 0 },
  samplePaths: [
    [100, 300],
    [200, 150],
  ],
  inflationFactors: [1, 1.1],
};

describe('FanChart', () => {
  it('renders a chart container with an aria label', () => {
    render(<FanChart result={result} display="real" showPaths />);
    expect(screen.getByRole('img', { name: 'Net worth fan chart' })).toBeInTheDocument();
  });

  it('passes an option to echarts on mount', () => {
    render(<FanChart result={result} display="real" showPaths />);
    expect(mockSetOption).toHaveBeenCalledOnce();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/FanChart.test.tsx`
Expected: FAIL — `Cannot find module './FanChart'`.

- [ ] **Step 3: Write `src/components/EChart.tsx`**

```tsx
import { useEffect, useRef } from 'react';
import * as echarts from 'echarts';
import type { EChartsOption } from 'echarts';

export default function EChart({ option }: { option: EChartsOption }) {
  const ref = useRef<HTMLDivElement>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const chart = echarts.init(el);
    chartRef.current = chart;
    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(el);
    return () => {
      ro.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    chartRef.current?.setOption(option, { notMerge: true });
  }, [option]);

  return (
    <div
      ref={ref}
      role="img"
      aria-label="Net worth fan chart"
      className="h-[420px] w-full"
    />
  );
}
```

- [ ] **Step 4: Write `src/components/FanChart.tsx`**

```tsx
import { useMemo } from 'react';
import { buildFanOption } from '../lib/buildFanOption';
import type { SimulationResult, Unit } from '../lib/types';
import EChart from './EChart';

export interface FanChartProps {
  result: SimulationResult;
  display: Unit;
  showPaths: boolean;
}

export default function FanChart({ result, display, showPaths }: FanChartProps) {
  const option = useMemo(
    () =>
      buildFanOption({
        ages: result.ages,
        bands: result.bands,
        samplePaths: result.samplePaths,
        inflationFactors: result.inflationFactors,
        display,
        showPaths,
      }),
    [result, display, showPaths],
  );
  return <EChart option={option} />;
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/components/FanChart.test.tsx`
Expected: PASS (2 tests).

- [ ] **Step 6: Commit**

```bash
git add src/components/EChart.tsx src/components/FanChart.tsx src/components/FanChart.test.tsx
git commit -m "feat: add echarts wrapper and fan chart component"
```

---

### Task 11: Header, summary cards, App integration

**Files:**
- Create: `src/components/Header.tsx`, `src/components/SummaryCards.tsx`
- Modify: `src/App.tsx` (replace shell), `src/App.test.tsx` (replace with integration tests)

**Interfaces:**
- Consumes: `Params`, `Unit`, `SimulationResult`, `DEFAULT_PARAMS` from `src/lib/types.ts`; `toUnit` from `src/lib/convert.ts`; `formatMoney`, `formatPercent` from `src/lib/format.ts`; `useSimulation` from `src/hooks/useSimulation.ts`; `parseParams`, `serializeParams` from `src/lib/url.ts`; `ControlPanel`, `FanChart`, `Header`, `SummaryCards`.
- Produces:
  - `Header({ display, currentAge, endAge, onDisplayChange, onRerun })` — brand tile + h1 `Wealth forecast` + `age {a} → {b}`; segmented `Real $`/`Nominal $` buttons (aria-pressed) + `↻ Re-run` button (accessible name `↻ Re-run`).
  - `SummaryCards({ summary, lastFactor, endAge, display })` — three stats: `Median at {endAge}`, `Even the worst 5% end with`, `Chance of running out`; run-out text `< 1%` when probability < 0.01 else `Math.round(p*100)%`; accent-colored for run-out.
  - `App` — URL-initialized params, `history.replaceState` URL sync, `useSimulation`, header/`ControlPanel`/`SummaryCards`/`FanChart`/legend, `Set your forecast horizon` empty state when invalid or no result, sidebar footer `{simCount.toLocaleString()} simulated futures · seed {seed}`, legend row including a `Sample paths` toggle button (aria-pressed).

- [ ] **Step 1: Write the failing tests**

`src/App.test.tsx` (replaces the shell test):

```tsx
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from '../App';

const { mockSetOption } = vi.hoisted(() => ({ mockSetOption: vi.fn() }));

vi.mock('echarts', () => ({
  init: () => ({ setOption: mockSetOption, resize: vi.fn(), dispose: vi.fn() }),
}));

describe('App', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
    mockSetOption.mockClear();
  });

  it('renders the shell and headline summary', async () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Wealth forecast' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('Median at 95')).toBeInTheDocument());
    expect(screen.getByText('Even the worst 5% end with')).toBeInTheDocument();
    expect(screen.getByText('Chance of running out')).toBeInTheDocument();
  });

  it('updates the URL when a param changes', async () => {
    render(<App />);
    fireEvent.change(await screen.findByLabelText('Volatility slider'), {
      target: { value: '20' },
    });
    await waitFor(() => expect(window.location.search).toContain('vol=20'));
  });

  it('re-runs with a new seed', async () => {
    render(<App />);
    const seed = () => new URLSearchParams(window.location.search).get('seed');
    const before = seed();
    fireEvent.click(screen.getByRole('button', { name: '↻ Re-run' }));
    await waitFor(() => expect(seed()).not.toBe(before));
  });

  it('shows the horizon error when endAge <= currentAge', async () => {
    render(<App />);
    fireEvent.click(await screen.findByLabelText('Edit Forecast to'));
    const input = screen.getByLabelText('Forecast to value');
    fireEvent.change(input, { target: { value: '30' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(await screen.findByText('Set your forecast horizon')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/App.test.tsx`
Expected: FAIL — `Cannot find module './components/Header'` (imports missing).

- [ ] **Step 3: Write `src/components/Header.tsx`**

```tsx
import { cn } from '../lib/cn';
import type { Unit } from '../lib/types';

export interface HeaderProps {
  display: Unit;
  currentAge: number;
  endAge: number;
  onDisplayChange: (unit: Unit) => void;
  onRerun: () => void;
}

export default function Header({
  display,
  currentAge,
  endAge,
  onDisplayChange,
  onRerun,
}: HeaderProps) {
  return (
    <header className="flex items-center gap-2.5 border-b border-hairline px-6 py-3.5">
      <div className="mr-1 h-[22px] w-[22px] rounded-[7px] bg-gradient-to-br from-accent to-[#8b7cf6]" />
      <h1 className="text-[13.5px] font-semibold tracking-[-0.01em]">Wealth forecast</h1>
      <span className="text-[12.5px] text-muted">
        age {currentAge} → {endAge}
      </span>
      <div className="ml-auto flex items-center gap-2">
        <div className="flex gap-0.5 rounded-lg bg-[#f4f4f5] p-[2.5px] text-[12px] text-muted">
          {(['real', 'nominal'] as const).map((unit) => (
            <button
              key={unit}
              type="button"
              onClick={() => onDisplayChange(unit)}
              aria-pressed={display === unit}
              className={cn(
                'rounded-md px-2.5 py-1 font-medium',
                display === unit
                  ? 'bg-white text-ink shadow-[0_1px_2px_rgba(16,24,40,0.08)]'
                  : 'hover:text-ink',
              )}
            >
              {unit === 'real' ? 'Real $' : 'Nominal $'}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onRerun}
          className="rounded-lg bg-accent px-3.5 py-1.5 text-[12px] font-medium text-white shadow-[0_1px_2px_rgba(90,82,224,0.4)] hover:bg-accent-strong"
        >
          ↻ Re-run
        </button>
      </div>
    </header>
  );
}
```

- [ ] **Step 4: Write `src/components/SummaryCards.tsx`**

```tsx
import { cn } from '../lib/cn';
import { toUnit } from '../lib/convert';
import { formatMoney } from '../lib/format';
import type { Summary, Unit } from '../lib/types';

export interface SummaryCardsProps {
  summary: Summary;
  lastFactor: number;
  endAge: number;
  display: Unit;
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div>
      <div className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted">
        {label}
      </div>
      <div
        className={cn(
          'tnum mt-0.5 text-[27px] font-light tracking-[-0.02em] text-ink',
          accent && 'text-accent',
        )}
      >
        {value}
      </div>
    </div>
  );
}

export default function SummaryCards({ summary, lastFactor, endAge, display }: SummaryCardsProps) {
  const [median, p5] = toUnit([summary.medianAtEnd, summary.p5AtEnd], [lastFactor, lastFactor], display);
  const runOutText =
    summary.runOutProbability < 0.01
      ? '< 1%'
      : `${Math.round(summary.runOutProbability * 100)}%`;
  return (
    <div className="flex flex-wrap items-baseline gap-x-11 gap-y-3">
      <Stat label={`Median at ${endAge}`} value={formatMoney(median)} />
      <Stat label="Even the worst 5% end with" value={formatMoney(p5)} />
      <Stat label="Chance of running out" value={runOutText} accent />
    </div>
  );
}
```

- [ ] **Step 5: Replace `src/App.tsx`**

```tsx
import { useCallback, useEffect, useState } from 'react';
import ControlPanel from './components/ControlPanel';
import FanChart from './components/FanChart';
import Header from './components/Header';
import SummaryCards from './components/SummaryCards';
import { useSimulation } from './hooks/useSimulation';
import { parseParams, serializeParams } from './lib/url';
import type { Params } from './lib/types';

export default function App() {
  const [params, setParams] = useState<Params>(() => parseParams(window.location.search));
  const { result, error } = useSimulation(params);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.search = serializeParams(params);
    window.history.replaceState(null, '', url);
  }, [params]);

  const patch = useCallback((p: Partial<Params>) => setParams((prev) => ({ ...prev, ...p })), []);

  const rerun = useCallback(() => {
    patch({ seed: Math.floor(Math.random() * 2 ** 31) });
  }, [patch]);

  const invalid = params.endAge <= params.currentAge;
  const lastFactor = result?.inflationFactors.at(-1) ?? 1;

  return (
    <div className="flex h-screen flex-col">
      <Header
        display={params.display}
        currentAge={params.currentAge}
        endAge={params.endAge}
        onDisplayChange={(display) => patch({ display })}
        onRerun={rerun}
      />
      <div className="flex min-h-0 flex-1">
        <aside className="w-[252px] shrink-0 overflow-y-auto border-r border-hairline p-5">
          <ControlPanel params={params} onChange={patch} />
          <p className="mt-6 text-[11px] text-faint">
            {params.simCount.toLocaleString()} simulated futures · seed {params.seed}
          </p>
        </aside>
        <main className="min-w-0 flex-1 overflow-y-auto p-6">
          {invalid || !result || error ? (
            <div className="flex h-full items-center justify-center text-muted">
              Set your forecast horizon
            </div>
          ) : (
            <>
              <SummaryCards
                summary={result.summary}
                lastFactor={lastFactor}
                endAge={params.endAge}
                display={params.display}
              />
              <div className="mt-4">
                <FanChart result={result} display={params.display} showPaths={params.showPaths} />
              </div>
              <div className="mt-1 flex items-center gap-6 px-1 text-[11.5px] text-muted">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-1.5 w-5 rounded-full bg-accent/30" />
                  90% of futures
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-[2px] w-5 bg-ink" />
                  Median
                </span>
                <button
                  type="button"
                  aria-pressed={params.showPaths}
                  onClick={() => patch({ showPaths: !params.showPaths })}
                  className="flex items-center gap-1.5 text-muted hover:text-ink"
                >
                  <span className="inline-block h-[2px] w-5 bg-path/60" />
                  Sample paths
                </button>
                <span className="ml-auto">Hover any age</span>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npx vitest run src/App.test.tsx`
Expected: PASS (4 tests).

- [ ] **Step 7: Run the full suite + typecheck**

Run: `npm run typecheck && npm test`
Expected: typecheck clean; all tests pass.

- [ ] **Step 8: Commit**

```bash
git add src/components/Header.tsx src/components/SummaryCards.tsx src/App.tsx src/App.test.tsx
git commit -m "feat: wire header, summary cards, and app shell to the engine"
```

---

### Task 12: E2E smoke test

**Files:**
- Create: `playwright.config.ts`, `e2e/app.spec.ts`

**Interfaces:**
- Consumes: the built/dev app served at `http://localhost:4173`.

- [ ] **Step 1: Write `playwright.config.ts`**

```ts
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: 'http://localhost:4173',
  },
  webServer: {
    command: 'npm run dev -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
```

- [ ] **Step 2: Write the failing spec `e2e/app.spec.ts`**

```ts
import { expect, test } from '@playwright/test';

test('loads, adjusts a slider, toggles nominal, and re-runs', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Wealth forecast' })).toBeVisible();
  await expect(page.getByText('Median at 95')).toBeVisible();
  await expect(page.getByLabel('Net worth fan chart')).toBeVisible();

  // Range inputs can't be text-filled; drive the native value setter + event.
  await page
    .getByLabel('Volatility slider')
    .evaluate((el) => {
      const input = el as HTMLInputElement;
      const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
      )!.set!;
      setter.call(input, '20');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
  await expect.poll(() => new URL(page.url()).searchParams.get('vol')).toBe('20');

  await page.getByRole('button', { name: 'Nominal $' }).click();
  await expect(page.getByRole('button', { name: 'Nominal $' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  const seedBefore = new URL(page.url()).searchParams.get('seed');
  await page.getByRole('button', { name: '↻ Re-run' }).click();
  await expect
    .poll(() => new URL(page.url()).searchParams.get('seed'))
    .not.toBe(seedBefore);
});
```

- [ ] **Step 3: Install the chromium browser**

Run: `npx playwright install chromium`
Expected: browser binaries downloaded (network required; note it if you need to re-run).

- [ ] **Step 4: Run the e2e test**

Run: `npm run e2e`
Expected: PASS (1 test).

- [ ] **Step 5: Commit**

```bash
git add playwright.config.ts e2e/app.spec.ts
git commit -m "test: add e2e smoke test"
```

---

### Task 13: Final verification gate

**Files:**
- None (verification only).

- [ ] **Step 1: Run all checks**

Run: `npm run typecheck && npm test && npm run build && npm run e2e`
Expected: all pass.

- [ ] **Step 2: Manual visual check**

Run: `npm run dev`, open `http://localhost:5173`. Verify against the approved Ivory mockup: header (brand tile, `Wealth forecast`, `age 30 → 95`, Real/Nominal segmented, `↻ Re-run`), sidebar (`Plan`/`Market`/`Simulation` sections, sliders + click-to-edit values, emerald saving value), summary numbers (`Median at 95`, `Even the worst 5% end with`, `Chance of running out`), fan chart with indigo gradient bands, ink median line, faint rose sample paths, crosshair tooltip on hover, legend row, `Hover any age`. Drag sliders → chart updates within ~200 ms. Toggle Real/Nominal (no visible recompute pause — instant). Click `↻ Re-run` → numbers change. Set `Forecast to` below your age → `Set your forecast horizon` empty state. Reload the page → same chart (URL preserved). Stop the dev server.

- [ ] **Step 3: Fix anything found in Steps 1–2 and re-run the full gate**

If any failure is found, fix the smallest code change required, then re-run Step 1's full command until green, and commit the fix (message describes the actual fix).

- [ ] **Step 4: Final commit (only if Step 3 produced changes)**

```bash
git add -A
git commit -m "fix: final verification fixes"
```

Plan complete. All spec requirements (engine semantics, Ivory palette/copy, bounds, URL codec, determinism, real/nominal display transform, edge-case empty state, test coverage) map to Tasks 1–13.
