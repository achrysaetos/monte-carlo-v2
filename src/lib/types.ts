export type Unit = 'real' | 'nominal';

export interface Params {
  currentAge: number;
  endAge: number;
  initialBalance: number;
  annualSaving: number;
  annualSpending: number;
  expectedReturn: number;
  volatility: number;
  inflation: number;
  simCount: number;
  seed: number;
  display: Unit;
  showPaths: boolean;
}

export interface BandPoint {
  age: number;
  p5: number;
  p10: number;
  p25: number;
  p50: number;
  p75: number;
  p90: number;
  p95: number;
}

export interface Summary {
  medianAtEnd: number;
  p5AtEnd: number;
  runOutProbability: number;
}

export interface SimulationResult {
  ages: number[];
  bands: BandPoint[];
  summary: Summary;
  samplePaths: number[][];
}

export const DEFAULT_PARAMS: Params = {
  currentAge: 25,
  endAge: 60,
  initialBalance: 200000,
  annualSaving: 0,
  annualSpending: 0,
  expectedReturn: 7,
  volatility: 15,
  inflation: 2.5,
  simCount: 10000,
  seed: 42,
  display: 'nominal',
  showPaths: true,
};
