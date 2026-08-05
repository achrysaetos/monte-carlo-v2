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
