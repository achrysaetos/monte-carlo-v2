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
    expect(() => simulate({ ...base, currentAge: 0 })).toThrow(/ages/);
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
