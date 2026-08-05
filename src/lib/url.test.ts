import { describe, expect, it } from 'vitest';
import { parseParams, serializeParams } from './url';
import { DEFAULT_PARAMS, type Params } from './types';

describe('url codec', () => {
  it('round-trips defaults', () => {
    expect(parseParams(serializeParams(DEFAULT_PARAMS))).toEqual(DEFAULT_PARAMS);
  });

  it('round-trips a custom params object', () => {
    const p: Params = {
      ...DEFAULT_PARAMS,
      currentAge: 35,
      endAge: 90,
      annualSaving: 60000,
      expectedReturn: 6.5,
      volatility: 12,
      inflation: 2.5,
      simCount: 20000,
      seed: 99,
      display: 'nominal',
      showPaths: false,
    };
    expect(parseParams(serializeParams(p))).toEqual(p);
  });

  it('tolerates garbage and partial query strings', () => {
    const p = parseParams(
      '?age=abc&bal=1e999&unit=banana&paths=maybe&horizon=88',
      DEFAULT_PARAMS,
    );
    expect(p.currentAge).toBe(DEFAULT_PARAMS.currentAge);
    expect(p.initialBalance).toBe(DEFAULT_PARAMS.initialBalance);
    expect(p.display).toBe('nominal');
    expect(p.showPaths).toBe(true);
    expect(p.endAge).toBe(88);
  });

  it('handles an empty search string', () => {
    expect(parseParams('')).toEqual(DEFAULT_PARAMS);
  });

  it('clamps out-of-range values to field bounds', () => {
    const p = parseParams('?age=999&horizon=9999&ret=99&sims=999999', DEFAULT_PARAMS);
    expect(p.currentAge).toBe(120);
    expect(p.endAge).toBe(120);
    expect(p.expectedReturn).toBe(20);
    expect(p.simCount).toBe(50000);
  });

  it('clamps an empty numeric value to the field minimum', () => {
    const p = parseParams('?age=', DEFAULT_PARAMS);
    expect(p.currentAge).toBe(1);
  });

  it('normalizes finite values to field steps and integer seeds', () => {
    const p = parseParams(
      '?age=30.4&horizon=31.6&sims=500.5&vol=12.24&seed=42.9',
      DEFAULT_PARAMS,
    );
    expect(p.currentAge).toBe(30);
    expect(p.endAge).toBe(32);
    expect(p.simCount).toBe(500);
    expect(p.volatility).toBe(12);
    expect(p.seed).toBe(43);

    expect(parseParams('?seed=-1e308', DEFAULT_PARAMS).seed).toBe(0);
  });
});
