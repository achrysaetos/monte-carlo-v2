import { useMemo } from 'react';
import { buildFanOption } from '../lib/buildFanOption';
import type { SimulationResult, Unit } from '../lib/types';
import EChart from './EChart';

export interface FanChartProps {
  result: SimulationResult;
  display: Unit;
  showPaths: boolean;
}

export default function FanChart({ result, display, showPaths }: FanChartProps) {
  const option = useMemo(
    () =>
      buildFanOption({
        ages: result.ages,
        bands: result.bands,
        samplePaths: result.samplePaths,
        inflationFactors: result.inflationFactors,
        display,
        showPaths,
      }),
    [result, display, showPaths],
  );
  return <EChart option={option} />;
}
