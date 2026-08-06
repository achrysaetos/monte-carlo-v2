import { describe, expect, it } from 'vitest';
import { simulate } from './simulate';
import { annualHomePayment, homeSchedule } from './home';

describe('home accounting invariant', () => {
  // At every age, cash + home equity equals the starting balance plus
  // appreciation gained, minus interest and upkeep paid so far. Buying a home
  // is a transfer: the down payment and principal repayments only move value
  // between cash and equity, they never destroy it.
  it('holds before, during, and after the loan', () => {
    const p = {
      currentAge: 35,
      endAge: 75,
      initialBalance: 2_000_000,
      annualSaving: 0,
      annualSpending: 0,
      expectedReturn: 0,
      volatility: 0,
      simCount: 5,
      seed: 1,
      buyHome: true,
      homeAge: 40,
      homePrice: 450_000,
      downPct: 20,
      homeRate: 6.5,
      homeTerm: 30,
      homeAppreciation: 3,
      homeUpkeep: 1.5,
    };
    const steps = p.endAge - p.currentAge + 1; // 41 steps: ages 35..75
    const purchaseStep = p.homeAge - p.currentAge; // 5
    const res = simulate(p);
    const { homeEquity, remainingLoan } = homeSchedule(p, steps);

    // Independent month-by-month amortization to compute interest per year.
    const principal = p.homePrice * (1 - p.downPct / 100);
    const i = p.homeRate / 100 / 12;
    const monthly = annualHomePayment(p) / 12;
    let bal = principal;
    const balanceAt = [bal];
    for (let m = 1; m <= p.homeTerm * 12; m++) {
      bal = bal * (1 + i) - monthly;
      balanceAt.push(bal);
    }

    let interestPaid = 0;
    let upkeepPaid = 0;
    for (let t = 0; t < steps; t++) {
      const ysp = t - purchaseStep;
      const market = ysp >= 0 ? p.homePrice * Math.pow(1 + p.homeAppreciation / 100, ysp) : 0;
      const equity = t >= purchaseStep + 1 ? homeEquity[t] : 0;
      const cash = res.data[t]; // 0% volatility: every path is identical
      // Charges for year ysp land in cash at the following step, so the
      // cumulative interest/upkeep here covers years before ysp only.
      const expected =
        ysp < 0
          ? p.initialBalance
          : p.initialBalance + (market - p.homePrice) - interestPaid - upkeepPaid;
      expect(cash + equity).toBeCloseTo(expected, 4);
      if (ysp >= 0) {
        if (ysp < p.homeTerm) {
          const b0 = ysp === 0 ? principal : balanceAt[ysp * 12];
          const b1 = balanceAt[(ysp + 1) * 12];
          interestPaid += monthly * 12 - (b0 - b1);
        }
        upkeepPaid += (market * p.homeUpkeep) / 100;
      }
      if (ysp === 29) expect(remainingLoan[t]).toBeGreaterThan(0); // still paying in year 29
      if (ysp === 30) expect(remainingLoan[t]).toBe(0); // paid off exactly at year 30
    }
  });
});
