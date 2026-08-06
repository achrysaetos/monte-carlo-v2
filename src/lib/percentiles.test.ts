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
    expect(bands[0]).toEqual({
      age: 30,
      p5: 100,
      p10: 100,
      p25: 200,
      p50: 300,
      p75: 400,
      p90: 500,
      p95: 500,
    });
    expect(bands[2]).toEqual({
      age: 32,
      p5: 80,
      p10: 80,
      p25: 220,
      p50: 360,
      p75: 480,
      p90: 520,
      p95: 520,
    });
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

  it('rejects non-integral or mismatched dimensions', () => {
    expect(() => summarize(data, 4.5, steps, ages)).toThrow(/integer/);
    expect(() => summarize(data, 5, 3.5, ages)).toThrow(/integer/);
    expect(() => summarize(data, 5, 4, ages)).toThrow(/ages/);
  });

  it('keeps percentile bands ordered for unsorted columns', () => {
    const values = [91, 4, 58, 17, 73, 29, 86, 42, 11, 65];
    const d = new Float64Array(values.flatMap((value) => [value, value + 1]));
    const { bands } = summarize(d, values.length, 2, [30, 31]);
    for (const band of bands) {
      expect(band.p5).toBeLessThanOrEqual(band.p10);
      expect(band.p10).toBeLessThanOrEqual(band.p25);
      expect(band.p25).toBeLessThanOrEqual(band.p50);
      expect(band.p50).toBeLessThanOrEqual(band.p75);
      expect(band.p75).toBeLessThanOrEqual(band.p90);
      expect(band.p90).toBeLessThanOrEqual(band.p95);
    }
  });
});

describe('summarize with home equity', () => {
  it('shifts bands by equity at every age', () => {
    const d = new Float64Array([
      100, 200,
      300, 400,
      500, 600,
    ]);
    const { bands } = summarize(d, 3, 2, [30, 31], [0, 50]);
    expect(bands[0].p50).toBe(300);
    expect(bands[1].p50).toBe(450);
    expect(bands[1].p95).toBe(650);
  });

  it('does not count a zero portfolio as run-out while equity is positive', () => {
    const d = new Float64Array([100, 0, 100, 0]);
    const { summary } = summarize(d, 2, 2, [30, 31], [10, 10]);
    expect(summary.runOutProbability).toBe(0);
  });

  it('counts net worth at or below zero as run-out', () => {
    const d = new Float64Array([100, 0, 100, 0]);
    const { summary } = summarize(d, 2, 2, [30, 31], [10, -5]);
    expect(summary.runOutProbability).toBe(1);
  });

  it('keeps the zero-portfolio rule without equity', () => {
    const d = new Float64Array([100, 0, 100, 5]);
    const { summary } = summarize(d, 2, 2, [30, 31]);
    expect(summary.runOutProbability).toBe(0.5);
  });
});
