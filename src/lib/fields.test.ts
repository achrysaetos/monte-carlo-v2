import { describe, expect, it } from 'vitest';
import { HOME_FIELDS, normalizeFieldValue, PLAN_FIELDS, RETIREMENT_FIELDS, SIM_FIELD } from './fields';
import { DEFAULT_PARAMS } from './types';

describe('normalizeFieldValue', () => {
  it('clamps and snaps values to a field step', () => {
    expect(normalizeFieldValue(30.4, PLAN_FIELDS[0])).toBe(30);
    expect(normalizeFieldValue(30.6, PLAN_FIELDS[0])).toBe(31);
    expect(normalizeFieldValue(12.24, {
      key: 'volatility',
      label: 'Volatility',
      min: 0,
      max: 50,
      step: 0.5,
      kind: 'pct',
    })).toBe(12);
    expect(normalizeFieldValue(500.5, SIM_FIELD)).toBe(500);
    expect(normalizeFieldValue(999_999, SIM_FIELD)).toBe(50_000);
  });

  it('allows every age field from 0 to 120', () => {
    for (const f of [PLAN_FIELDS[0], PLAN_FIELDS[1], HOME_FIELDS[0], RETIREMENT_FIELDS[0]]) {
      expect(f.min).toBe(0);
      expect(f.max).toBe(120);
    }
    expect(normalizeFieldValue(0, PLAN_FIELDS[0])).toBe(0);
    expect(normalizeFieldValue(120, PLAN_FIELDS[0])).toBe(120);
  });

  it('snaps money fields by 10k below 1M and by 100k up to the 10M cap', () => {
    const start = PLAN_FIELDS[2]; // Start with
    const price = HOME_FIELDS[1]; // Home price
    expect(normalizeFieldValue(123_456, start)).toBe(120_000);
    expect(normalizeFieldValue(950_000, start)).toBe(950_000);
    expect(normalizeFieldValue(1_000_000, start)).toBe(1_000_000);
    expect(normalizeFieldValue(1_234_567, price)).toBe(1_200_000);
    expect(normalizeFieldValue(9_950_000, price)).toBe(10_000_000);
    expect(normalizeFieldValue(12_345_678, price)).toBe(10_000_000);
    expect(normalizeFieldValue(150_000_000, price)).toBe(10_000_000);
  });

  it('steps the money sliders by tier', () => {
    const price = HOME_FIELDS[1];
    expect(price.sliderStep?.(500_000)).toBe(10_000);
    expect(price.sliderStep?.(5_000_000)).toBe(100_000);
    expect(price.sliderStep?.(10_000_000)).toBe(100_000);
  });
});

describe('home and retirement fields', () => {
  it('defines every home and retirement field within engine bounds', () => {
    expect(HOME_FIELDS.map((f) => f.key)).toEqual([
      'homeAge', 'homePrice', 'downPct', 'homeRate', 'homeTerm', 'homeAppreciation', 'homeUpkeep',
    ]);
    expect(RETIREMENT_FIELDS.map((f) => f.key)).toEqual([
      'retirementAge', 'retirementSaving', 'retirementSpending',
    ]);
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
    expect(normalizeFieldValue(DEFAULT_PARAMS.homePrice, HOME_FIELDS[1])).toBe(1_000_000);
    expect(normalizeFieldValue(DEFAULT_PARAMS.homeRate, HOME_FIELDS[3])).toBe(6.5);
    expect(normalizeFieldValue(DEFAULT_PARAMS.homeUpkeep, HOME_FIELDS[6])).toBe(3.5);
    expect(normalizeFieldValue(DEFAULT_PARAMS.retirementAge, RETIREMENT_FIELDS[0])).toBe(40);
    expect(normalizeFieldValue(DEFAULT_PARAMS.retirementSaving, RETIREMENT_FIELDS[1])).toBe(0);
    expect(normalizeFieldValue(DEFAULT_PARAMS.retirementSpending, RETIREMENT_FIELDS[2])).toBe(60_000);
  });
});
