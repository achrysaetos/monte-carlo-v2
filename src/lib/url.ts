import { MARKET_FIELDS, PLAN_FIELDS, SIM_FIELD } from './fields';
import { DEFAULT_PARAMS, type Params, type Unit } from './types';

const BOUNDS: Record<string, { min: number; max: number }> = Object.fromEntries(
  [...PLAN_FIELDS, ...MARKET_FIELDS, SIM_FIELD].map((f) => [
    f.key,
    { min: f.min, max: f.max },
  ]),
);

const KEY: Record<keyof Params, string> = {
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
    const raw = q.get(KEY[k]);
    const n = raw === null ? NaN : Number(raw);
    if (!Number.isFinite(n)) return fallback[k] as number;
    const b = BOUNDS[k];
    return b ? Math.min(b.max, Math.max(b.min, n)) : n;
  };
  const unitRaw = q.get(KEY.display);
  const unit: Unit = unitRaw === 'real' || unitRaw === 'nominal' ? unitRaw : fallback.display;
  const pathsRaw = q.get(KEY.showPaths);
  const showPaths =
    pathsRaw === 'true' ? true : pathsRaw === 'false' ? false : fallback.showPaths;
  return {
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
