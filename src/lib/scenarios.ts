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
  { id: 'leave-it', name: 'Invest $200k at 25', values: { currentAge: 25, endAge: 60, initialBalance: 200_000, annualSaving: 0, annualSpending: 0 } },
  { id: 'invest-1m-at-30', name: 'Invest $1M at 30', values: { currentAge: 30, endAge: 60, initialBalance: 1_000_000, annualSaving: 0, annualSpending: 0 } },
  { id: 'big-saver', name: 'Save $100k/yr at 22', values: { currentAge: 22, endAge: 60, initialBalance: 0, annualSaving: 100_000, annualSpending: 0 } },
  { id: 'early-retire', name: 'Use $1 million at 30', values: { currentAge: 30, endAge: 60, initialBalance: 1_000_000, annualSaving: 0, annualSpending: 40_000 } },
  { id: 'use-2m', name: 'Use $2 million at 30', values: { currentAge: 30, endAge: 60, initialBalance: 2_000_000, annualSaving: 0, annualSpending: 80_000 } },
];

const PLAN_KEYS = PLAN_FIELDS.map((f) => f.key) as (keyof PlanValues)[];

export function matchScenario(plan: Params): Scenario {
  const matched = SCENARIOS.find((s) => PLAN_KEYS.every((k) => s.values[k] === plan[k]));
  // SCENARIOS[0] doubles as the "no match" sentinel: it must stay equal to
  // DEFAULT_PARAMS so a default plan falls back to the default scenario.
  // Pinned by the SCENARIOS[0]-vs-DEFAULT_PARAMS test in scenarios.test.ts.
  return matched ?? SCENARIOS[0];
}
