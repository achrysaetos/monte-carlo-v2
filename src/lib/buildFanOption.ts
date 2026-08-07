import type { EChartsOption } from 'echarts';
import { toUnit } from './convert';
import { formatMoney } from './format';
import { BAND_KEYS } from './percentiles';
import { BENCHMARK_SERIES, benchmarkValueAt, type BenchmarkSeries } from './benchmark';
import type { BandPoint, Overlay, Unit } from './types';

export interface FanViewData {
  ages: number[];
  bands: BandPoint[];
  samplePaths: number[][];
  inflationFactors: number[];
  display: Unit;
  overlay: Overlay;
}

const INK = '#0e0f13';
const ACCENT = '#5a52e0';
const ROSE = '#e6467f';
const BLUE = '#2563eb';
const RED = '#dc2626';

const BAND_OPACITY: Record<(typeof BAND_KEYS)[number], number> = {
  p5: 0.12,
  p10: 0.11,
  p25: 0.09,
  p50: 0.08,
  p75: 0.09,
  p90: 0.11,
  p95: 0.12,
};

export const BENCHMARK_STYLE: Record<BenchmarkSeries['id'], { color: string; type: 'dashed' | 'solid' }> = {
  us10: { color: BLUE, type: 'dashed' },
  us1: { color: BLUE, type: 'solid' },
  cn10: { color: RED, type: 'dashed' },
  cn1: { color: RED, type: 'solid' },
};

