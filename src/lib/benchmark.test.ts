import { describe, expect, it } from 'vitest';
import { BENCHMARK_AGES, BENCHMARK_HEADER, BENCHMARK_SERIES, benchmarkValueAt, FX_RATE } from './benchmark';

describe('benchmark data', () => {
  it('parses the bundled CSV into ages 22..80', () => {
    expect(BENCHMARK_AGES).toHaveLength(59);
    expect(BENCHMARK_AGES[0]).toBe(22);
    expect(BENCHMARK_AGES.at(-1)).toBe(80);
    for (let i = 1; i < BENCHMARK_AGES.length; i++) {
      expect(BENCHMARK_AGES[i]).toBe(BENCHMARK_AGES[i - 1] + 1);
    }
  });

  it('handles quoted header commas and keeps USD columns intact', () => {
    expect(BENCHMARK_SERIES.map((s) => s.label)).toEqual([
      'U.S. top 10%', 'U.S. top 1%', 'China top 10%', 'China top 1%',
    ]);
    expect(BENCHMARK_SERIES.map((s) => s.vintage)).toEqual(['2022', '2022', '2018', '2018']);
    expect(BENCHMARK_SERIES[0].values.get(22)).toBe(200_000);
    expect(BENCHMARK_SERIES[0].values.get(80)).toBe(2_680_000);
    expect(BENCHMARK_SERIES[1].values.get(50)).toBe(11_200_000);
  });

  it('converts CNY columns to USD at the fixed rate', () => {
    const cn10 = BENCHMARK_SERIES[2].values;
    expect(cn10.get(22)).toBeCloseTo(1_330_000 / FX_RATE, 4);
    expect(cn10.get(80)).toBeCloseTo(1_320_000 / FX_RATE, 4);
  });

  it('returns nulls outside the benchmark age range', () => {
    expect(benchmarkValueAt(21)).toEqual([null, null, null, null]);
    expect(benchmarkValueAt(81)).toEqual([null, null, null, null]);
    expect(benchmarkValueAt(50)).toEqual([
      2_040_000, 11_200_000, 1_850_000 / FX_RATE, 9_900_000 / FX_RATE,
    ]);
  });
});

describe('benchmark header parsing', () => {
  it('parses the quoted header fields with commas intact', () => {
    expect(BENCHMARK_HEADER).toEqual([
      'Age',
      'U.S. top 10% (USD, 2022)',
      'U.S. top 1% (USD, 2022)',
      'China top 10% (CNY, 2018)',
      'China top 1% (CNY, 2018)',
    ]);
  });
});
