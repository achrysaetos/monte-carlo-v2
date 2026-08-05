import { describe, expect, it } from 'vitest';
import { buildFanOption } from './buildFanOption';

const view = {
  ages: [30, 31],
  bands: [
    { age: 30, p5: 100, p25: 200, p50: 300, p75: 400, p95: 500 },
    { age: 31, p5: 110, p25: 220, p50: 330, p75: 440, p95: 550 },
  ],
  samplePaths: [
    [100, 300],
    [200, 150],
  ],
  inflationFactors: [1, 1.1],
  display: 'real' as const,
  showPaths: true,
};

describe('buildFanOption', () => {
  it('x-axis carries the ages', () => {
    const opt = buildFanOption(view) as unknown as { xAxis: { data: number[] }[] };
    expect(opt.xAxis[0].data).toEqual([30, 31]);
  });

  it('stacked fan series sum to the real p95 at every age', () => {
    const opt = buildFanOption(view) as unknown as { series: { stack?: string; data: number[] }[] };
    const fan = opt.series.filter((s) => s.stack === 'fan');
    const totals = view.ages.map((_, i) => fan.reduce((sum, s) => sum + (s.data[i] ?? 0), 0));
    expect(totals).toEqual([500, 500]);
  });

  it('median line uses real-adjusted values', () => {
    const opt = buildFanOption(view) as unknown as { series: { name?: string; data: number[] }[] };
    const median = opt.series.find((s) => s.name === 'Median');
    expect(median?.data).toEqual([300, 300]);
  });

  it('drops sample path series when showPaths is false', () => {
    const opt = buildFanOption({ ...view, showPaths: false }) as unknown as {
      series: { name?: string }[];
    };
    const paths = opt.series.filter((s) => s.name?.startsWith('path'));
    expect(paths).toHaveLength(0);
  });

  it('keeps nominal values when display is nominal', () => {
    const opt = buildFanOption({ ...view, display: 'nominal' }) as unknown as {
      series: { name?: string; data: number[] }[];
    };
    const median = opt.series.find((s) => s.name === 'Median');
    expect(median?.data).toEqual([300, 330]);
  });
});
