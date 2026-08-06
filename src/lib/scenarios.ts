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
  { id: 'leave-it', name: 'Invest $200k', values: { currentAge: 25, endAge: 60, initialBalance: 200_000, annualSaving: 0, annualSpending: 0 } },
  { id: 'early-retire', name: 'Use $1 million', values: { currentAge: 30, endAge: 60, initialBalance: 1_000_000, annualSaving: 0, annualSpending: 40_000 } },
  { id: 'big-saver', name: 'Save $100k/yr', values: { currentAge: 22, endAge: 60, initialBalance: 0, annualSaving: 100_000, annualSpending: 0 } },
];

const PLAN_KEYS = PLAN_FIELDS.map((f) => f.key) as (keyof PlanValues)[];

export function matchScenario(plan: Params): Scenario | undefined {
  return SCENARIOS.find((s) => PLAN_KEYS.every((k) => s.values[k] === plan[k]));
}
