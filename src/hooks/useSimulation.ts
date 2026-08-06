import { useEffect, useMemo, useRef, useState } from 'react';
import {
  extractSamplePaths,
  simulate,
  type EngineParams,
} from '../lib/simulate';
import { summarize } from '../lib/percentiles';
import { homeSchedule } from '../lib/home';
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
      buyHome: params.buyHome,
      homeAge: params.homeAge,
      homePrice: params.homePrice,
      downPct: params.downPct,
      homeRate: params.homeRate,
      homeTerm: params.homeTerm,
      homeAppreciation: params.homeAppreciation,
      homeUpkeep: params.homeUpkeep,
      retire: params.retire,
      retirementAge: params.retirementAge,
      retirementSaving: params.retirementSaving,
      retirementSpending: params.retirementSpending,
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
      params.buyHome,
      params.homeAge,
      params.homePrice,
      params.downPct,
      params.homeRate,
      params.homeTerm,
      params.homeAppreciation,
      params.homeUpkeep,
      params.retire,
      params.retirementAge,
      params.retirementSaving,
      params.retirementSpending,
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
        const { homeValue, remainingLoan } = homeSchedule(engineParams, res.steps);
        const equity =
          homeValue.length > 0 ? homeValue.map((v, i) => v - remainingLoan[i]) : undefined;
        const { bands, summary } = summarize(res.data, res.simCount, res.steps, ages, equity);
        const samplePaths = extractSamplePaths(res).map((row) =>
          row.map((v, t) => v + (equity?.[t] ?? 0)),
        );
        setState({
          result: {
            ages,
            bands,
            summary,
            samplePaths,
            homeValue,
            remainingLoan,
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
