import { describe, expect, it } from 'vitest';
import { buildInflationFactors, buildFlows, extractSamplePaths, simulate } from './simulate';
import { annualHomePayment, homeSchedule } from './home';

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
    expect(Array.from(res.data.slice(0, res.steps))).toEqual(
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
    expect(Array.from(res.data.slice(0, res.steps))).toEqual(Array.from({ length: res.steps }, () => 0));
  });

  it('throws when the horizon is invalid', () => {
    expect(() => simulate({ ...base, endAge: 30 })).toThrow('endAge must be > currentAge');
  });

  it('rejects non-integral dimensions before allocating simulation data', () => {
    expect(() => simulate({ ...base, endAge: 40.5 })).toThrow(/integer/);
    expect(() => simulate({ ...base, simCount: 5.5 })).toThrow(/integer/);
  });

  it('rejects horizons larger than the supported maximum', () => {
    expect(() => simulate({ ...base, endAge: 151 })).toThrow(/maximum/);
  });

  it('rejects ages outside the supported range', () => {
    expect(() => simulate({ ...base, currentAge: -1 })).toThrow(/ages/);
    expect(() => simulate({ ...base, currentAge: 121, endAge: 122 })).toThrow(/ages/);
  });

  it('supports a newborn plan from age 0 through 120', () => {
    const res = simulate({ ...base, currentAge: 0, endAge: 120 });
    expect(res.steps).toBe(121);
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

  it('nets retirement saving against retirement spending after retirement', () => {
    const p = { ...base, retire: true, retirementAge: 35, retirementSaving: 20_000, retirementSpending: 60_000 };
    const flows = buildFlows(p, 10);
    expect(flows.slice(0, 5)).toEqual([200, 200, 200, 200, 200]);
    expect(flows.slice(5)).toEqual([-40_000, -40_000, -40_000, -40_000, -40_000]);
  });

  it('takes the down payment exactly once at the purchase age', () => {
    const p = { ...base, annualSaving: 0, annualSpending: 0, ...homeBase };
    const flows = buildFlows(p, 6); // ages 30..35
    const upkeepAt0 = 450_000 * 1.5 / 100;
    expect(flows[0]).toBeCloseTo(-(90_000 + annualHomePayment(p) + upkeepAt0), 6);
    expect(flows[1]).toBeCloseTo(-(annualHomePayment(p) + 450_000 * 1.03 * 1.5 / 100), 6);
    expect(flows[0]).not.toBeCloseTo(flows[1], 0);
  });

  it('applies no down payment for an already-owned home, only payment and upkeep', () => {
    const p = { ...base, annualSaving: 0, annualSpending: 0, currentAge: 35, ...homeBase };
    const flows = buildFlows(p, 2);
    expect(flows[0]).toBeCloseTo(-(annualHomePayment(p) + 450_000 * 1.03 ** 5 * 1.5 / 100), 6);
  });

  it('keeps paying upkeep after the loan is paid off', () => {
    const p = { ...base, annualSaving: 0, annualSpending: 0, ...homeBase, homeTerm: 5 };
    const flows = buildFlows(p, 8);
    expect(flows[6]).toBeCloseTo(-(450_000 * 1.03 ** 6 * 1.5 / 100), 6);
  });

  it('ignores the home when the purchase is outside the horizon', () => {
    const p = { ...base, annualSaving: 0, annualSpending: 0, ...homeBase, homeAge: 70 };
    expect(buildFlows(p, 5)).toEqual([0, 0, 0, 0, 0]);
  });
});

