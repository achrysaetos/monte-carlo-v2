import {
  HOME_FIELDS,
  MARKET_FIELDS,
  normalizeFieldValue,
  PLAN_FIELDS,
  RETIREMENT_FIELDS,
  SEED_FIELD,
  SIM_FIELD,
  type FieldDef,
} from './fields';
import { DEFAULT_PARAMS, type Overlay, type Params, type Unit } from './types';

const FIELDS: Record<string, FieldDef> = Object.fromEntries(
  [...PLAN_FIELDS, ...MARKET_FIELDS, SIM_FIELD, SEED_FIELD, ...HOME_FIELDS, ...RETIREMENT_FIELDS].map(
    (f) => [f.key, f],
  ),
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
  overlay: 'overlay',
  buyHome: 'home',
  homeAge: 'hage',
  homePrice: 'hprice',
  downPct: 'hdown',
  homeRate: 'hrate',
  homeTerm: 'hterm',
  homeAppreciation: 'happr',
  homeUpkeep: 'hupk',
  retire: 'retire',
  retirementAge: 'retage',
  retirementSaving: 'retsave',
  retirementSpending: 'retspend',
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
  const overlayRaw = q.get(KEY.overlay);
  const pathsRaw = q.get('paths'); // legacy param
  const overlay: Overlay =
    overlayRaw === 'off' || overlayRaw === 'paths' || overlayRaw === 'bench'
      ? overlayRaw
      : pathsRaw === 'true'
        ? 'paths'
        : pathsRaw === 'false'
          ? 'off'
          : fallback.overlay;
  const flag = (k: 'buyHome' | 'retire'): boolean => {
    const raw = q.get(KEY[k]);
    return raw === 'true' ? true : raw === 'false' ? false : fallback[k];
  };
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
    overlay,
    buyHome: flag('buyHome'),
    homeAge: num('homeAge'),
    homePrice: num('homePrice'),
    downPct: num('downPct'),
    homeRate: num('homeRate'),
    homeTerm: num('homeTerm'),
    homeAppreciation: num('homeAppreciation'),
    homeUpkeep: num('homeUpkeep'),
    retire: flag('retire'),
    retirementAge: num('retirementAge'),
    retirementSaving: num('retirementSaving'),
    retirementSpending: num('retirementSpending'),
  };
}
