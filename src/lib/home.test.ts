import { describe, expect, it } from 'vitest';
import { annualHomePayment, homeSchedule } from './home';
import type { EngineParams } from './simulate';

const base: EngineParams = {
  currentAge: 30,
  endAge: 60,
  initialBalance: 1_000_000,
  annualSaving: 0,
  annualSpending: 0,
  expectedReturn: 7,
  volatility: 15,
  simCount: 5,
  seed: 1,
};

describe('annualHomePayment', () => {
  it('matches the PMT closed form', () => {
    const p = { ...base, buyHome: true, homePrice: 450_000, downPct: 20, homeRate: 6.5, homeTerm: 30 };
    const principal = 450_000 * 0.8;
    const i = 0.065 / 12;
    const n = 360;
    const monthly = (principal * i) / (1 - Math.pow(1 + i, -n));
    expect(annualHomePayment(p)).toBeCloseTo(monthly * 12, 6);
  });

  it('handles a 0% rate as principal divided by term', () => {
    const p = { ...base, buyHome: true, homePrice: 120_000, downPct: 0, homeRate: 0, homeTerm: 30 };
    expect(annualHomePayment(p)).toBeCloseTo(120_000 / 30, 6);
  });
});

describe('homeSchedule', () => {
  it('tracks equity from purchase to full payoff', () => {
    const p = {
      ...base, buyHome: true, homeAge: 30, homePrice: 450_000, downPct: 20,
      homeRate: 6.5, homeTerm: 30, homeAppreciation: 0, homeUpkeep: 1.5,
    };
    const steps = 35;
    const { homeEquity, remainingLoan } = homeSchedule(p, steps);
    expect(homeEquity[0]).toBe(0);
    expect(remainingLoan[0]).toBe(0);
    const principal = 360_000;
    const i = 0.065 / 12;
    const monthly = annualHomePayment(p) / 12;
    const balance =
      principal * Math.pow(1 + i, 12) - monthly * ((Math.pow(1 + i, 12) - 1) / i);
    expect(homeEquity[1]).toBeCloseTo(450_000 - balance, 4);
    expect(remainingLoan[1]).toBeCloseTo(balance, 4);
    expect(remainingLoan[steps - 1]).toBe(0);
    expect(homeEquity[steps - 1]).toBe(450_000);
  });

  it('grows with appreciation: market value minus the remaining loan', () => {
    const p = {
      ...base, buyHome: true, homeAge: 30, homePrice: 100_000, downPct: 20,
      homeRate: 0, homeTerm: 30, homeAppreciation: 3, homeUpkeep: 1.5,
    };
    const { homeEquity } = homeSchedule(p, 6);
    expect(homeEquity[0]).toBe(0);
    expect(homeEquity[5]).toBeCloseTo(100_000 * 1.03 ** 5 - (80_000 - (80_000 / 30) * 5), 2);
  });

  it('amortizes an already-owned home before the horizon start', () => {
    const p = {
      ...base, currentAge: 35, buyHome: true, homeAge: 30, homePrice: 450_000, downPct: 20,
      homeRate: 6.5, homeTerm: 30, homeAppreciation: 3, homeUpkeep: 1.5,
    };
    const { homeEquity, remainingLoan } = homeSchedule(p, 1);
    const principal = 360_000;
    const i = 0.065 / 12;
    const m = 60;
    const monthly = annualHomePayment(p) / 12;
    const balance = principal * Math.pow(1 + i, m) - monthly * ((Math.pow(1 + i, m) - 1) / i);
    expect(remainingLoan[0]).toBeCloseTo(balance, 4);
    expect(homeEquity[0]).toBeCloseTo(450_000 * 1.03 ** 5 - balance, 4);
  });

  it('is empty when the section is off or the purchase is outside the horizon', () => {
    expect(homeSchedule(base, 5)).toEqual({ homeEquity: [], remainingLoan: [] });
    const p = { ...base, buyHome: true, homeAge: 70, homePrice: 450_000, downPct: 20, homeRate: 6.5, homeTerm: 30, homeAppreciation: 3, homeUpkeep: 1.5 };
    expect(homeSchedule(p, 5)).toEqual({ homeEquity: [], remainingLoan: [] });
  });

  it('leaves equity at zero for steps before a future purchase', () => {
    const p = {
      ...base, buyHome: true, homeAge: 33, homePrice: 450_000, downPct: 20,
      homeRate: 6.5, homeTerm: 30, homeAppreciation: 3, homeUpkeep: 1.5,
    };
    const { homeEquity, remainingLoan } = homeSchedule(p, 4);
    for (let t = 0; t < 4; t++) {
      expect(homeEquity[t]).toBe(0);
      expect(remainingLoan[t]).toBe(0);
    }
  });
});
