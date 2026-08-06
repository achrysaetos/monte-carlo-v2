import { lazy, Suspense, useMemo } from 'react';
import { buildFanOption } from '../lib/buildFanOption';
import type { Overlay, SimulationResult, Unit } from '../lib/types';

const EChart = lazy(() => import('./EChart'));

export interface FanChartProps {
  result: SimulationResult;
  inflationFactors: number[];
  display: Unit;
  overlay: Overlay;
}

export default function FanChart({ result, inflationFactors, display, overlay }: FanChartProps) {
  const option = useMemo(
    () =>
      buildFanOption({
        ages: result.ages,
        bands: result.bands,
        samplePaths: result.samplePaths,
        inflationFactors,
        display,
        overlay,
      }),
    [result, inflationFactors, display, overlay],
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
