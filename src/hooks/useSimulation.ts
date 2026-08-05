import { useEffect, useMemo, useRef, useState } from 'react';
import {
  extractSamplePaths,
  simulate,
  type EngineParams,
} from '../lib/simulate';
import { summarize } from '../lib/percentiles';
import type { Params, SimulationResult } from '../lib/types';

export interface SimulationState {
  result: SimulationResult | undefined;
  error: string | null;
  pending: boolean;
}

export function useSimulation(params: Params, debounceMs = 150): SimulationState {
  const [state, setState] = useState<SimulationState>({
    result: undefined,
    error: null,
    pending: true,
  });
  const timer = useRef<number | undefined>(undefined);

  const engineParams = useMemo<EngineParams>(
    () => ({
      currentAge: params.currentAge,
      endAge: params.endAge,
      initialBalance: params.initialBalance,
      annualSaving: params.annualSaving,
      annualSpending: params.annualSpending,
      expectedReturn: params.expectedReturn,
      volatility: params.volatility,
      simCount: params.simCount,
      seed: params.seed,
    }),
    [
      params.currentAge,
      params.endAge,
      params.initialBalance,
      params.annualSaving,
      params.annualSpending,
      params.expectedReturn,
      params.volatility,
      params.simCount,
      params.seed,
    ],
  );

  useEffect(() => {
    if (engineParams.endAge <= engineParams.currentAge) {
      setState({ result: undefined, error: 'Set your forecast horizon', pending: false });
      return;
    }
    setState((prev) => ({ ...prev, pending: true }));
    timer.current = window.setTimeout(() => {
      try {
        const res = simulate(engineParams);
        const ages: number[] = [];
        for (let a = engineParams.currentAge; a <= engineParams.endAge; a++) ages.push(a);
        const { bands, summary } = summarize(res.data, res.simCount, res.steps, ages);
        setState({
          result: {
            ages,
            bands,
            summary,
            samplePaths: extractSamplePaths(res),
          },
          error: null,
          pending: false,
        });
      } catch {
        setState({
          result: undefined,
          error: 'Unable to calculate this forecast',
          pending: false,
        });
      }
    }, debounceMs);
    return () => window.clearTimeout(timer.current);
  }, [engineParams, debounceMs]);

  return state;
}
