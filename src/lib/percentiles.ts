import type { BandPoint, Summary } from './types';

export const PCTS = [0.05, 0.25, 0.5, 0.75, 0.95] as const;

function nearestRankIndex(p: number, n: number): number {
  return Math.max(0, Math.ceil(p * n) - 1);
}

export function summarize(
  data: Float64Array,
  simCount: number,
  steps: number,
  ages: number[],
): { bands: BandPoint[]; summary: Summary } {
  const sorted = new Float64Array(simCount);
  let ranOut = 0;
  for (let s = 0; s < simCount; s++) {
    for (let t = 1; t < steps; t++) {
      if (data[s * steps + t] === 0) {
        ranOut++;
        break;
      }
    }
  }
  const bands: BandPoint[] = [];
  for (let t = 0; t < steps; t++) {
    for (let s = 0; s < simCount; s++) sorted[s] = data[s * steps + t];
    sorted.sort();
    bands.push({
      age: ages[t],
      p5: sorted[nearestRankIndex(0.05, simCount)],
      p25: sorted[nearestRankIndex(0.25, simCount)],
      p50: sorted[nearestRankIndex(0.5, simCount)],
      p75: sorted[nearestRankIndex(0.75, simCount)],
      p95: sorted[nearestRankIndex(0.95, simCount)],
    });
  }
  const last = bands[steps - 1];
  return {
    bands,
    summary: {
      medianAtEnd: last.p50,
      p5AtEnd: last.p5,
      runOutProbability: ranOut / simCount,
    },
  };
}