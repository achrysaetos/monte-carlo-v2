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
