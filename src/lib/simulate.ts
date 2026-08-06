import { createGaussian } from './rng';
import { annualHomePayment, homeValueAt } from './home';

export interface EngineParams {
  currentAge: number;
  endAge: number;
  initialBalance: number;
  annualSaving: number;
  annualSpending: number;
  expectedReturn: number; // percent, e.g. 7
  volatility: number; // percent, e.g. 15
  simCount: number;
  seed: number;
  buyHome?: boolean;
  homeAge?: number;
  homePrice?: number;
  downPct?: number;
  homeRate?: number;
  homeTerm?: number;
  homeAppreciation?: number;
  homeUpkeep?: number;
  retire?: boolean;
  retirementAge?: number;
  retirementSaving?: number;
  retirementSpending?: number;
}

export interface EngineResult {
  data: Float64Array;
  simCount: number;
  steps: number;
  sampleStride: number;
}

export const SAMPLE_PATHS = 40;
export const MAX_STEPS = 121;
export const MAX_SIM_COUNT = 50_000;
const MIN_CURRENT_AGE = 0;
const MAX_AGE = 120;
const MIN_END_AGE = 1;

function assertEngineParams(p: EngineParams, steps: number): void {
  if (
    !Number.isInteger(p.currentAge) ||
    !Number.isInteger(p.endAge) ||
    !Number.isInteger(p.simCount) ||
    !Number.isInteger(p.seed)
  ) {
    throw new Error('Simulation ages, simCount, and seed must be integers');
  }
  if (steps < 2 || p.endAge <= p.currentAge) {
    throw new Error('endAge must be > currentAge');
  }
  if (steps > MAX_STEPS) {
    throw new Error(`Simulation horizon exceeds the maximum of ${MAX_STEPS} ages`);
  }
  if (
    p.currentAge < MIN_CURRENT_AGE ||
    p.currentAge > MAX_AGE ||
    p.endAge < MIN_END_AGE ||
    p.endAge > MAX_AGE
  ) {
    throw new Error(`ages must be within ${MIN_CURRENT_AGE}–${MAX_AGE}`);
  }
  if (p.simCount < 1 || p.simCount > MAX_SIM_COUNT) {
    throw new Error(`simCount must be between 1 and ${MAX_SIM_COUNT}`);
  }
  if (
    !Number.isFinite(p.initialBalance) ||
    !Number.isFinite(p.annualSaving) ||
    !Number.isFinite(p.annualSpending) ||
    !Number.isFinite(p.expectedReturn) ||
    !Number.isFinite(p.volatility) ||
    p.volatility < 0 ||
    p.expectedReturn <= -100
  ) {
    throw new Error('Simulation parameters must be finite and within valid ranges');
  }
  if (p.buyHome === true) {
    if (!Number.isInteger(p.homeAge) || p.homeAge! < MIN_CURRENT_AGE || p.homeAge! > MAX_AGE) {
      throw new Error(`homeAge must be an integer within ${MIN_CURRENT_AGE}–${MAX_AGE}`);
    }
    if (!Number.isFinite(p.homePrice) || p.homePrice! < 0) {
      throw new Error('homePrice must be finite and non-negative');
    }
    if (!Number.isFinite(p.downPct) || p.downPct! < 0 || p.downPct! > 100) {
      throw new Error('downPct must be between 0 and 100');
    }
    if (!Number.isFinite(p.homeRate) || p.homeRate! < 0) {
      throw new Error('homeRate must be finite and non-negative');
    }
    if (!Number.isInteger(p.homeTerm) || p.homeTerm! < 1 || p.homeTerm! > 40) {
      throw new Error('homeTerm must be an integer between 1 and 40');
    }
    if (!Number.isFinite(p.homeAppreciation) || p.homeAppreciation! <= -100) {
      throw new Error('homeAppreciation must be finite and above -100');
    }
    if (!Number.isFinite(p.homeUpkeep) || p.homeUpkeep! < 0) {
      throw new Error('homeUpkeep must be finite and non-negative');
    }
  }
  if (p.retire === true) {
    if (!Number.isInteger(p.retirementAge) || p.retirementAge! < MIN_CURRENT_AGE || p.retirementAge! > MAX_AGE) {
      throw new Error(`retirementAge must be an integer within ${MIN_CURRENT_AGE}–${MAX_AGE}`);
    }
    if (p.retirementSpending !== undefined && (!Number.isFinite(p.retirementSpending) || p.retirementSpending < 0)) {
      throw new Error('retirementSpending must be finite and non-negative');
    }
    if (p.retirementSaving !== undefined && (!Number.isFinite(p.retirementSaving) || p.retirementSaving < 0)) {
      throw new Error('retirementSaving must be finite and non-negative');
    }
  }
}

