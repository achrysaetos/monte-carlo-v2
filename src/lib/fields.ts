import type { Params } from './types';

export interface FieldDef {
  key: keyof Params;
  label: string;
  min: number;
  max: number;
  step: number;
  kind: 'money' | 'pct' | 'count' | 'age';
  hint?: string;
  snap?: (value: number) => number;
  sliderStep?: (value: number) => number;
}

export const PLAN_FIELDS: FieldDef[] = [
  { key: 'currentAge', label: 'Your age', min: 0, max: 120, step: 1, kind: 'age' },
  { key: 'endAge', label: 'Forecast to', min: 0, max: 120, step: 1, kind: 'age' },
  { key: 'initialBalance', label: 'Start with', min: 0, max: 10_000_000, step: 1_000, kind: 'money', snap: snapMoney, sliderStep: moneySliderStep },
  { key: 'annualSaving', label: 'Save each year', min: 0, max: 1_000_000, step: 1000, kind: 'money' },
  { key: 'annualSpending', label: 'Spend each year', min: 0, max: 1_000_000, step: 1000, kind: 'money' },
];

export const MARKET_FIELDS: FieldDef[] = [
  { key: 'expectedReturn', label: 'Expected return', min: -10, max: 20, step: 0.5, kind: 'pct' },
  { key: 'volatility', label: 'Volatility', min: 0, max: 50, step: 0.5, kind: 'pct' },
  { key: 'inflation', label: 'Inflation', min: 0, max: 15, step: 0.5, kind: 'pct' },
];

export const HOME_FIELDS: FieldDef[] = [
  { key: 'homeAge', label: 'Buy at', min: 0, max: 120, step: 1, kind: 'age' },
  { key: 'homePrice', label: 'Home price', min: 0, max: 10_000_000, step: 1_000, kind: 'money', snap: snapMoney, sliderStep: moneySliderStep },
  { key: 'downPct', label: 'Down payment', min: 0, max: 100, step: 1, kind: 'pct' },
  { key: 'homeRate', label: 'Interest rate', min: 0, max: 20, step: 0.25, kind: 'pct' },
  { key: 'homeTerm', label: 'Loan term', min: 1, max: 40, step: 1, kind: 'count' },
  { key: 'homeAppreciation', label: 'Appreciation', min: -5, max: 15, step: 0.5, kind: 'pct' },
  { key: 'homeUpkeep', label: 'Upkeep', min: 0, max: 10, step: 0.1, kind: 'pct', hint: 'Includes maintenance, property tax, and insurance' },
];

export const RETIREMENT_FIELDS: FieldDef[] = [
  { key: 'retirementAge', label: 'Retire at', min: 0, max: 120, step: 1, kind: 'age' },
  { key: 'retirementSaving', label: 'Save each year after', min: 0, max: 1_000_000, step: 1000, kind: 'money', hint: 'Replaces initial saving' },
  { key: 'retirementSpending', label: 'Spend each year after', min: 0, max: 1_000_000, step: 1000, kind: 'money', hint: 'Replaces initial spending' },
];

export const SIM_FIELD: FieldDef = {
  key: 'simCount',
  label: 'Simulations',
  min: 500,
  max: 50_000,
  step: 500,
  kind: 'count',
};

export const SEED_FIELD: FieldDef = {
  key: 'seed',
  label: 'Seed',
  min: 0,
  max: 2 ** 31 - 1,
  step: 1,
  kind: 'count',
};

const MONEY_STEP_TIERS: readonly { max: number; step: number }[] = [
  { max: 1_000_000, step: 10_000 },
  { max: 10_000_000, step: 100_000 },
];

function moneySliderStep(value: number): number {
  const tier = MONEY_STEP_TIERS.find((t) => value <= t.max);
  return (tier ?? MONEY_STEP_TIERS[MONEY_STEP_TIERS.length - 1]).step;
}

function snapMoney(value: number): number {
  const step = moneySliderStep(value);
  return Math.round(value / step) * step;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function normalizeFieldValue(value: number, def: FieldDef): number {
  if (!Number.isFinite(value)) return def.min;
  const clamped = clamp(value, def.min, def.max);
  const snapped = def.snap ? def.snap(clamped) : snapToStep(clamped, def);
  return Number(snapped.toFixed(12));
}

function snapToStep(value: number, def: FieldDef): number {
  const steps = Math.round((value - def.min) / def.step);
  return def.min + steps * def.step;
}
