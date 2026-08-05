import type { BandPoint, Summary } from './types';

export const PCTS = [0.05, 0.25, 0.5, 0.75, 0.95] as const;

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
  const column = new Float64Array(simCount);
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
    for (let s = 0; s < simCount; s++) {
      const value = data[s * steps + t];
      if (!Number.isFinite(value)) throw new Error('data must contain only finite values');
      column[s] = value;
    }
    // The five rank selections avoid sorting the full column for every age.
    const p5 = selectK(column, nearestRankIndex(0.05, simCount));
    const p25 = selectK(column, nearestRankIndex(0.25, simCount));
    const p50 = selectK(column, nearestRankIndex(0.5, simCount));
    const p75 = selectK(column, nearestRankIndex(0.75, simCount));
    const p95 = selectK(column, nearestRankIndex(0.95, simCount));
    bands.push({
      age: ages[t],
      p5,
      p25,
      p50,
      p75,
      p95,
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
