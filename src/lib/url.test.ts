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
      overlay: 'off',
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
    expect(p.overlay).toBe('paths');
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
    expect(p.currentAge).toBe(0);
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

describe('home and retirement codec', () => {
  it('round-trips home and retirement params', () => {
    const p: Params = {
      ...DEFAULT_PARAMS,
      buyHome: true,
      homeAge: 33,
      homePrice: 500_000,
      downPct: 15,
      homeRate: 6.25,
      homeTerm: 15,
      homeAppreciation: 4,
      homeUpkeep: 2,
      retire: true,
      retirementAge: 62,
      retirementSaving: 25_000,
      retirementSpending: 70_000,
    };
    expect(parseParams(serializeParams(p))).toEqual(p);
  });

  it('clamps and snaps new fields and parses toggles leniently', () => {
    const p = parseParams(
      '?home=true&hprice=1e12&hdown=150&happr=-50&hupk=99&retire=maybe&retage=999&retsave=2e7&retspend=2e7',
      DEFAULT_PARAMS,
    );
    expect(p.buyHome).toBe(true);
    expect(p.homePrice).toBe(10_000_000);
    expect(p.downPct).toBe(100);
    expect(p.homeAppreciation).toBe(-5);
    expect(p.homeUpkeep).toBe(10);
    expect(p.retire).toBe(false);
    expect(p.retirementAge).toBe(120);
    expect(p.retirementSaving).toBe(1_000_000);
    expect(p.retirementSpending).toBe(1_000_000);
  });

  it('defaults the toggles to off when absent', () => {
    expect(parseParams('', DEFAULT_PARAMS).buyHome).toBe(false);
    expect(parseParams('', DEFAULT_PARAMS).retire).toBe(false);
  });
});

describe('overlay codec', () => {
  it('round-trips overlay values', () => {
    for (const overlay of ['off', 'paths', 'bench'] as const) {
      const p: Params = { ...DEFAULT_PARAMS, overlay };
      expect(parseParams(serializeParams(p)).overlay).toBe(overlay);
    }
  });

  it('maps legacy paths params onto overlay', () => {
    expect(parseParams('?paths=true', DEFAULT_PARAMS).overlay).toBe('paths');
    expect(parseParams('?paths=false', DEFAULT_PARAMS).overlay).toBe('off');
    expect(parseParams('?paths=maybe', DEFAULT_PARAMS).overlay).toBe('paths');
  });

  it('prefers an explicit overlay over a legacy paths param', () => {
    expect(parseParams('?overlay=bench&paths=true', DEFAULT_PARAMS).overlay).toBe('bench');
  });

  it('defaults to paths when neither is present', () => {
    expect(parseParams('', DEFAULT_PARAMS).overlay).toBe('paths');
  });
});
