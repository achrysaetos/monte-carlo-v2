import type { EChartsOption } from 'echarts';
import { toUnit } from './convert';
import { formatMoney } from './format';
import type { BandPoint, Unit } from './types';

export interface FanViewData {
  ages: number[];
  bands: BandPoint[];
  samplePaths: number[][];
  inflationFactors: number[];
  display: Unit;
  showPaths: boolean;
}

const INK = '#0e0f13';
const ACCENT = '#5a52e0';
const ROSE = '#e6467f';

export function buildFanOption(view: FanViewData): EChartsOption {
  const { ages, bands, display, showPaths } = view;
  const at = (i: number, key: 'p5' | 'p25' | 'p50' | 'p75' | 'p95'): number =>
    toUnit([bands[i][key]], [view.inflationFactors[i]], display)[0];
  const p5 = ages.map((_, i) => at(i, 'p5'));
  const p25 = ages.map((_, i) => at(i, 'p25'));
  const p50 = ages.map((_, i) => at(i, 'p50'));
  const p75 = ages.map((_, i) => at(i, 'p75'));
  const p95 = ages.map((_, i) => at(i, 'p95'));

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

  const sampleSeries = showPaths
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

  const option: EChartsOption = {
    animation: false,
    grid: { left: 72, right: 20, top: 40, bottom: 44 },
    xAxis: [
      {
        type: 'category',
        boundaryGap: false,
        data: ages,
        axisLabel: {
          color: '#9a9fa7',
          fontFamily: 'Inter Variable',
          fontSize: 11,
          formatter: (value: string, index: number) => (index === 0 ? `Age ${value}` : `${value}`),
        },
        axisLine: { lineStyle: { color: '#f0efee' } },
        axisTick: { show: false },
      },
    ],
    yAxis: {
      type: 'value',
      axisLabel: {
        color: '#9a9fa7',
        fontFamily: 'Inter Variable',
        fontSize: 11,
        formatter: (value: number) => formatMoney(value),
      },
      splitLine: { lineStyle: { color: '#f0efee' } },
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'cross',
        lineStyle: { color: '#d0d2d8', type: 'dashed' },
        label: { backgroundColor: INK },
      },
      formatter: (raw: unknown) => {
        const params = raw as Array<{ dataIndex: number }>;
        const i = params[0]?.dataIndex ?? 0;
        return [
          `<b>${ages[i]} years old</b>`,
          `Median ${formatMoney(p50[i])}`,
          `90% band ${formatMoney(p5[i])} – ${formatMoney(p95[i])}`,
        ].join('<br/>');
      },
    },
    series: [
      ...sampleSeries,
      {
        name: 'p5',
        type: 'line',
        stack: 'fan',
        data: p5,
        showSymbol: false,
        lineStyle: { color: ACCENT, width: 1, opacity: 0.5 },
        areaStyle: { color: ACCENT, opacity: 0 },
        silent: true,
        emphasis: { disabled: true },
        tooltip: { show: false },
      },
      gapSeries('p5–p25', p25, p5, 0.1),
      gapSeries('p25–p50', p50, p25, 0.09),
      gapSeries('p50–p75', p75, p50, 0.08),
      gapSeries('p75–p95', p95, p75, 0.07),
      {
        name: 'Median',
        type: 'line',
        data: p50,
        showSymbol: false,
        lineStyle: { color: INK, width: 2 },
        z: 10,
        tooltip: { show: false },
      },
    ],
  };
  return option;
}
