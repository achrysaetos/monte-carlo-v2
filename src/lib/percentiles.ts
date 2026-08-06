import type { BandPoint, Summary } from './types';

export const PCTS = {
  p5: 0.05,
  p10: 0.1,
  p25: 0.25,
  p50: 0.5,
  p75: 0.75,
  p90: 0.9,
  p95: 0.95,
} as const;

export const BAND_KEYS = ['p5', 'p10', 'p25', 'p50', 'p75', 'p90', 'p95'] as const;

function nearestRankIndex(p: number, n: number): number {
  return Math.max(0, Math.ceil(p * n) - 1);
}

function selectK(values: Float64Array, k: number): number {
  let left = 0;
  let right = values.length - 1;
  while (left < right) {
    let i = left;
    let j = right;
    const pivot = values[Math.floor((left + right) / 2)];
    while (i <= j) {
      while (values[i] < pivot) i++;
      while (values[j] > pivot) j--;
      if (i <= j) {
        const next = values[i];
        values[i] = values[j];
        values[j] = next;
        i++;
        j--;
      }
    }
    if (k <= j) right = j;
    else if (k >= i) left = i;
    else return values[k];
  }
  return values[left];
}

export function summarize(
  data: Float64Array,
  simCount: number,
  steps: number,
  ages: number[],
  equity?: number[],
): { bands: BandPoint[]; summary: Summary } {
  if (!Number.isInteger(simCount) || simCount < 1) {
    throw new Error('simCount must be a positive integer');
  }
  if (!Number.isInteger(steps) || steps < 1) {
    throw new Error('steps must be a positive integer');
  }
  if (ages.length < steps) {
    throw new Error('ages must contain one entry per step');
  }
  if (data.length < simCount * steps) {
    throw new Error('data does not contain enough values for the requested dimensions');
  }
  if (equity !== undefined && equity.length < steps) {
    throw new Error('equity must contain one entry per step');
  }
  const netWorth = (s: number, t: number): number =>
    data[s * steps + t] + (equity?.[t] ?? 0);
  const column = new Float64Array(simCount);
  let ranOut = 0;
  for (let s = 0; s < simCount; s++) {
    for (let t = 1; t < steps; t++) {
      if (netWorth(s, t) <= 0) {
        ranOut++;
        break;
      }
    }
  }
  const bands: BandPoint[] = [];
  for (let t = 0; t < steps; t++) {
    for (let s = 0; s < simCount; s++) {
      const value = data[s * steps + t];
      if (!Number.isFinite(value)) throw new Error('data must contain only finite values');
      column[s] = netWorth(s, t);
    }
    // The rank selections avoid sorting the full column for every age.
    const point = { age: ages[t] } as BandPoint;
    for (const key of BAND_KEYS) {
      point[key] = selectK(column, nearestRankIndex(PCTS[key], simCount));
    }
    bands.push(point);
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
