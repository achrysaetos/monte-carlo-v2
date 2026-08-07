import { describe, expect, it } from 'vitest';
import { buildFanOption, BENCHMARK_STYLE } from './buildFanOption';

const view = {
  ages: [30, 31],
  bands: [
    { age: 30, p5: 100, p10: 150, p25: 200, p50: 300, p75: 400, p90: 450, p95: 500 },
    { age: 31, p5: 110, p10: 160, p25: 220, p50: 330, p75: 440, p90: 490, p95: 550 },
  ],
  samplePaths: [
    [100, 300],
    [200, 150],
  ],
  inflationFactors: [1, 1.1],
  display: 'real' as const,
  overlay: 'paths' as const,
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

  it('drops sample path series when overlay is off', () => {
    const opt = buildFanOption({ ...view, overlay: 'off' }) as unknown as {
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

  it('pins the tooltip to the right and lists every band at the hovered age', () => {
    const opt = buildFanOption(view) as unknown as {
      tooltip: {
        position: string;
        formatter: (raw: unknown) => string;
      };
    };
    expect(opt.tooltip.position).toBe('right');
    const html = opt.tooltip.formatter([{ dataIndex: 1 }]);
    for (const expected of ['P5', 'P10', 'P25', 'P50', 'P75', 'P90', 'P95']) {
      expect(html).toContain(expected);
    }
    expect(html).toContain('Age 31');
  });
});

describe('buildFanOption benchmark overlay', () => {
  const benchView = { ...view, overlay: 'bench' as const };

  it('renders the four benchmark lines when overlay is bench', () => {
    const opt = buildFanOption(benchView) as unknown as { series: { name?: string; silent?: boolean }[] };
    const names = opt.series.map((s) => s.name);
    for (const label of ['U.S. top 10%', 'U.S. top 1%', 'China top 10%', 'China top 1%']) {
      expect(names).toContain(label);
    }
    const bench = opt.series.filter((s) => s.name === 'U.S. top 10%')[0];
    expect(bench?.silent).toBe(true);
  });

  it('drops benchmark lines unless overlay is bench', () => {
    for (const overlay of ['off', 'paths'] as const) {
      const opt = buildFanOption({ ...view, overlay }) as unknown as { series: { name?: string }[] };
      expect(opt.series.some((s) => s.name === 'U.S. top 10%')).toBe(false);
    }
  });

  it('shows null gaps outside the benchmark age range', () => {
    const opt = buildFanOption({
      ...view, overlay: 'bench',
      ages: [20, 21, 22, 80, 81],
      bands: Array(5).fill(view.bands[0]),
      inflationFactors: Array(5).fill(1),
    }) as unknown as { series: { name: string; data: (number | null)[] }[] };
    const us10 = opt.series.find((s) => s.name === 'U.S. top 10%')!;
    expect(us10.data).toEqual([null, null, 200_000, 2_680_000, null]);
  });

  it('defines a style per benchmark id', () => {
    expect(BENCHMARK_STYLE).toEqual({
      us10: { color: '#2563eb', type: 'dashed' },
      us1: { color: '#2563eb', type: 'solid' },
      cn10: { color: '#dc2626', type: 'dashed' },
      cn1: { color: '#dc2626', type: 'solid' },
    });
  });
});

describe('buildFanOption overlay tooltips', () => {
  it('shows the median plus benchmark values in bench mode', () => {
    const opt = buildFanOption({ ...view, overlay: 'bench' }) as unknown as {
      tooltip: { formatter: (raw: unknown) => string };
    };
    const html = opt.tooltip.formatter([{ dataIndex: 1 }]);
    expect(html).toContain('Age 31');
    expect(html).toContain('Median');
    expect(html).toContain('U.S. top 10% (2022)');
    expect(html).toContain('China top 1% (2018)');
    expect(html).toContain('$300'); // median at age 31, real display: 330 / 1.1
    expect(html).toContain('$480K'); // U.S. top 10% at age 31 from the CSV
    expect(html).not.toContain('P5');
    expect(html).not.toContain('P95');
  });

  it('lists the 1% benchmark lines above the 10% lines in the tooltip', () => {
    const opt = buildFanOption({ ...view, overlay: 'bench' }) as unknown as {
      tooltip: { formatter: (raw: unknown) => string };
    };
    const html = opt.tooltip.formatter([{ dataIndex: 1 }]);
    expect(html.indexOf('U.S. top 1%')).toBeLessThan(html.indexOf('U.S. top 10%'));
    expect(html.indexOf('China top 1%')).toBeLessThan(html.indexOf('China top 10%'));
  });

  it('shows only the median in off mode', () => {
    const opt = buildFanOption({ ...view, overlay: 'off' }) as unknown as {
      tooltip: { formatter: (raw: unknown) => string };
    };
    const html = opt.tooltip.formatter([{ dataIndex: 0 }]);
    expect(html).toContain('Age 30');
    expect(html).toContain('Median');
    expect(html).toContain('$300'); // median at age 30, real display: 300 / 1
    expect(html).not.toContain('P5');
    expect(html).not.toContain('U.S.');
  });
});
