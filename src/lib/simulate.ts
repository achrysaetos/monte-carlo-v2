import { createGaussian } from './rng';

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
  retirementSpending?: number;
}

export interface EngineResult {
  data: Float64Array;
  simCount: number;
  steps: number;
  sampleStride: number;
}

export const SAMPLE_PATHS = 40;
export const MAX_STEPS = 120;
export const MAX_SIM_COUNT = 50_000;
const MIN_CURRENT_AGE = 1;
const MAX_AGE = 120;
const MIN_END_AGE = 2;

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
}

export function simulate(p: EngineParams): EngineResult {
  const steps = p.endAge - p.currentAge + 1;
  assertEngineParams(p, steps);
  const random = createGaussian(p.seed);
  const mu = Math.log(1 + p.expectedReturn / 100) - (p.volatility / 100) ** 2 / 2;
  const sigma = p.volatility / 100;
  const netFlow = p.annualSaving - p.annualSpending;
  const data = new Float64Array(p.simCount * steps);
  for (let s = 0; s < p.simCount; s++) {
    let balance = p.initialBalance;
    data[s * steps] = balance;
    for (let t = 1; t < steps; t++) {
      balance = Math.max(0, balance + netFlow);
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
