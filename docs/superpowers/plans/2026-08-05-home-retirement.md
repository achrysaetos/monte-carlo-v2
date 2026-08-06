# Home & Retirement Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add optional Home Purchase (amortized mortgage, appreciation, upkeep) and Retirement (flow switch) sections to the wealth forecast, off by default.

**Architecture:** Time-varying per-age flows inside the existing `simulate` engine (`buildFlows`); a new pure deterministic `home.ts` module for mortgage/equity math; `summarize` gains an optional equity array so bands and run-out are net-worth-based; the UI gets two new ControlPanel sections with toggles, a "Home value" column in the notes table, and narrative sentences.

**Tech Stack:** TypeScript, React 19, Vite 6, Vitest, Playwright, ECharts.

## Global Constraints

- TDD: every task starts with a failing test, verified red, then minimal implementation, verified green.
- When both sections are off, behavior must be byte-identical to today — all 88 existing tests pass unchanged (except explicit assertion text updates: the chart title string).
- Defaults (verbatim from spec): `buyHome: false, homeAge: 30, homePrice: 450_000, downPct: 20, homeRate: 6.5, homeTerm: 30, homeAppreciation: 3, homeUpkeep: 1.5, retire: false, retirementAge: 65, retirementSpending: 60_000`.
- URL keys (verbatim from spec): `home, hage, hprice, hdown, hrate, hterm, happr, hupk, retire, retage, retspend`. Toggles serialize as `true`/`false`, parsed leniently (anything else → fallback).
- New `EngineParams` fields are OPTIONAL (absent = disabled) so existing engine tests compile unchanged.
- Net worth = portfolio (floored ≥ 0) + deterministic home equity. Run-out = net worth ≤ 0 at any age ≥ 1.
- `import type` only for cross-module types (avoids runtime cycles); no new dependencies.

---

### Task 1: Params, defaults, and field definitions

**Files:**
- Modify: `src/lib/types.ts`
- Modify: `src/lib/fields.ts`
- Test: `src/lib/fields.test.ts`

**Interfaces:**
- Produces: `Params` gains `buyHome, homeAge, homePrice, downPct, homeRate, homeTerm, homeAppreciation, homeUpkeep, retire, retirementAge, retirementSpending`; `DEFAULT_PARAMS` gains the spec defaults; `HOME_FIELDS: FieldDef[]` (7 entries) and `RETIREMENT_FIELDS: FieldDef[]` (2 entries) exported from `fields.ts`.

- [ ] **Step 1: Write the failing test**

Append to `src/lib/fields.test.ts`:

```ts
import { HOME_FIELDS, RETIREMENT_FIELDS } from './fields';

describe('home and retirement fields', () => {
  it('defines every home and retirement field within engine bounds', () => {
    expect(HOME_FIELDS.map((f) => f.key)).toEqual([
      'homeAge', 'homePrice', 'downPct', 'homeRate', 'homeTerm', 'homeAppreciation', 'homeUpkeep',
    ]);
    expect(RETIREMENT_FIELDS.map((f) => f.key)).toEqual(['retirementAge', 'retirementSpending']);
    for (const f of [...HOME_FIELDS, ...RETIREMENT_FIELDS]) {
      expect(f.min).toBeLessThan(f.max);
      expect(f.step).toBeGreaterThan(0);
    }
  });

  it('snaps values to home and retirement steps', () => {
    expect(normalizeFieldValue(30.4, HOME_FIELDS[0])).toBe(30);
    expect(normalizeFieldValue(6.55, HOME_FIELDS[3])).toBe(6.5);
    expect(normalizeFieldValue(1.53, HOME_FIELDS[6])).toBe(1.5);
    expect(normalizeFieldValue(66.4, RETIREMENT_FIELDS[0])).toBe(66);
  });

  it('keeps the spec defaults within bounds', () => {
    expect(normalizeFieldValue(DEFAULT_PARAMS.homePrice, HOME_FIELDS[1])).toBe(450_000);
    expect(normalizeFieldValue(DEFAULT_PARAMS.homeRate, HOME_FIELDS[3])).toBe(6.5);
    expect(normalizeFieldValue(DEFAULT_PARAMS.homeUpkeep, HOME_FIELDS[6])).toBe(1.5);
    expect(normalizeFieldValue(DEFAULT_PARAMS.retirementSpending, RETIREMENT_FIELDS[1])).toBe(60_000);
  });
});
```

Update the import line at the top of `src/lib/fields.test.ts` to include `DEFAULT_PARAMS` and the new field arrays.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/fields.test.ts`
Expected: FAIL — `HOME_FIELDS is not defined` / missing `DEFAULT_PARAMS.homePrice`.

- [ ] **Step 3: Write minimal implementation**

In `src/lib/types.ts`, extend `Params`:

```ts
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
  buyHome: boolean;
  homeAge: number;
  homePrice: number;
  downPct: number;
  homeRate: number;
  homeTerm: number;
  homeAppreciation: number;
  homeUpkeep: number;
  retire: boolean;
  retirementAge: number;
  retirementSpending: number;
}
```

Extend `DEFAULT_PARAMS`:

```ts
export const DEFAULT_PARAMS: Params = {
  currentAge: 25,
  endAge: 60,
  initialBalance: 200000,
  annualSaving: 0,
  annualSpending: 0,
  expectedReturn: 7,
  volatility: 15,
  inflation: 2.5,
  simCount: 10000,
  seed: 42,
  display: 'nominal',
  showPaths: true,
  buyHome: false,
  homeAge: 30,
  homePrice: 450000,
  downPct: 20,
  homeRate: 6.5,
  homeTerm: 30,
  homeAppreciation: 3,
  homeUpkeep: 1.5,
  retire: false,
  retirementAge: 65,
  retirementSpending: 60000,
};
```

In `src/lib/fields.ts`, after `MARKET_FIELDS`, add:

```ts
export const HOME_FIELDS: FieldDef[] = [
  { key: 'homeAge', label: 'Buy at', min: 1, max: 120, step: 1, kind: 'age' },
  { key: 'homePrice', label: 'Home price', min: 0, max: 10_000_000, step: 1000, kind: 'money' },
  { key: 'downPct', label: 'Down payment', min: 0, max: 100, step: 1, kind: 'pct' },
  { key: 'homeRate', label: 'Interest rate', min: 0, max: 20, step: 0.25, kind: 'pct' },
  { key: 'homeTerm', label: 'Loan term', min: 1, max: 40, step: 1, kind: 'count' },
  { key: 'homeAppreciation', label: 'Appreciation', min: -5, max: 15, step: 0.5, kind: 'pct' },
  { key: 'homeUpkeep', label: 'Upkeep', min: 0, max: 10, step: 0.1, kind: 'pct' },
];

