import { describe, expect, it } from 'vitest';
import { normalizeFieldValue, PLAN_FIELDS, SIM_FIELD } from './fields';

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
