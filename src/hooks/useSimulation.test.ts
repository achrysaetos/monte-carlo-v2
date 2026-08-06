import { describe, expect, it } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useSimulation } from './useSimulation';
import { DEFAULT_PARAMS } from '../lib/types';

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
    rerender({ ...DEFAULT_PARAMS, display: 'nominal', showPaths: false });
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
  it('carries the home schedule and net-worth bands', async () => {
    const { result } = renderHook((p) => useSimulation(p, 10), {
      initialProps: HOME_PARAMS,
    });
    await waitFor(() => expect(result.current.result).toBeDefined());
    const r = result.current.result!;
    expect(r.homeValue).toHaveLength(11);
    expect(r.homeValue[0]).toBeCloseTo(450_000, 4);
    expect(r.remainingLoan[0]).toBeCloseTo(360_000, 4);
    const equity0 = 450_000 - 360_000;
    expect(r.bands[0].p50).toBeCloseTo(DEFAULT_PARAMS.initialBalance + equity0, 4);
    expect(r.samplePaths[0][0]).toBeCloseTo(DEFAULT_PARAMS.initialBalance + equity0, 4);
  });

  it('recomputes when a home param changes', async () => {
    const { result, rerender } = renderHook((p) => useSimulation(p, 10), {
      initialProps: HOME_PARAMS,
    });
    await waitFor(() => expect(result.current.result).toBeDefined());
    rerender({ ...HOME_PARAMS, homePrice: 500_000 });
    await waitFor(() => expect(result.current.result!.homeValue[0]).toBeCloseTo(500_000, 4));
  });
});
