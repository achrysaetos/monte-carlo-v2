import type { EngineParams } from './simulate';

export interface HomeSchedule {
  homeEquity: number[];
  remainingLoan: number[];
}

export function homeValueAt(p: EngineParams, yearsSincePurchase: number): number {
  return (p.homePrice ?? 0) * Math.pow(1 + (p.homeAppreciation ?? 3) / 100, yearsSincePurchase);
}

export function annualHomePayment(p: EngineParams): number {
  const principal = (p.homePrice ?? 0) * (1 - (p.downPct ?? 20) / 100);
  const i = (p.homeRate ?? 6.5) / 100 / 12;
  const months = Math.round((p.homeTerm ?? 30) * 12);
  const monthly =
    i === 0 ? (months > 0 ? principal / months : 0) : (principal * i) / (1 - Math.pow(1 + i, -months));
  return monthly * 12;
}

export function homeSchedule(p: EngineParams, steps: number): HomeSchedule {
  const homeEquity: number[] = [];
  const remainingLoan: number[] = [];
  if (p.buyHome !== true || p.homeAge === undefined || p.homeAge > p.endAge) {
    return { homeEquity, remainingLoan };
  }
  const price = p.homePrice ?? 0;
  const principal = price * (1 - (p.downPct ?? 20) / 100);
  const i = (p.homeRate ?? 6.5) / 100 / 12;
  const termMonths = Math.round((p.homeTerm ?? 30) * 12);
  const monthly = annualHomePayment(p) / 12;
  const purchaseStep = p.homeAge - p.currentAge;
  const homeStart = purchaseStep >= 0 ? purchaseStep + 1 : 0;
  for (let t = 0; t < steps; t++) {
    if (t < homeStart) {
      homeEquity.push(0);
      remainingLoan.push(0);
      continue;
    }
    const years = t - purchaseStep;
    const months = years * 12;
    const balance =
      months >= termMonths
        ? 0
        : i === 0
          ? Math.max(0, principal - monthly * months)
          : Math.max(
              0,
              principal * Math.pow(1 + i, months) - monthly * ((Math.pow(1 + i, months) - 1) / i),
            );
    const loan = Math.min(balance, principal);
    remainingLoan.push(loan);
    // Home value is what the home is worth to you today: its current market
    // value minus what you still owe the bank. The full value only belongs to
    // you once the loan is gone.
    homeEquity.push(homeValueAt(p, years) - loan);
  }
  return { homeEquity, remainingLoan };
}
