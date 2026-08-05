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
  p25: number;
  p50: number;
  p75: number;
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
  inflationFactors: number[];
}

export const DEFAULT_PARAMS: Params = {
  currentAge: 30,
  endAge: 95,
  initialBalance: 250000,
  annualSaving: 48000,
  annualSpending: 36000,
  expectedReturn: 7,
  volatility: 15,
  inflation: 3,
  simCount: 10000,
  seed: 42,
  display: 'real',
  showPaths: true,
};