describe('simulate with home and retirement', () => {
  it('is deterministic with both sections enabled', () => {
    const p = { ...base, buyHome: true, homeAge: 30, homePrice: 450_000, downPct: 20, homeRate: 6.5, homeTerm: 30, homeAppreciation: 3, homeUpkeep: 1.5, retire: true, retirementAge: 40, retirementSpending: 50_000, expectedReturn: 7, volatility: 15 };
    expect(simulate(p).data).toEqual(simulate(p).data);
  });

  it('applies flows exactly when return and volatility are zero', () => {
    const p = { ...base, endAge: 35, annualSaving: 100, annualSpending: 0, retire: true, retirementAge: 33, retirementSpending: 50, expectedReturn: 0, volatility: 0 };
    const res = simulate(p);
    const first = Array.from(res.data.slice(0, res.steps));
    expect(first).toEqual([1000, 1100, 1200, 1300, 1250, 1200]);
  });

  it('deducts the down payment from the portfolio when buying at the current age', () => {
    const p = {
      ...base, annualSaving: 0, annualSpending: 0, endAge: 35,
      initialBalance: 1_000_000, buyHome: true, homeAge: 30, homePrice: 450_000,
      downPct: 20, homeRate: 0, homeTerm: 30, homeAppreciation: 0, homeUpkeep: 0,
      expectedReturn: 0, volatility: 0,
    };
    const res = simulate(p);
    expect(res.data[0]).toBe(1_000_000);
    expect(res.data[1]).toBe(898_000);
  });

  it('rejects invalid home and retirement params', () => {
    const validHome = { buyHome: true, homeAge: 30, homePrice: 450_000, downPct: 20, homeRate: 6.5, homeTerm: 30, homeAppreciation: 3, homeUpkeep: 1.5 };
    expect(() => simulate({ ...base, ...validHome, homeRate: -1 })).toThrow(/homeRate/);
    expect(() => simulate({ ...base, ...validHome, homeTerm: 0 })).toThrow(/homeTerm/);
    expect(() => simulate({ ...base, ...validHome, downPct: 101 })).toThrow(/downPct/);
    expect(() => simulate({ ...base, retire: true, retirementAge: 40, retirementSpending: -1 })).toThrow(/retirementSpending/);
    expect(() => simulate({ ...base, retire: true, retirementAge: 40, retirementSaving: -1 })).toThrow(/retirementSaving/);
  });
});

describe('deterministic home lifecycle', () => {
  // The exact scenario from the net-worth audit: $2M start, buy a $1.5M home
  // at 35 with defaults, 0% volatility so every path is identical. Pins the
  // cash path and the decline windows caused by the mortgage and by upkeep
  // (3.5% of the home's current value) outgrowing the 7% return.
  const p = {
    currentAge: 30,
    endAge: 90,
    initialBalance: 2_000_000,
    annualSaving: 0,
    annualSpending: 0,
    expectedReturn: 7,
    volatility: 0,
    simCount: 5,
    seed: 42,
    buyHome: true,
    homeAge: 35,
    homePrice: 1_500_000,
    downPct: 20,
    homeRate: 6.5,
    homeTerm: 30,
    homeAppreciation: 3,
    homeUpkeep: 3.5,
  };
  const steps = p.endAge - p.currentAge + 1;
  const res = simulate(p);
  const { homeEquity, remainingLoan } = homeSchedule(p, steps);
  const at = (age: number) => res.data[age - p.currentAge];
  const equityAt = (age: number) => homeEquity[age - p.currentAge];

  it('grows the cash path exactly until the purchase year', () => {
    expect(at(30)).toBe(2_000_000);
    expect(at(35)).toBeCloseTo(2_805_103, 0);
  });

  it('charges the whole purchase in one step and drops cash by $278K', () => {
    const flows = buildFlows(p, steps);
    expect(flows[5]).toBeCloseTo(-(300_000 + annualHomePayment(p) + 0.035 * 1_500_000), 0);
    expect(at(35) - at(36)).toBeCloseTo(278_207, 0);
  });

  it('declines from 56 to 65 while the mortgage and upkeep exceed growth', () => {
    expect(at(55)).toBeCloseTo(2_803_418, 0);
    for (let age = 56; age <= 65; age++) {
      expect(at(age)).toBeLessThan(at(age - 1));
    }
    expect(at(65)).toBeCloseTo(2_588_367, 0);
  });

  it('recovers from 66 once the mortgage ends', () => {
    expect(remainingLoan[65 - p.currentAge]).toBe(0);
    for (let age = 66; age <= 81; age++) {
      expect(at(age)).toBeGreaterThan(at(age - 1));
    }
    expect(at(81)).toBeCloseTo(3_048_089, 0);
  });

  it('declines again from 82 once upkeep alone exceeds growth', () => {
    for (let age = 82; age <= 90; age++) {
      expect(at(age)).toBeLessThan(at(age - 1));
    }
    expect(at(90)).toBeCloseTo(2_684_470, 0);
  });

  it('tracks home equity from the down payment to the full market value', () => {
    expect(equityAt(36)).toBeCloseTo(358_413, 0);
    expect(equityAt(65)).toBeCloseTo(1_500_000 * Math.pow(1.03, 30), 0);
    expect(equityAt(89)).toBeCloseTo(1_500_000 * Math.pow(1.03, 54), 0);
  });
});
