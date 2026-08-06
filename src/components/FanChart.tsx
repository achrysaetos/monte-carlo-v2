import { lazy, Suspense, useMemo } from 'react';
import { buildFanOption } from '../lib/buildFanOption';
import type { SimulationResult, Unit } from '../lib/types';

const EChart = lazy(() => import('./EChart'));

export interface FanChartProps {
  result: SimulationResult;
  inflationFactors: number[];
  display: Unit;
  showPaths: boolean;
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
            className="flex h-[390px] w-full items-center justify-center text-[12px] text-muted"
          >
            Loading chart…
          </div>
        }
      >
        <div className="[&>div]:!h-[390px]">
          <EChart option={option} />
        </div>
      </Suspense>
    </>
  );
}