export function buildFlows(p: EngineParams, steps: number): number[] {
  const flows = new Array<number>(steps);
  for (let t = 0; t < steps; t++) {
    const age = p.currentAge + t;
    const retired = p.retire === true && p.retirementAge !== undefined && age >= p.retirementAge;
    let flow = retired
      ? (p.retirementSaving ?? 0) - (p.retirementSpending ?? 0)
      : p.annualSaving - p.annualSpending;
    if (p.buyHome === true && p.homeAge !== undefined && age >= p.homeAge) {
      const purchaseStep = p.homeAge - p.currentAge;
      const yearsSincePurchase = t - purchaseStep;
      if (yearsSincePurchase === 0) {
        flow -= ((p.homePrice ?? 0) * (p.downPct ?? 20)) / 100;
      }
      if (yearsSincePurchase >= 0 && yearsSincePurchase < (p.homeTerm ?? 30)) {
        flow -= annualHomePayment(p);
      }
      if (yearsSincePurchase >= 0) {
        flow -= (homeValueAt(p, yearsSincePurchase) * (p.homeUpkeep ?? 1.5)) / 100;
      }
    }
    flows[t] = flow;
  }
  return flows;
}

export function simulate(p: EngineParams): EngineResult {
  const steps = p.endAge - p.currentAge + 1;
  assertEngineParams(p, steps);
  const flows = buildFlows(p, steps);
  const random = createGaussian(p.seed);
  const mu = Math.log(1 + p.expectedReturn / 100) - (p.volatility / 100) ** 2 / 2;
  const sigma = p.volatility / 100;
  const data = new Float64Array(p.simCount * steps);
  for (let s = 0; s < p.simCount; s++) {
    let balance = p.initialBalance;
    data[s * steps] = balance;
    for (let t = 1; t < steps; t++) {
      balance = Math.max(0, balance + flows[t - 1]);
      balance = Math.max(0, balance * Math.exp(mu + sigma * random()));
      data[s * steps + t] = balance;
    }
  }
  const sampleStride = Math.max(1, Math.floor(p.simCount / SAMPLE_PATHS));
  return { data, simCount: p.simCount, steps, sampleStride };
}

export function buildInflationFactors(steps: number, annualInflation: number): number[] {
  if (!Number.isInteger(steps) || steps < 0) {
    throw new Error('steps must be a non-negative integer');
  }
  if (!Number.isFinite(annualInflation)) {
    throw new Error('annualInflation must be finite');
  }
  const factors: number[] = new Array(steps);
  let f = 1;
  for (let t = 0; t < steps; t++) {
    factors[t] = f;
    f *= 1 + annualInflation / 100;
  }
  return factors;
}

export function extractSamplePaths(result: EngineResult): number[][] {
  const { data, simCount, steps, sampleStride } = result;
  const paths: number[][] = [];
  for (let s = 0; s < simCount && paths.length < SAMPLE_PATHS; s += sampleStride) {
    const row = new Array<number>(steps);
    for (let t = 0; t < steps; t++) row[t] = data[s * steps + t];
    paths.push(row);
  }
  return paths;
}
