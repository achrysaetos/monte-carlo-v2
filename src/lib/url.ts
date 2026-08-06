import {
  MARKET_FIELDS,
  normalizeFieldValue,
  PLAN_FIELDS,
  SEED_FIELD,
  SIM_FIELD,
  type FieldDef,
} from './fields';
import { DEFAULT_PARAMS, type Params, type Unit } from './types';

const FIELDS: Record<string, FieldDef> = Object.fromEntries(
  [...PLAN_FIELDS, ...MARKET_FIELDS, SIM_FIELD, SEED_FIELD].map((f) => [f.key, f]),
);

const KEY: Record<string, string> = {
  currentAge: 'age',
  endAge: 'horizon',
  initialBalance: 'bal',
  annualSaving: 'save',
  annualSpending: 'spend',
  expectedReturn: 'ret',
  volatility: 'vol',
  inflation: 'cpi',
  simCount: 'sims',
  seed: 'seed',
  display: 'unit',
  showPaths: 'paths',
};

export function serializeParams(p: Params): string {
  const q = new URLSearchParams();
  (Object.keys(KEY) as (keyof Params)[]).forEach((k) => {
    q.set(KEY[k], String(p[k]));
  });
  return q.toString();
}

export function parseParams(search: string, fallback: Params = DEFAULT_PARAMS): Params {
  const q = new URLSearchParams(search);
  const num = (k: keyof Params): number => {
    const field = FIELDS[k];
    const raw = q.get(KEY[k]);
    const n = raw === null ? NaN : Number(raw);
    if (!Number.isFinite(n)) {
      return field ? normalizeFieldValue(fallback[k] as number, field) : (fallback[k] as number);
    }
    return field ? normalizeFieldValue(n, field) : n;
  };
  const unitRaw = q.get(KEY.display);
  const unit: Unit = unitRaw === 'real' || unitRaw === 'nominal' ? unitRaw : fallback.display;
  const pathsRaw = q.get(KEY.showPaths);
  const showPaths =
    pathsRaw === 'true' ? true : pathsRaw === 'false' ? false : fallback.showPaths;
  return {
    ...fallback,
    currentAge: num('currentAge'),
    endAge: num('endAge'),
    initialBalance: num('initialBalance'),
    annualSaving: num('annualSaving'),
    annualSpending: num('annualSpending'),
    expectedReturn: num('expectedReturn'),
    volatility: num('volatility'),
    inflation: num('inflation'),
    simCount: num('simCount'),
    seed: num('seed'),
    display: unit,
    showPaths,
  };
}