export const RETIREMENT_FIELDS: FieldDef[] = [
  { key: 'retirementAge', label: 'Retire at', min: 1, max: 120, step: 1, kind: 'age' },
  { key: 'retirementSpending', label: 'Spend each year after', min: 0, max: 1_000_000, step: 1000, kind: 'money' },
];
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/fields.test.ts`
Expected: PASS

- [ ] **Step 5: Run the full suite to check for regressions**

Run: `npm test`
Expected: all pass — `DEFAULT_PARAMS`/`Params` additions are additive; existing tests construct `Params` via spread so they keep compiling.

- [ ] **Step 6: Commit**

```bash
git add src/lib/types.ts src/lib/fields.ts src/lib/fields.test.ts
git commit -m "feat: add home and retirement params with field defs"
```

---

### Task 2: Home math module (payment, amortization, appreciation)

**Files:**
- Create: `src/lib/home.ts`
- Test: `src/lib/home.test.ts`

**Interfaces:**
- Consumes: `EngineParams` from `src/lib/simulate.ts` (type-only import).
- Produces:
  - `export interface HomeSchedule { homeValue: number[]; remainingLoan: number[] }`
  - `export function annualHomePayment(p: EngineParams): number` — constant nominal annual payment, `12 × PMT(principal, monthlyRate, termMonths)`.
  - `export function homeSchedule(p: EngineParams, steps: number): HomeSchedule` — one entry per step `t ∈ [0, steps)`; `homeValue[t] = price × (1 + appr)^(t − purchaseStep)` and `remainingLoan[t]` = amortized balance (closed form) when the home is active, both `0` before purchase; `{ homeValue: [], remainingLoan: [] }` when off or `homeAge > endAge`.

- [ ] **Step 1: Write the failing test**

Create `src/lib/home.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { annualHomePayment, homeSchedule } from './home';
import type { EngineParams } from './simulate';

const base: EngineParams = {
  currentAge: 30,
  endAge: 60,
  initialBalance: 1_000_000,
  annualSaving: 0,
  annualSpending: 0,
  expectedReturn: 7,
  volatility: 15,
  simCount: 5,
  seed: 1,
};

describe('annualHomePayment', () => {
  it('matches the PMT closed form', () => {
    const p = { ...base, buyHome: true, homePrice: 450_000, downPct: 20, homeRate: 6.5, homeTerm: 30 };
    const principal = 450_000 * 0.8;
    const i = 0.065 / 12;
    const n = 360;
    const monthly = (principal * i) / (1 - Math.pow(1 + i, -n));
    expect(annualHomePayment(p)).toBeCloseTo(monthly * 12, 6);
  });

  it('handles a 0% rate as principal divided by term', () => {
    const p = { ...base, buyHome: true, homePrice: 120_000, downPct: 0, homeRate: 0, homeTerm: 30 };
    expect(annualHomePayment(p)).toBeCloseTo(120_000 / 30, 6);
  });
});

