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
    const params: Params = {
      ...DEFAULT_PARAMS,
      currentAge: 30,
      endAge: 60,
      initialBalance: 1_000_000,
      annualSaving: 0,
      annualSpending: 40_000,
    };
    expect(matchScenario(params)?.id).toBe('early-retire');
  });

  it('returns nothing when no scenario matches the plan', () => {
    const params: Params = { ...DEFAULT_PARAMS, currentAge: 42 };
    expect(matchScenario(params)).toBeUndefined();
  });
});
