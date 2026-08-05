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
}

export interface EngineResult {
  data: Float64Array;
  simCount: number;
  steps: number;
  sampleStride: number;
}

export const SAMPLE_PATHS = 40;

export function simulate(p: EngineParams): EngineResult {
  const steps = p.endAge - p.currentAge + 1;
  if (steps < 2) throw new Error('endAge must be > currentAge');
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
