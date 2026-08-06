export type Unit = 'real' | 'nominal';

export type Overlay = 'off' | 'paths' | 'bench';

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
  overlay: Overlay;
  buyHome: boolean;
  homeAge: number;
  homePrice: number;
  downPct: number;
  homeRate: number;
  homeTerm: number;
  homeAppreciation: number;
  homeUpkeep: number;
  retire: boolean;
  retirementAge: number;
  retirementSaving: number;
  retirementSpending: number;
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
  homeEquity: number[];
  remainingLoan: number[];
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
  overlay: 'paths',
  buyHome: false,
  homeAge: 35,
  homePrice: 1_000_000,
  downPct: 20,
  homeRate: 6.5,
  homeTerm: 30,
  homeAppreciation: 3,
  homeUpkeep: 3.5,
  retire: false,
  retirementAge: 40,
  retirementSaving: 0,
  retirementSpending: 60000,
};
