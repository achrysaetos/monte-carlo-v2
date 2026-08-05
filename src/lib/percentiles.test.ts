import { describe, expect, it } from 'vitest';
import { summarize } from './percentiles';

const steps = 3;
const simCount = 5;
const ages = [30, 31, 32];

// Columns (per age): t0 [100,200,300,400,500], t1 [90,210,330,440,510], t2 [80,220,360,480,520]
const data = new Float64Array([
  100, 90, 80,
  200, 210, 220,
  300, 330, 360,
  400, 440, 480,
  500, 510, 520,
]);

describe('summarize', () => {
  it('computes nearest-rank percentiles per age', () => {
    const { bands } = summarize(data, simCount, steps, ages);
    expect(bands[0]).toEqual({ age: 30, p5: 100, p25: 200, p50: 300, p75: 400, p95: 500 });
    expect(bands[2]).toEqual({ age: 32, p5: 80, p25: 220, p50: 360, p75: 480, p95: 520 });
  });

  it('derives summary from the last age column', () => {
    const { summary } = summarize(data, simCount, steps, ages);
    expect(summary.medianAtEnd).toBe(360);
    expect(summary.p5AtEnd).toBe(80);
    expect(summary.runOutProbability).toBe(0);
  });

  it('counts paths that touched zero at t >= 1 as run-outs', () => {
    const d = new Float64Array([
      10, 5, 0,
      10, 20, 30,
      10, 20, 30,
      10, 20, 30,
    ]);
    const { summary } = summarize(d, 4, 3, ages);
    expect(summary.runOutProbability).toBe(0.25);
  });

  it('does not count a zero at t = 0 as a run-out', () => {
    const d = new Float64Array([
      0, 5, 10,
      10, 20, 30,
    ]);
    const { summary } = summarize(d, 2, 3, ages);
    expect(summary.runOutProbability).toBe(0);
  });
});
