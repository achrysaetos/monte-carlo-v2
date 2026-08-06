import { describe, expect, it } from 'vitest';
import { DEFAULT_PARAMS, type Params } from './types';
import { matchScenario, SCENARIOS, type PlanValues } from './scenarios';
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

  it('pins the first scenario to the default plan values', () => {
    for (const key of Object.keys(SCENARIOS[0].values) as (keyof PlanValues)[]) {
      expect(SCENARIOS[0].values[key]).toBe(DEFAULT_PARAMS[key]);
    }
  });

  it('orders scenarios by invest, save, then use', () => {
    expect(SCENARIOS.map((s) => s.id)).toEqual([
      'leave-it',
      'invest-1m-at-30',
      'big-saver',
      'early-retire',
      'use-2m',
    ]);
  });

  it('defines the added scenarios with exact values', () => {
    const byId = Object.fromEntries(SCENARIOS.map((s) => [s.id, s]));
    expect(byId['use-2m']?.name).toBe('Use $2 million at 30');
    expect(byId['use-2m']?.values).toEqual({
      currentAge: 30,
      endAge: 60,
      initialBalance: 2_000_000,
      annualSaving: 0,
      annualSpending: 80_000,
    });
    expect(byId['invest-1m-at-30']?.name).toBe('Invest $1M at 30');
    expect(byId['invest-1m-at-30']?.values).toEqual({
      currentAge: 30,
      endAge: 60,
      initialBalance: 1_000_000,
      annualSaving: 0,
      annualSpending: 0,
    });
  });

  it('names every scenario with its starting age', () => {
    const byId = Object.fromEntries(SCENARIOS.map((s) => [s.id, s]));
    expect(byId['leave-it']?.name).toBe('Invest $200k at 25');
    expect(byId['early-retire']?.name).toBe('Use $1 million at 30');
    expect(byId['use-2m']?.name).toBe('Use $2 million at 30');
    expect(byId['invest-1m-at-30']?.name).toBe('Invest $1M at 30');
    expect(byId['big-saver']?.name).toBe('Save $100k/yr at 22');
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
    expect(matchScenario(params).id).toBe('early-retire');
  });

  it('falls back to the first scenario when nothing matches', () => {
    const params: Params = { ...DEFAULT_PARAMS, currentAge: 42 };
    expect(matchScenario(params).id).toBe(SCENARIOS[0].id);
  });
});