describe('homeSchedule', () => {
  it('starts with the full loan and amortizes to zero by the end of the term', () => {
    const p = {
      ...base, buyHome: true, homeAge: 30, homePrice: 450_000, downPct: 20,
      homeRate: 6.5, homeTerm: 30, homeAppreciation: 0, homeUpkeep: 1.5,
    };
    const steps = 35;
    const { homeValue, remainingLoan } = homeSchedule(p, steps);
    expect(homeValue[0]).toBeCloseTo(450_000, 6);
    expect(remainingLoan[0]).toBeCloseTo(360_000, 6);
    expect(remainingLoan[steps - 1]).toBe(0);
    expect(homeValue.every((v) => Math.abs(v - 450_000) < 1e-6)).toBe(true);
  });

  it('grows the home value by the appreciation rate', () => {
    const p = {
      ...base, buyHome: true, homeAge: 30, homePrice: 100_000, downPct: 20,
      homeRate: 0, homeTerm: 30, homeAppreciation: 3, homeUpkeep: 1.5,
    };
    const { homeValue } = homeSchedule(p, 5);
    expect(homeValue[4]).toBeCloseTo(100_000 * 1.03 ** 4, 4);
  });

  it('amortizes an already-owned home before the horizon start', () => {
    const p = {
      ...base, currentAge: 35, buyHome: true, homeAge: 30, homePrice: 450_000, downPct: 20,
      homeRate: 6.5, homeTerm: 30, homeAppreciation: 3, homeUpkeep: 1.5,
    };
    const { homeValue, remainingLoan } = homeSchedule(p, 1);
    const principal = 360_000;
    const i = 0.065 / 12;
    const m = 60;
    const monthly = annualHomePayment(p) / 12;
    const balance = principal * Math.pow(1 + i, m) - monthly * ((Math.pow(1 + i, m) - 1) / i);
    expect(remainingLoan[0]).toBeCloseTo(balance, 4);
    expect(homeValue[0]).toBeCloseTo(450_000 * 1.03 ** 5, 4);
  });

  it('is empty when the section is off or the purchase is outside the horizon', () => {
    expect(homeSchedule(base, 5)).toEqual({ homeValue: [], remainingLoan: [] });
    const p = { ...base, buyHome: true, homeAge: 70, homePrice: 450_000, downPct: 20, homeRate: 6.5, homeTerm: 30, homeAppreciation: 3, homeUpkeep: 1.5 };
    expect(homeSchedule(p, 5)).toEqual({ homeValue: [], remainingLoan: [] });
  });

  it('leaves the loan at zero for steps before a future purchase', () => {
    const p = {
      ...base, buyHome: true, homeAge: 33, homePrice: 450_000, downPct: 20,
      homeRate: 6.5, homeTerm: 30, homeAppreciation: 3, homeUpkeep: 1.5,
    };
    const { homeValue, remainingLoan } = homeSchedule(p, 4);
    expect(homeValue[0]).toBe(0);
    expect(remainingLoan[0]).toBe(0);
    expect(homeValue[3]).toBeCloseTo(450_000, 4);
    expect(remainingLoan[3]).toBeCloseTo(360_000, 4);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/home.test.ts`
Expected: FAIL — "Cannot find module './home'" / function not defined.

- [ ] **Step 3: Write minimal implementation**

Create `src/lib/home.ts`:

```ts
import type { EngineParams } from './simulate';

export interface HomeSchedule {
  homeValue: number[];
  remainingLoan: number[];
}

export function annualHomePayment(p: EngineParams): number {
  const principal = (p.homePrice ?? 0) * (1 - (p.downPct ?? 20) / 100);
  const i = (p.homeRate ?? 6.5) / 100 / 12;
  const months = Math.round((p.homeTerm ?? 30) * 12);
  const monthly =
    i === 0 ? (months > 0 ? principal / months : 0) : (principal * i) / (1 - Math.pow(1 + i, -months));
  return monthly * 12;
}

export function homeSchedule(p: EngineParams, steps: number): HomeSchedule {
  const homeValue: number[] = [];
  const remainingLoan: number[] = [];
  if (p.buyHome !== true || p.homeAge === undefined || p.homeAge > p.endAge) {
    return { homeValue, remainingLoan };
  }
  const price = p.homePrice ?? 0;
  const principal = price * (1 - (p.downPct ?? 20) / 100);
  const appr = (p.homeAppreciation ?? 3) / 100;
  const i = (p.homeRate ?? 6.5) / 100 / 12;
  const termMonths = Math.round((p.homeTerm ?? 30) * 12);
  const monthly = annualHomePayment(p) / 12;
  const purchaseStep = p.homeAge - p.currentAge;
  for (let t = 0; t < steps; t++) {
    const years = t - purchaseStep;
    if (years < 0) {
      homeValue.push(0);
      remainingLoan.push(0);
      continue;
    }
    homeValue.push(price * Math.pow(1 + appr, years));
    const months = years * 12;
    const balance =
      months >= termMonths
        ? 0
        : i === 0
          ? Math.max(0, principal - monthly * months)
          : Math.max(
              0,
              principal * Math.pow(1 + i, months) - monthly * ((Math.pow(1 + i, months) - 1) / i),
            );
    remainingLoan.push(Math.min(balance, principal));
  }
  return { homeValue, remainingLoan };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/home.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/home.ts src/lib/home.test.ts
git commit -m "feat: add home amortization and appreciation math"
```

---

### Task 3: Time-varying flows in the engine

**Files:**
- Modify: `src/lib/simulate.ts`
- Modify: `src/lib/simulate.test.ts`

**Interfaces:**
- Consumes: `annualHomePayment` from `./home`; `EngineParams` (extended with optional home/retirement fields).
- Produces:
  - `export function buildFlows(p: EngineParams, steps: number): number[]` — per-step flow: `retire` on and `age ≥ retirementAge` → `−retirementSpending`, else `annualSaving − annualSpending`; home adds one-time down payment at the purchase step, `−annualHomePayment(p)` each step while `0 ≤ yearsSincePurchase < homeTerm`, and `−currentHomeValue × homeUpkeep/100` each step from purchase on.
  - `simulate` uses `flows[t]` instead of scalar `netFlow`; validation for the new optional fields when present.

- [ ] **Step 1: Write the failing test**

Append to `src/lib/simulate.test.ts`:

```ts
import { buildFlows } from './simulate';
import { annualHomePayment } from './home';

describe('buildFlows', () => {
  const homeBase = {
    buyHome: true, homeAge: 30, homePrice: 450_000, downPct: 20,
    homeRate: 6.5, homeTerm: 30, homeAppreciation: 3, homeUpkeep: 1.5,
  };

  it('keeps saving minus spending until retirement, then switches to retirement spending', () => {
    const p = { ...base, annualSaving: 30_000, annualSpending: 10_000, retire: true, retirementAge: 35, retirementSpending: 60_000 };
    const flows = buildFlows(p, 10);
    expect(flows.slice(0, 5)).toEqual([20_000, 20_000, 20_000, 20_000, 20_000]);
    expect(flows.slice(5)).toEqual([-60_000, -60_000, -60_000, -60_000, -60_000]);
  });

  it('applies retirement spending from the start when already retired', () => {
    const p = { ...base, retire: true, retirementAge: 25, retirementSpending: 50_000 };
    expect(buildFlows(p, 3)).toEqual([-50_000, -50_000, -50_000]);
  });

  it('takes the down payment exactly once at the purchase age', () => {
    const p = { ...base, ...homeBase };
    const flows = buildFlows(p, 6); // ages 30..35
    const upkeepAt0 = 450_000 * 1.5 / 100;
    expect(flows[0]).toBeCloseTo(-(90_000 + annualHomePayment(p) + upkeepAt0), 6);
    expect(flows[1]).toBeCloseTo(-(annualHomePayment(p) + 450_000 * 1.03 * 1.5 / 100), 6);
    expect(flows[0]).not.toBeCloseTo(flows[1], 0);
  });

  it('applies no down payment for an already-owned home, only payment and upkeep', () => {
    const p = { ...base, currentAge: 35, ...homeBase };
    const flows = buildFlows(p, 2);
    expect(flows[0]).toBeCloseTo(-(annualHomePayment(p) + 450_000 * 1.03 ** 5 * 1.5 / 100), 6);
  });

  it('keeps paying upkeep after the loan is paid off', () => {
    const p = { ...base, ...homeBase, homeTerm: 5 };
    const flows = buildFlows(p, 8);
    expect(flows[6]).toBeCloseTo(-(450_000 * 1.03 ** 6 * 1.5 / 100), 6);
  });

  it('ignores the home when the purchase is outside the horizon', () => {
    const p = { ...base, ...homeBase, homeAge: 70 };
    expect(buildFlows(p, 5)).toEqual([0, 0, 0, 0, 0]);
  });
});

describe('simulate with home and retirement', () => {
  it('is deterministic with both sections enabled', () => {
    const p = { ...base, buyHome: true, homeAge: 30, homePrice: 450_000, downPct: 20, homeRate: 6.5, homeTerm: 30, homeAppreciation: 3, homeUpkeep: 1.5, retire: true, retirementAge: 40, retirementSpending: 50_000, expectedReturn: 7, volatility: 15 };
    expect(simulate(p).data).toEqual(simulate(p).data);
  });

  it('applies flows exactly when return and volatility are zero', () => {
    const p = { ...base, annualSaving: 100, annualSpending: 0, retire: true, retirementAge: 33, retirementSpending: 50, expectedReturn: 0, volatility: 0 };
    const res = simulate(p);
    const first = Array.from(res.data.slice(0, res.steps));
    expect(first).toEqual([1000, 1100, 1200, 1150, 1100, 1050]);
  });

  it('rejects invalid home and retirement params', () => {
    expect(() => simulate({ ...base, buyHome: true, homeRate: -1 })).toThrow(/homeRate/);
    expect(() => simulate({ ...base, buyHome: true, homeTerm: 0 })).toThrow(/homeTerm/);
    expect(() => simulate({ ...base, buyHome: true, downPct: 101 })).toThrow(/downPct/);
    expect(() => simulate({ ...base, retire: true, retirementSpending: -1 })).toThrow(/retirementSpending/);
    expect(() => simulate({ ...base, retire: true, retirementAge: 60.5 })).toThrow(/integer/);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/simulate.test.ts`
Expected: FAIL — `buildFlows is not defined`.

- [ ] **Step 3: Write minimal implementation**

In `src/lib/simulate.ts`:

1. Extend `EngineParams` (all optional):

```ts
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
  buyHome?: boolean;
  homeAge?: number;
  homePrice?: number;
  downPct?: number;
  homeRate?: number;
  homeTerm?: number;
  homeAppreciation?: number;
  homeUpkeep?: number;
  retire?: boolean;
  retirementAge?: number;
  retirementSpending?: number;
}
```

2. Add the import and `buildFlows` above `simulate`:

```ts
import { annualHomePayment } from './home';

export function buildFlows(p: EngineParams, steps: number): number[] {
  const flows = new Array<number>(steps);
  for (let t = 0; t < steps; t++) {
    const age = p.currentAge + t;
    const retired = p.retire === true && p.retirementAge !== undefined && age >= p.retirementAge;
    let flow = retired ? -(p.retirementSpending ?? 0) : p.annualSaving - p.annualSpending;
    if (p.buyHome === true && p.homeAge !== undefined && age >= p.homeAge) {
      const purchaseStep = p.homeAge - p.currentAge;
      const yearsSincePurchase = t - purchaseStep;
      if (yearsSincePurchase === 0) {
        flow -= ((p.homePrice ?? 0) * (p.downPct ?? 20)) / 100;
      }
      if (yearsSincePurchase >= 0 && yearsSincePurchase < (p.homeTerm ?? 30)) {
        flow -= annualHomePayment(p);
      }
      if (yearsSincePurchase >= 0) {
        const value = (p.homePrice ?? 0) * Math.pow(1 + (p.homeAppreciation ?? 3) / 100, yearsSincePurchase);
        flow -= (value * (p.homeUpkeep ?? 1.5)) / 100;
      }
    }
    flows[t] = flow;
  }
  return flows;
}
```

3. Change `simulate` to use flows and validate the new fields:

```ts
export function simulate(p: EngineParams): EngineResult {
  const steps = p.endAge - p.currentAge + 1;
  assertEngineParams(p, steps);
  const flows = buildFlows(p, steps);
  const random = createGaussian(p.seed);
  const mu = Math.log(1 + p.expectedReturn / 100) - (p.volatility / 100) ** 2 / 2;
  const sigma = p.volatility / 100;
  const data = new Float64Array(p.simCount * steps);
  for (let s = 0; s < p.simCount; s++) {
    let balance = p.initialBalance;
    data[s * steps] = balance;
    for (let t = 1; t < steps; t++) {
      balance = Math.max(0, balance + flows[t]);
      balance = Math.max(0, balance * Math.exp(mu + sigma * random()));
      data[s * steps + t] = balance;
    }
  }
  const sampleStride = Math.max(1, Math.floor(p.simCount / SAMPLE_PATHS));
  return { data, simCount: p.simCount, steps, sampleStride };
}
```

4. Extend `assertEngineParams` (append before the closing brace of the existing finiteness check):

```ts
  if (p.buyHome === true) {
    if (!Number.isInteger(p.homeAge) || p.homeAge! < MIN_CURRENT_AGE || p.homeAge! > MAX_AGE) {
      throw new Error(`homeAge must be an integer within ${MIN_CURRENT_AGE}–${MAX_AGE}`);
    }
    if (!Number.isFinite(p.homePrice) || p.homePrice! < 0) {
      throw new Error('homePrice must be finite and non-negative');
    }
    if (!Number.isFinite(p.downPct) || p.downPct! < 0 || p.downPct! > 100) {
      throw new Error('downPct must be between 0 and 100');
    }
    if (!Number.isFinite(p.homeRate) || p.homeRate! < 0) {
      throw new Error('homeRate must be finite and non-negative');
    }
    if (!Number.isInteger(p.homeTerm) || p.homeTerm! < 1 || p.homeTerm! > 40) {
      throw new Error('homeTerm must be an integer between 1 and 40');
    }
    if (!Number.isFinite(p.homeAppreciation) || p.homeAppreciation! <= -100) {
      throw new Error('homeAppreciation must be finite and above -100');
    }
    if (!Number.isFinite(p.homeUpkeep) || p.homeUpkeep! < 0) {
      throw new Error('homeUpkeep must be finite and non-negative');
    }
  }
  if (p.retire === true) {
    if (!Number.isInteger(p.retirementAge) || p.retirementAge! < MIN_CURRENT_AGE || p.retirementAge! > MAX_AGE) {
      throw new Error(`retirementAge must be an integer within ${MIN_CURRENT_AGE}–${MAX_AGE}`);
    }
    if (!Number.isFinite(p.retirementSpending) || p.retirementSpending! < 0) {
      throw new Error('retirementSpending must be finite and non-negative');
    }
  }
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/simulate.test.ts`
Expected: PASS

- [ ] **Step 5: Run the full suite to check for regressions**

Run: `npm test`
Expected: all pass — existing engine tests use `EngineParams` without the new fields (optional), and flows default to the old scalar behavior when sections are off.

- [ ] **Step 6: Commit**

```bash
git add src/lib/simulate.ts src/lib/simulate.test.ts
git commit -m "feat: support time-varying flows for retirement and home in the engine"
```

---

### Task 4: Net-worth bands and run-out in summarize

**Files:**
- Modify: `src/lib/percentiles.ts`
- Modify: `src/lib/percentiles.test.ts`

**Interfaces:**
- Consumes: nothing new.
- Produces: `summarize(data: Float64Array, simCount: number, steps: number, ages: number[], equity?: number[]): { bands: BandPoint[]; summary: Summary }` — bands and summary percentiles computed on `netWorth = data[s·steps+t] + equity[t]` (equity absent → today's behavior); run-out = a path counts if `∃ t ≥ 1: netWorth ≤ 0`.

- [ ] **Step 1: Write the failing test**

Append to `src/lib/percentiles.test.ts`:

```ts
describe('summarize with home equity', () => {
  it('shifts bands by equity at every age', () => {
    const d = new Float64Array([
      100, 200,
      300, 400,
      500, 600,
    ]);
    const { bands } = summarize(d, 3, 2, [30, 31], [0, 50]);
    expect(bands[0].p50).toBe(300);
    expect(bands[1].p50).toBe(450);
    expect(bands[1].p95).toBe(650);
  });

  it('does not count a zero portfolio as run-out while equity is positive', () => {
    const d = new Float64Array([100, 0, 100, 0]);
    const { summary } = summarize(d, 2, 2, [30, 31], [10, 10]);
    expect(summary.runOutProbability).toBe(0);
  });

  it('counts net worth at or below zero as run-out', () => {
    const d = new Float64Array([100, 0, 100, 0]);
    const { summary } = summarize(d, 2, 2, [30, 31], [10, -5]);
    expect(summary.runOutProbability).toBe(0.5);
  });

  it('keeps the zero-portfolio rule without equity', () => {
    const d = new Float64Array([100, 0, 100, 5]);
    const { summary } = summarize(d, 2, 2, [30, 31]);
    expect(summary.runOutProbability).toBe(0.5);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/percentiles.test.ts`
Expected: FAIL — equity argument has no effect yet (bands unshifted, run-out still `=== 0`).

- [ ] **Step 3: Write minimal implementation**

In `src/lib/percentiles.ts`, change the `summarize` signature and body:

```ts
export function summarize(
  data: Float64Array,
  simCount: number,
  steps: number,
  ages: number[],
  equity?: number[],
): { bands: BandPoint[]; summary: Summary } {
  if (!Number.isInteger(simCount) || simCount < 1) {
    throw new Error('simCount must be a positive integer');
  }
  if (!Number.isInteger(steps) || steps < 1) {
    throw new Error('steps must be a positive integer');
  }
  if (ages.length < steps) {
    throw new Error('ages must contain one entry per step');
  }
  if (data.length < simCount * steps) {
    throw new Error('data does not contain enough values for the requested dimensions');
  }
  if (equity !== undefined && equity.length < steps) {
    throw new Error('equity must contain one entry per step');
  }
  const netWorth = (s: number, t: number): number =>
    data[s * steps + t] + (equity?.[t] ?? 0);
  const column = new Float64Array(simCount);
  let ranOut = 0;
  for (let s = 0; s < simCount; s++) {
    for (let t = 1; t < steps; t++) {
      if (netWorth(s, t) <= 0) {
        ranOut++;
        break;
      }
    }
  }
  const bands: BandPoint[] = [];
  for (let t = 0; t < steps; t++) {
    for (let s = 0; s < simCount; s++) {
      const value = data[s * steps + t];
      if (!Number.isFinite(value)) throw new Error('data must contain only finite values');
      column[s] = netWorth(s, t);
    }
    const point = { age: ages[t] } as BandPoint;
    for (const key of BAND_KEYS) {
      point[key] = selectK(column, nearestRankIndex(PCTS[key], simCount));
    }
    bands.push(point);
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

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/percentiles.test.ts`
Expected: PASS — all pre-existing percentile tests still pass (equity absent path unchanged: portfolio is floored ≥ 0 so `≤ 0` ≡ `=== 0`).

- [ ] **Step 5: Commit**

```bash
git add src/lib/percentiles.ts src/lib/percentiles.test.ts
git commit -m "feat: net-worth bands and run-out via deterministic home equity"
```

---

### Task 5: Hook wiring and result type

**Files:**
- Modify: `src/lib/types.ts`
- Modify: `src/hooks/useSimulation.ts`
- Modify: `src/hooks/useSimulation.test.ts`

**Interfaces:**
- Consumes: `homeSchedule` from `./home`; `summarize(data, simCount, steps, ages, equity)`.
- Produces: `SimulationResult` gains `homeValue: number[]` and `remainingLoan: number[]` (empty when the home section is off); `samplePaths` become net-worth paths (`portfolio + equity` per age); `engineParams` memo depends on the 9 existing fields plus `buyHome, homeAge, homePrice, downPct, homeRate, homeTerm, homeAppreciation, homeUpkeep, retire, retirementAge, retirementSpending`.

- [ ] **Step 1: Write the failing test**

Append to `src/hooks/useSimulation.test.ts`:

```ts
import { homeSchedule } from '../lib/home';

const HOME_PARAMS = {
  ...DEFAULT_PARAMS,
  currentAge: 30,
  endAge: 40,
  buyHome: true,
  homeAge: 30,
  homePrice: 450_000,
  downPct: 20,
  homeRate: 6.5,
  homeTerm: 30,
  homeAppreciation: 3,
  homeUpkeep: 1.5,
};

describe('useSimulation with home', () => {
  it('carries the home schedule and net-worth bands', async () => {
    const { result } = renderHook((p) => useSimulation(p, 10), {
      initialProps: HOME_PARAMS,
    });
    await waitFor(() => expect(result.current.result).toBeDefined());
    const r = result.current.result!;
    expect(r.homeValue).toHaveLength(11);
    expect(r.homeValue[0]).toBeCloseTo(450_000, 4);
    expect(r.remainingLoan[0]).toBeCloseTo(360_000, 4);
    const equity0 = 450_000 - 360_000;
    expect(r.bands[0].p50).toBeCloseTo(DEFAULT_PARAMS.initialBalance + equity0, 4);
    expect(r.samplePaths[0][0]).toBeCloseTo(DEFAULT_PARAMS.initialBalance + equity0, 4);
  });

  it('recomputes when a home param changes', async () => {
    const { result, rerender } = renderHook((p) => useSimulation(p, 10), {
      initialProps: HOME_PARAMS,
    });
    await waitFor(() => expect(result.current.result).toBeDefined());
    rerender({ ...HOME_PARAMS, homePrice: 500_000 });
    await waitFor(() => expect(result.current.result!.homeValue[0]).toBeCloseTo(500_000, 4));
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/hooks/useSimulation.test.ts`
Expected: FAIL — `result.homeValue is undefined` / bands not shifted.

- [ ] **Step 3: Write minimal implementation**

In `src/lib/types.ts`, extend `SimulationResult`:

```ts
export interface SimulationResult {
  ages: number[];
  bands: BandPoint[];
  summary: Summary;
  samplePaths: number[][];
  homeValue: number[];
  remainingLoan: number[];
}
```

In `src/hooks/useSimulation.ts`:

1. Import `homeSchedule` and extend the `engineParams` memo (add the new fields to the object and the dependency array):

```ts
import { homeSchedule } from '../lib/home';
```

```ts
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
      buyHome: params.buyHome,
      homeAge: params.homeAge,
      homePrice: params.homePrice,
      downPct: params.downPct,
      homeRate: params.homeRate,
      homeTerm: params.homeTerm,
      homeAppreciation: params.homeAppreciation,
      homeUpkeep: params.homeUpkeep,
      retire: params.retire,
      retirementAge: params.retirementAge,
      retirementSpending: params.retirementSpending,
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
      params.buyHome,
      params.homeAge,
      params.homePrice,
      params.downPct,
      params.homeRate,
      params.homeTerm,
      params.homeAppreciation,
      params.homeUpkeep,
      params.retire,
      params.retirementAge,
      params.retirementSpending,
    ],
  );
```

2. Update the timer callback:

```ts
    timer.current = window.setTimeout(() => {
      try {
        const res = simulate(engineParams);
        const ages: number[] = [];
        for (let a = engineParams.currentAge; a <= engineParams.endAge; a++) ages.push(a);
        const { homeValue, remainingLoan } = homeSchedule(engineParams, res.steps);
        const equity =
          homeValue.length > 0 ? homeValue.map((v, i) => v - remainingLoan[i]) : undefined;
        const { bands, summary } = summarize(res.data, res.simCount, res.steps, ages, equity);
        const samplePaths = extractSamplePaths(res).map((row) =>
          row.map((v, t) => v + (equity?.[t] ?? 0)),
        );
        setState({
          result: {
            ages,
            bands,
            summary,
            samplePaths,
            homeValue,
            remainingLoan,
          },
          error: null,
          pending: false,
        });
      } catch {
        setState({
          result: undefined,
          error: 'Unable to calculate this forecast',
          pending: false,
        });
      }
    }, debounceMs);
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/hooks/useSimulation.test.ts`
Expected: PASS — existing hook tests (display-only no-recompute, inflation no-recompute, seed change) still pass.

- [ ] **Step 5: Run the full suite to check for regressions**

Run: `npm test`
Expected: all pass.

- [ ] **Step 6: Commit**

```bash
git add src/lib/types.ts src/hooks/useSimulation.ts src/hooks/useSimulation.test.ts
git commit -m "feat: wire home schedule into the simulation hook"
```

---

### Task 6: URL codec for the new params

**Files:**
- Modify: `src/lib/url.ts`
- Modify: `src/lib/url.test.ts`

**Interfaces:**
- Consumes: `HOME_FIELDS`, `RETIREMENT_FIELDS` from `./fields`.
- Produces: `parseParams`/`serializeParams` handle the 11 new params with keys `home, hage, hprice, hdown, hrate, hterm, happr, hupk, retire, retage, retspend`; toggles parse `'true'`/`'false'` exactly like `showPaths`.

- [ ] **Step 1: Write the failing test**

Append to `src/lib/url.test.ts`:

```ts
describe('home and retirement codec', () => {
  it('round-trips home and retirement params', () => {
    const p: Params = {
      ...DEFAULT_PARAMS,
      buyHome: true,
      homeAge: 33,
      homePrice: 500_000,
      downPct: 15,
      homeRate: 6.25,
      homeTerm: 15,
      homeAppreciation: 4,
      homeUpkeep: 2,
      retire: true,
      retirementAge: 62,
      retirementSpending: 70_000,
    };
    expect(parseParams(serializeParams(p))).toEqual(p);
  });

  it('clamps and snaps new fields and parses toggles leniently', () => {
    const p = parseParams(
      '?home=true&hprice=1e12&hdown=150&happr=-50&hupk=99&retire=maybe&retage=999&retspend=2e7',
      DEFAULT_PARAMS,
    );
    expect(p.buyHome).toBe(true);
    expect(p.homePrice).toBe(10_000_000);
    expect(p.downPct).toBe(100);
    expect(p.homeAppreciation).toBe(-5);
    expect(p.homeUpkeep).toBe(10);
    expect(p.retire).toBe(false);
    expect(p.retirementAge).toBe(120);
    expect(p.retirementSpending).toBe(1_000_000);
  });

  it('defaults the toggles to off when absent', () => {
    expect(parseParams('', DEFAULT_PARAMS).buyHome).toBe(false);
    expect(parseParams('', DEFAULT_PARAMS).retire).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/url.test.ts`
Expected: FAIL — new keys ignored / not serialized.

- [ ] **Step 3: Write minimal implementation**

In `src/lib/url.ts`:

1. Extend the import:

```ts
import {
  HOME_FIELDS,
  MARKET_FIELDS,
  normalizeFieldValue,
  PLAN_FIELDS,
  RETIREMENT_FIELDS,
  SEED_FIELD,
  SIM_FIELD,
  type FieldDef,
} from './fields';
```

2. Extend `FIELDS`:

```ts
const FIELDS: Record<string, FieldDef> = Object.fromEntries(
  [...PLAN_FIELDS, ...MARKET_FIELDS, SIM_FIELD, SEED_FIELD, ...HOME_FIELDS, ...RETIREMENT_FIELDS].map(
    (f) => [f.key, f],
  ),
);
```

3. Extend `KEY`:

```ts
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
  buyHome: 'home',
  homeAge: 'hage',
  homePrice: 'hprice',
  downPct: 'hdown',
  homeRate: 'hrate',
  homeTerm: 'hterm',
  homeAppreciation: 'happr',
  homeUpkeep: 'hupk',
  retire: 'retire',
  retirementAge: 'retage',
  retirementSpending: 'retspend',
};
```

4. Extend `parseParams` (add a `flag` helper and the new entries):

```ts
  const flag = (k: 'buyHome' | 'retire'): boolean => {
    const raw = q.get(KEY[k]);
    return raw === 'true' ? true : raw === 'false' ? false : fallback[k];
  };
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
    buyHome: flag('buyHome'),
    homeAge: num('homeAge'),
    homePrice: num('homePrice'),
    downPct: num('downPct'),
    homeRate: num('homeRate'),
    homeTerm: num('homeTerm'),
    homeAppreciation: num('homeAppreciation'),
    homeUpkeep: num('homeUpkeep'),
    retire: flag('retire'),
    retirementAge: num('retirementAge'),
    retirementSpending: num('retirementSpending'),
  };
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/url.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/url.ts src/lib/url.test.ts
git commit -m "feat: serialize home and retirement params in the URL"
```

---

### Task 7: Control panel sections with toggles

**Files:**
- Modify: `src/components/ControlPanel.tsx`
- Modify: `src/components/ControlPanel.test.tsx`

**Interfaces:**
- Consumes: `HOME_FIELDS`, `RETIREMENT_FIELDS`; `params` and `onChange` (existing props).
- Produces: Sections "Home" and "Retirement" between Market and Simulation; each renders a checkbox toggle in the header and its `ParamRow`s only while enabled. Toggles emit `{ buyHome: boolean }` / `{ retire: boolean }` patches.

- [ ] **Step 1: Write the failing test**

Append to `src/components/ControlPanel.test.tsx`:

```tsx
describe('home and retirement sections', () => {
  it('shows off toggles and hides their fields by default', () => {
    render(<ControlPanel params={DEFAULT_PARAMS} onChange={() => {}} />);
    expect(screen.getByLabelText('Own a home')).not.toBeChecked();
    expect(screen.getByLabelText('Retire')).not.toBeChecked();
    expect(screen.queryByLabelText('Home price slider')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Retire at slider')).not.toBeInTheDocument();
  });

  it('reveals fields when toggled on and emits patches', () => {
    const onChange = vi.fn();
    const { rerender } = render(<ControlPanel params={DEFAULT_PARAMS} onChange={onChange} />);
    fireEvent.click(screen.getByLabelText('Own a home'));
    expect(onChange).toHaveBeenCalledWith({ buyHome: true });
    rerender(<ControlPanel params={{ ...DEFAULT_PARAMS, buyHome: true }} onChange={onChange} />);
    expect(screen.getByLabelText('Home price slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Interest rate slider')).toBeInTheDocument();
    expect(screen.queryByLabelText('Retire at slider')).not.toBeInTheDocument();
  });

  it('reveals retirement fields when toggled on', () => {
    const { rerender } = render(<ControlPanel params={DEFAULT_PARAMS} onChange={() => {}} />);
    fireEvent.click(screen.getByLabelText('Retire'));
    rerender(<ControlPanel params={{ ...DEFAULT_PARAMS, retire: true }} onChange={() => {}} />);
    expect(screen.getByLabelText('Retire at slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Spend each year after slider')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/ControlPanel.test.tsx`
Expected: FAIL — no "Own a home" label present.

- [ ] **Step 3: Write minimal implementation**

In `src/components/ControlPanel.tsx`:

1. Update the imports and `Section` to accept an `action`:

```tsx
import { HOME_FIELDS, MARKET_FIELDS, PLAN_FIELDS, RETIREMENT_FIELDS, SIM_FIELD, type FieldDef } from '../lib/fields';

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="border-t border-hairline pt-4 first:border-t-0 first:pt-0">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Toggle({ checked, label, onChange }: { checked: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-muted">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-3.5 w-3.5 accent-accent"
      />
      {label}
    </label>
  );
}
```

2. Render the new sections:

```tsx
  return (
    <div className="space-y-4 pb-1">
      <Section title="Plan">{PLAN_FIELDS.map(row)}</Section>
      <Section title="Market">{MARKET_FIELDS.map(row)}</Section>
      <Section
        title="Home"
        action={<Toggle checked={params.buyHome} label="Own a home" onChange={(v) => onChange({ buyHome: v })} />}
      >
        {params.buyHome && HOME_FIELDS.map(row)}
      </Section>
      <Section
        title="Retirement"
        action={<Toggle checked={params.retire} label="Retire" onChange={(v) => onChange({ retire: v })} />}
      >
        {params.retire && RETIREMENT_FIELDS.map(row)}
      </Section>
      <Section title="Simulation">{row(SIM_FIELD)}</Section>
    </div>
  );
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/components/ControlPanel.test.tsx`
Expected: PASS — the existing test asserting "sliders for every field" only checks the original fields, so it still passes.

- [ ] **Step 5: Run the full suite to check for regressions**

Run: `npm test`
Expected: all pass.

- [ ] **Step 6: Commit**

```bash
git add src/components/ControlPanel.tsx src/components/ControlPanel.test.tsx
git commit -m "feat: add optional home and retirement control sections"
```

---

### Task 8: Notes table home column and narrative

**Files:**
- Modify: `src/components/Notes.tsx`
- Modify: `src/components/Notes.test.tsx`
- Modify: `src/lib/notes.ts`
- Modify: `src/lib/notes.test.ts`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: `SimulationResult.homeValue`; `Params` for narrative.
- Produces: `NotesRow` becomes `{ age: number; netWorth: string; homeValue?: string }`; `Notes` renders a "Home value" column when any row has `homeValue`; `buildNarrative` gains optional `buyHome/homeAge/homePrice/homeTerm/retire/retirementAge` inputs and appends sentences.

- [ ] **Step 1: Write the failing test**

Append to `src/lib/notes.test.ts`:

```ts
describe('buildNarrative with home and retirement', () => {
  it('describes buying a home when enabled', () => {
    const text = buildNarrative({
      currentAge: 25,
      initialBalance: 200_000,
      annualSaving: 0,
      annualSpending: 0,
      buyHome: true,
      homeAge: 30,
      homePrice: 450_000,
      homeTerm: 30,
    });
    expect(text).toContain('You buy a $450K home at 30 with a 30-year loan.');
  });

  it('describes retirement when enabled', () => {
    const text = buildNarrative({
      currentAge: 25,
      initialBalance: 200_000,
      annualSaving: 0,
      annualSpending: 0,
      retire: true,
      retirementAge: 65,
    });
    expect(text).toContain('You retire at 65.');
  });
});
```

Append to `src/components/Notes.test.tsx`:

```tsx
describe('Notes home value column', () => {
  it('shows the home value column when any row carries one', () => {
    render(
      <Notes
        rows={[
          { age: 30, netWorth: '$1M', homeValue: '$450K' },
          { age: 31, netWorth: '$1.1M', homeValue: '$465K' },
        ]}
      />,
    );
    expect(screen.getByRole('columnheader', { name: 'Home value' })).toBeInTheDocument();
    expect(screen.getByText('$450K')).toBeInTheDocument();
  });

  it('omits the home value column when no row carries one', () => {
    render(<Notes rows={[{ age: 30, netWorth: '$1M' }]} />);
    expect(screen.queryByRole('columnheader', { name: 'Home value' })).not.toBeInTheDocument();
  });
});
```

Update the existing `Notes.test.tsx` tests to the new row shape (`median` → `netWorth`).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/notes.test.ts src/components/Notes.test.tsx`
Expected: FAIL — narrative lacks the sentences; `netWorth` not in `NotesRow`.

- [ ] **Step 3: Write minimal implementation**

In `src/lib/notes.ts`:

```ts
export interface NarrativeInput {
  currentAge: number;
  initialBalance: number;
  annualSaving: number;
  annualSpending: number;
  buyHome?: boolean;
  homeAge?: number;
  homePrice?: number;
  homeTerm?: number;
  retire?: boolean;
  retirementAge?: number;
}

export function buildNarrative({
  currentAge,
  initialBalance,
  annualSaving,
  annualSpending,
  buyHome,
  homeAge,
  homePrice,
  homeTerm,
  retire,
  retirementAge,
}: NarrativeInput): string {
  const start = `You are ${currentAge} years old. You have ${formatMoney(initialBalance)}.`;
  const net = annualSaving - annualSpending;
  const flow =
    net > 0
      ? ` You save ${formatMoney(net)} each year.`
      : net < 0
        ? ` You spend ${formatMoney(-net)} each year.`
        : ` You don't save or spend each year.`;
  const home =
    buyHome && homePrice !== undefined && homeAge !== undefined
      ? ` You buy a ${formatMoney(homePrice)} home at ${homeAge}${homeTerm !== undefined ? ` with a ${homeTerm}-year loan` : ''}.`
      : '';
  const retirement = retire && retirementAge !== undefined ? ` You retire at ${retirementAge}.` : '';
  return `${start}${flow}${home}${retirement}`;
}
```

In `src/components/Notes.tsx`:

```tsx
export interface NotesRow {
  age: number;
  netWorth: string;
  homeValue?: string;
}
```

```tsx
export default function Notes({ narrative, rows }: NotesProps) {
  const showHome = rows.some((row) => row.homeValue !== undefined);
  return (
    <section aria-label="Forecast notes" className="rounded-[18px] border border-hairline bg-card p-5 shadow-card">
      <h2 id="projection-heading" className="text-[16px] font-semibold tracking-[-0.02em] text-ink">
        Net worth by age
      </h2>
      {narrative && <p className="mt-3 text-[12.5px] leading-relaxed text-muted">{narrative}</p>}
      <div className="no-scrollbar mt-3 max-h-[252px] overflow-y-auto rounded-xl border border-hairline bg-white">
        <table
          aria-label="Net worth by age"
          className="w-full border-collapse text-right text-[11.5px] text-muted"
        >
          <thead>
            <tr className="border-b border-hairline text-left text-[10px] uppercase tracking-[0.08em] text-faint">
              <th scope="col" className="sticky top-0 bg-white py-1.5 pl-3 pr-3">
                Age
              </th>
              <th scope="col" className="sticky top-0 bg-white py-1.5 pl-3 pr-3 text-right">
                Net worth
              </th>
              {showHome && (
                <th scope="col" className="sticky top-0 bg-white py-1.5 pl-3 pr-3 text-right">
                  Home value
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.age} className="border-b border-hairline/70 last:border-0">
                <th scope="row" className="py-1 pl-3 pr-3 text-left font-medium text-ink">
                  {row.age}
                </th>
                <td className="py-1 pl-3 pr-3 tnum">{row.netWorth}</td>
                {showHome && <td className="py-1 pl-3 pr-3 tnum">{row.homeValue ?? '—'}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
```

In `src/App.tsx`, update `noteRows` and the narrative call:

```tsx
  const narrative = buildNarrative({
    currentAge: params.currentAge,
    initialBalance: params.initialBalance,
    annualSaving: params.annualSaving,
    annualSpending: params.annualSpending,
    buyHome: params.buyHome,
    homeAge: params.homeAge,
    homePrice: params.homePrice,
    homeTerm: params.homeTerm,
    retire: params.retire,
    retirementAge: params.retirementAge,
  });
  const noteRows: NotesRow[] = result
    ? result.bands.map((band, i) => ({
        age: band.age,
        netWorth: formatMoney(
          toUnit([band.p50], [inflationFactors[i] ?? 1], params.display)[0],
        ),
        homeValue:
          result.homeValue.length > 0
            ? formatMoney(
                toUnit([result.homeValue[i]], [inflationFactors[i] ?? 1], params.display)[0],
              )
            : undefined,
      }))
    : [];
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/notes.test.ts src/components/Notes.test.tsx`
Expected: PASS

- [ ] **Step 5: Run the full suite to check for regressions**

Run: `npm test`
Expected: all pass.

- [ ] **Step 6: Commit**

```bash
git add src/components/Notes.tsx src/components/Notes.test.tsx src/lib/notes.ts src/lib/notes.test.ts src/App.tsx
git commit -m "feat: home value column in notes and home/retirement narrative"
```

---

### Task 9: Chart retitle and reset behavior

**Files:**
- Modify: `src/components/ForecastChartCard.tsx`
- Modify: `src/components/ForecastChartCard.test.tsx`
- Modify: `src/App.tsx`
- Modify: `src/App.test.tsx`
- Modify: `e2e/app.spec.ts` (title assertion only)

**Interfaces:**
- Consumes: nothing new.
- Produces: chart heading "Net worth over time"; `resetPlan` restores home/retirement fields and toggles to defaults.

- [ ] **Step 1: Write the failing test**

In `src/components/ForecastChartCard.test.tsx`, change the heading assertion:

```tsx
    expect(screen.getByRole('heading', { name: 'Net worth over time' })).toBeInTheDocument();
```

Append to `src/App.test.tsx`:

```tsx
  it('reset restores home and retirement to defaults', async () => {
    render(<App />);
    fireEvent.click(await screen.findByLabelText('Own a home'));
    fireEvent.click(screen.getByLabelText('Retire'));
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    await waitFor(() => {
      const q = new URLSearchParams(window.location.search);
      expect(q.get('home')).toBe('false');
      expect(q.get('retire')).toBe('false');
      expect(q.get('hprice')).toBe('450000');
    });
  });
```

Also update the existing `App.test.tsx` heading assertion `'Portfolio value over time'` → `'Net worth over time'`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/ForecastChartCard.test.tsx src/App.test.tsx`
Expected: FAIL — heading still "Portfolio value over time"; reset keeps `home=true`.

- [ ] **Step 3: Write minimal implementation**

In `src/components/ForecastChartCard.tsx`:

```tsx
            Net worth over time
```

In `src/App.tsx`, `resetPlan`:

```ts
  const resetPlan = useCallback(() => {
    const scenario = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];
    const defaults = {
      ...scenario.values,
      ...(Object.fromEntries(
        MARKET_FIELDS.map((f) => [f.key, DEFAULT_PARAMS[f.key]]),
      ) as Partial<Params>),
      ...(Object.fromEntries(
        [...HOME_FIELDS, ...RETIREMENT_FIELDS].map((f) => [f.key, DEFAULT_PARAMS[f.key]]),
      ) as Partial<Params>),
      buyHome: DEFAULT_PARAMS.buyHome,
      retire: DEFAULT_PARAMS.retire,
      simCount: DEFAULT_PARAMS.simCount,
    };
    patch(defaults);
  }, [patch, scenarioId]);
```

Update the `App.tsx` import of `fields` to include `HOME_FIELDS` and `RETIREMENT_FIELDS`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/components/ForecastChartCard.test.tsx src/App.test.tsx`
Expected: PASS

- [ ] **Step 5: Run the full suite**

Run: `npm test`
Expected: all pass.

- [ ] **Step 6: Commit**

```bash
git add src/components/ForecastChartCard.tsx src/components/ForecastChartCard.test.tsx src/App.tsx src/App.test.tsx
git commit -m "feat: net worth chart title and reset of home/retirement sections"
```

---

### Task 10: e2e coverage and final verification

**Files:**
- Modify: `e2e/app.spec.ts`

**Interfaces:**
- Consumes: the finished app.

- [ ] **Step 1: Write the failing test**

In `e2e/app.spec.ts`, extend the first test after the scenario selection step:

```ts
  await page.getByLabel('Own a home').check();
  await expect
    .poll(() => new URL(page.url()).searchParams.get('home'))
    .toBe('true');
  await expect(page.getByRole('columnheader', { name: 'Home value' })).toBeVisible();
```

Also update the heading assertion in the same file from `'Portfolio value over time'` to `'Net worth over time'`.

- [ ] **Step 2: Run e2e to verify it fails**

Run: `npx playwright test`
Expected: FAIL — no "Own a home" control in the running app.

- [ ] **Step 3: No implementation needed — the app already supports this from Tasks 1–9; if the test fails for another reason, fix the underlying task and re-run.**

Run: `npx playwright test`
Expected: PASS (3 tests)

- [ ] **Step 4: Full verification**

Run: `npm run typecheck && npm test && npx playwright test`
Expected: typecheck clean; 88+ unit tests pass; 3 e2e tests pass.

- [ ] **Step 5: Commit**

```bash
git add e2e/app.spec.ts
git commit -m "test: cover home toggle in the e2e smoke test"
```

---

## Self-review notes

- **Spec coverage:** params/defaults (T1), home math (T2), flows/engine/validation (T3), net-worth bands + run-out (T4), hook + result type (T5), URL codec (T6), UI sections (T7), notes column + narrative (T8), chart retitle + reset (T9), e2e (T10). Edge cases (already-owned, already-retired, out-of-horizon, zero-down, negative appreciation) covered by tests in T2/T3. Out-of-scope items require no code.
- **Type consistency:** `buildFlows(p, steps)`, `homeSchedule(p, steps)`, `annualHomePayment(p)`, `summarize(..., equity?)`, `NotesRow { age, netWorth, homeValue? }` — names and signatures are used identically across tasks.
- **No placeholders:** every step has complete code and exact commands.