export function buildFanOption(view: FanViewData): EChartsOption {
  const { ages, bands, display, overlay } = view;
  const at = (i: number, key: (typeof BAND_KEYS)[number]): number =>
    toUnit([bands[i][key]], [view.inflationFactors[i]], display)[0];

  const seriesData: Record<(typeof BAND_KEYS)[number], number[]> = {
    p5: ages.map((_, i) => at(i, 'p5')),
    p10: ages.map((_, i) => at(i, 'p10')),
    p25: ages.map((_, i) => at(i, 'p25')),
    p50: ages.map((_, i) => at(i, 'p50')),
    p75: ages.map((_, i) => at(i, 'p75')),
    p90: ages.map((_, i) => at(i, 'p90')),
    p95: ages.map((_, i) => at(i, 'p95')),
  };

  const gapSeries = (name: string, hi: number[], lo: number[], opacity: number) => ({
    name,
    type: 'line' as const,
    stack: 'fan' as const,
    data: hi.map((h, i) => h - lo[i]),
    showSymbol: false,
    lineStyle: { width: 0 },
    areaStyle: { color: ACCENT, opacity },
    silent: true,
    emphasis: { disabled: true },
  });

  const sampleSeries =
    overlay === 'paths'
      ? view.samplePaths.map((row, idx) => ({
        name: `path ${idx}`,
        type: 'line' as const,
        data: toUnit(row, view.inflationFactors, display),
        showSymbol: false,
        lineStyle: { color: ROSE, width: 1, opacity: 0.25 },
        silent: true,
        emphasis: { disabled: true },
        tooltip: { show: false },
      }))
    : [];

  const benchmarkSeries =
    overlay === 'bench'
      ? BENCHMARK_SERIES.map((series, i) => {
        const style = BENCHMARK_STYLE[series.id];
        return {
          name: series.label,
          type: 'line' as const,
          data: ages.map((age) => benchmarkValueAt(age)[i]),
          showSymbol: false,
          lineStyle: {
            color: style.color,
            width: style.type === 'dashed' ? 1 : 1.5,
            type: style.type,
          },
          silent: true,
          emphasis: { disabled: true },
          tooltip: { show: false },
        };
      })
      : [];

  const option: EChartsOption = {
    animation: false,
    grid: { left: 54, right: 18, top: 28, bottom: 42 },
    xAxis: [
      {
        type: 'category',
        boundaryGap: false,
        data: ages,
        axisLabel: {
          color: '#697187',
          fontFamily: 'Inter Variable',
          fontSize: 11,
          formatter: (value: string, index: number) => (index === 0 ? `Age ${value}` : `${value}`),
        },
        axisLine: { lineStyle: { color: '#e7e9f0' } },
        axisTick: { show: false },
      },
    ],
    yAxis: {
      type: 'value',
      axisLabel: {
        color: '#697187',
        fontFamily: 'Inter Variable',
        fontSize: 11,
        formatter: (value: number) => formatMoney(value),
      },
      splitLine: { lineStyle: { color: '#e7e9f0', type: 'dashed' } },
    },
    tooltip: {
      trigger: 'axis',
      position: 'right',
      axisPointer: {
        type: 'cross',
        lineStyle: { color: '#d0d2d8', type: 'dashed' },
        label: { backgroundColor: INK },
      },
      formatter: (raw: unknown) => {
        const params = raw as Array<{ dataIndex: number }>;
        const i = params[0]?.dataIndex ?? 0;
        const row = (label: string, value: string, bold = false) =>
          `<div style="display:flex;justify-content:space-between;gap:2rem;font-weight:${
            bold ? 600 : 400
          }"><span style="color:#9a9fa7">${label}</span><span style="text-align:right">${value}</span></div>`;
        const median = row('Median', formatMoney(seriesData.p50[i]), true);
        if (overlay === 'bench') {
          const rank = (id: BenchmarkSeries['id']): number =>
            (id.endsWith('1') ? 0 : 1) + (id.startsWith('cn') ? 2 : 0);
          const benchmarkRows = BENCHMARK_SERIES.map((series, si) => {
            const value = benchmarkValueAt(ages[i])[si];
            return {
              series,
              html: row(
                `${series.label} (${series.vintage})`,
                value === null ? '—' : formatMoney(value),
              ),
            };
          })
            .sort((a, b) => rank(a.series.id) - rank(b.series.id))
            .map((r) => r.html)
            .join('');
          return `<div style="min-width:110px"><b>Age ${ages[i]}</b>${median}${benchmarkRows}</div>`;
        }
        if (overlay === 'off') {
          return `<div style="min-width:110px"><b>Age ${ages[i]}</b>${median}</div>`;
        }
        const rows = BAND_KEYS.map((key) => {
          const isMedian = key === 'p50';
          const value = formatMoney(seriesData[key][i]);
          const label = key.replace('p', 'P');
          return row(label, value, isMedian);
        }).join('');
        return `<div style="min-width:110px"><b>Age ${ages[i]}</b>${rows}</div>`;
      },
    },
    series: [
      ...sampleSeries,
      ...benchmarkSeries,
      {
        name: 'p5',
        type: 'line',
        stack: 'fan',
        data: seriesData.p5,
        showSymbol: false,
        lineStyle: { color: ACCENT, width: 1, opacity: 0.5 },
        areaStyle: { color: ACCENT, opacity: 0 },
        silent: true,
        emphasis: { disabled: true },
        tooltip: { show: false },
      },
      gapSeries('p5–p10', seriesData.p10, seriesData.p5, BAND_OPACITY.p10),
      gapSeries('p10–p25', seriesData.p25, seriesData.p10, BAND_OPACITY.p25),
      gapSeries('p25–p50', seriesData.p50, seriesData.p25, BAND_OPACITY.p50),
      gapSeries('p50–p75', seriesData.p75, seriesData.p50, BAND_OPACITY.p75),
      gapSeries('p75–p90', seriesData.p90, seriesData.p75, BAND_OPACITY.p90),
      gapSeries('p90–p95', seriesData.p95, seriesData.p90, BAND_OPACITY.p95),
      {
        name: 'Median',
        type: 'line',
        data: seriesData.p50,
        showSymbol: false,
        lineStyle: { color: INK, width: 2 },
        z: 10,
        tooltip: { show: false },
      },
    ],
  };
  return option;
}
