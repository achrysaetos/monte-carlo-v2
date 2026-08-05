import { lazy, Suspense, useMemo } from 'react';
import { buildFanOption } from '../lib/buildFanOption';
import { toUnit } from '../lib/convert';
import { formatMoney } from '../lib/format';
import type { BandPoint, SimulationResult, Unit } from '../lib/types';

const EChart = lazy(() => import('./EChart'));

export interface FanChartProps {
  result: SimulationResult;
  inflationFactors: number[];
  display: Unit;
  showPaths: boolean;
}

interface ForecastTableProps {
  bands: BandPoint[];
  inflationFactors: number[];
  display: Unit;
}

function ForecastTable({ bands, inflationFactors, display }: ForecastTableProps) {
  return (
    <details className="mt-3 rounded-lg border border-hairline bg-white text-[11.5px] text-muted">
      <summary className="cursor-pointer px-3 py-2 font-medium text-ink">View chart data</summary>
      <div className="max-h-56 overflow-auto px-3 pb-3">
        <table
          aria-label="Forecast values by age"
          className="w-full border-collapse text-right"
        >
          <caption className="sr-only">Forecast values by age</caption>
          <thead>
            <tr className="border-b border-hairline text-left text-[10px] uppercase tracking-[0.08em] text-faint">
              <th scope="col" className="py-1 pr-3">Age</th>
              <th scope="col" className="py-1 pr-3">5th</th>
              <th scope="col" className="py-1 pr-3">Median</th>
              <th scope="col" className="py-1">95th</th>
            </tr>
          </thead>
          <tbody>
            {bands.map((band, index) => {
              const factor = inflationFactors[index] ?? 1;
              const [p5, p50, p95] = toUnit(
                [band.p5, band.p50, band.p95],
                [factor, factor, factor],
                display,
              );
              return (
                <tr key={band.age} className="border-b border-hairline/70 last:border-0">
                  <th
                    scope="row"
                    className="py-1 pr-3 text-left font-medium text-ink"
                  >
                    {band.age}
                  </th>
                  <td className="py-1 pr-3 tnum">{formatMoney(p5)}</td>
                  <td className="py-1 pr-3 tnum">{formatMoney(p50)}</td>
                  <td className="py-1 tnum">{formatMoney(p95)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </details>
  );
}

export default function FanChart({ result, inflationFactors, display, showPaths }: FanChartProps) {
  const option = useMemo(
    () =>
      buildFanOption({
        ages: result.ages,
        bands: result.bands,
        samplePaths: result.samplePaths,
        inflationFactors,
        display,
        showPaths,
      }),
    [result, inflationFactors, display, showPaths],
  );
  return (
    <>
      <Suspense
        fallback={
          <div
            role="img"
            aria-label="Net worth fan chart"
            className="flex h-[420px] w-full items-center justify-center text-[12px] text-muted"
          >
            Loading chart…
          </div>
        }
      >
        <EChart option={option} />
      </Suspense>
      <ForecastTable bands={result.bands} inflationFactors={inflationFactors} display={display} />
    </>
  );
}
