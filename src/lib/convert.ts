import type { Unit } from './types';

export function toUnit(values: number[], inflationFactors: number[], unit: Unit): number[] {
  if (unit === 'nominal') return values.slice();
  return values.map((v, i) => Math.round(v / inflationFactors[i]));
}