import { describe, expect, it } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useSimulation } from './useSimulation';
import { DEFAULT_PARAMS } from '../lib/types';
import { annualHomePayment } from '../lib/home';

describe('useSimulation', () => {
  it('runs the engine and returns bands plus summary', async () => {
    const { result } = renderHook((p) => useSimulation(p), {
      initialProps: DEFAULT_PARAMS,
    });
    await waitFor(() => expect(result.current.error).toBeNull());
    await waitFor(() => expect(result.current.result).toBeDefined());
    expect(result.current.result!.ages).toEqual(
      Array.from({ length: 36 }, (_, i) => 25 + i),
    );
    expect(result.current.result!.bands).toHaveLength(36);
    expect(result.current.result!.summary.medianAtEnd).toBeGreaterThan(0);
  });

  it('errors for an invalid horizon', async () => {
    const { result } = renderHook((p) => useSimulation(p), {
      initialProps: { ...DEFAULT_PARAMS, endAge: 20 },
    });
    await waitFor(() => expect(result.current.error).toBe('Set your forecast horizon'));
    expect(result.current.result).toBeUndefined();
  });

  it('recomputes after a seed change', async () => {
    const { result, rerender } = renderHook((p) => useSimulation(p), {
      initialProps: DEFAULT_PARAMS,
    });
    await waitFor(() => expect(result.current.result).toBeDefined());
    const firstMedian = result.current.result!.summary.medianAtEnd;
    rerender({ ...DEFAULT_PARAMS, seed: 999 });
    await waitFor(() =>
      expect(result.current.result!.summary.medianAtEnd).not.toBe(firstMedian),
    );
  });

  it('does not recompute on display-only changes', async () => {
    const { result, rerender } = renderHook((p) => useSimulation(p, 50), {
      initialProps: DEFAULT_PARAMS,
    });
    await waitFor(() => expect(result.current.result).toBeDefined());
    const before = result.current.result!.summary.medianAtEnd;
    rerender({ ...DEFAULT_PARAMS, display: 'nominal', overlay: 'off' });
    await waitFor(() => expect(result.current.pending).toBe(false));
    expect(result.current.result!.summary.medianAtEnd).toBe(before);
  });

  it('does not rerun the nominal engine when inflation changes', async () => {
    const { result, rerender } = renderHook((p) => useSimulation(p, 50), {
      initialProps: DEFAULT_PARAMS,
    });
    await waitFor(() => expect(result.current.result).toBeDefined());
    const firstResult = result.current.result;

    rerender({ ...DEFAULT_PARAMS, inflation: 4 });
    await waitFor(() => expect(result.current.pending).toBe(false));

    expect(result.current.result).toBe(firstResult);
  });

  it('recomputes when a retirement saving changes', async () => {
    const { result, rerender } = renderHook((p) => useSimulation(p, 10), {
      initialProps: { ...DEFAULT_PARAMS, retire: true, retirementAge: 26, retirementSpending: 20_000 },
    });
    await waitFor(() => expect(result.current.result).toBeDefined());
    const firstMedian = result.current.result!.summary.medianAtEnd;
    rerender({ ...DEFAULT_PARAMS, retire: true, retirementAge: 26, retirementSpending: 20_000, retirementSaving: 30_000 });
    await waitFor(() =>
      expect(result.current.result!.summary.medianAtEnd).not.toBe(firstMedian),
    );
  });

  it('surfaces simulation failures instead of throwing from the timer', async () => {
    const { result } = renderHook((p) => useSimulation(p, 10), {
      initialProps: { ...DEFAULT_PARAMS, endAge: 31.5 },
    });

    await waitFor(() => expect(result.current.error).toBe('Unable to calculate this forecast'));
    expect(result.current.pending).toBe(false);
  });
});

const HOME_PARAMS = {
  ...DEFAULT_PARAMS,
  currentAge: 30,
  endAge: 40,
  buyHome: true,
  homeAge: 30,
  homePrice: 450_000,
  downPct: 20,
  homeRate: 6.5,
  homeTerm: 30,
  homeAppreciation: 3,
  homeUpkeep: 1.5,
};

describe('useSimulation with home', () => {
  it('carries the home equity schedule and portfolio bands', async () => {
    const { result } = renderHook((p) => useSimulation(p, 10), {
      initialProps: HOME_PARAMS,
    });
    await waitFor(() => expect(result.current.result).toBeDefined());
    const r = result.current.result!;
    expect(r.homeEquity).toHaveLength(11);
    expect(r.homeEquity[0]).toBeCloseTo(0, 4);
    expect(r.remainingLoan[0]).toBeCloseTo(0, 4);
    expect(r.bands[0].p50).toBeCloseTo(DEFAULT_PARAMS.initialBalance, 4);
    expect(r.samplePaths[0][0]).toBeCloseTo(DEFAULT_PARAMS.initialBalance, 4);
    const principal = 450_000 * 0.8;
    const i = 0.065 / 12;
    const monthly = annualHomePayment(HOME_PARAMS) / 12;
    const balance =
      principal * Math.pow(1 + i, 12) - monthly * ((Math.pow(1 + i, 12) - 1) / i);
    expect(r.homeEquity[1]).toBeCloseTo(450_000 * 1.03 - balance, 4);
    expect(r.remainingLoan[1]).toBeCloseTo(balance, 4);
  });

  it('recomputes when a home param changes', async () => {
    const { result, rerender } = renderHook((p) => useSimulation(p, 10), {
      initialProps: HOME_PARAMS,
    });
    await waitFor(() => expect(result.current.result).toBeDefined());
    rerender({ ...HOME_PARAMS, homePrice: 500_000 });
    await waitFor(() => {
      const principal = 500_000 * 0.8;
      const i = 0.065 / 12;
      const monthly = annualHomePayment({ ...HOME_PARAMS, homePrice: 500_000 }) / 12;
      const balance =
        principal * Math.pow(1 + i, 12) - monthly * ((Math.pow(1 + i, 12) - 1) / i);
      expect(result.current.result!.homeEquity[1]).toBeCloseTo(500_000 * 1.03 - balance, 4);
    });
  });

  it('counts only the portfolio in net worth: the purchase drains cash', async () => {
    const { result } = renderHook((p) => useSimulation(p, 10), {
      initialProps: {
        ...HOME_PARAMS,
        initialBalance: 1_000_000,
        expectedReturn: 0,
        volatility: 0,
        homeRate: 0,
        homeAppreciation: 0,
        homeUpkeep: 0,
        annualSaving: 0,
        annualSpending: 0,
      },
    });
    await waitFor(() => expect(result.current.result).toBeDefined());
    const r = result.current.result!;
    expect(r.bands[0].p50).toBeCloseTo(1_000_000, 4);
    expect(r.bands[1].p50).toBeCloseTo(898_000, 4);
    expect(r.bands[2].p50).toBeCloseTo(886_000, 4);
  });
});
