import { formatMoney } from './format';

export interface NarrativeInput {
  currentAge: number;
  initialBalance: number;
  annualSaving: number;
  annualSpending: number;
  buyHome?: boolean;
  homeAge?: number;
  homePrice?: number;
  homeTerm?: number;
  retire?: boolean;
  retirementAge?: number;
}

export function buildNarrative({
  currentAge,
  initialBalance,
  annualSaving,
  annualSpending,
  buyHome,
  homeAge,
  homePrice,
  homeTerm,
  retire,
  retirementAge,
}: NarrativeInput): string {
  const start = `You are ${currentAge} years old. You have ${formatMoney(initialBalance)}.`;
  const net = annualSaving - annualSpending;
  const flow =
    net > 0
      ? ` You save ${formatMoney(net)} each year.`
      : net < 0
        ? ` You spend ${formatMoney(-net)} each year.`
        : ` You don't save or spend each year.`;
  const home =
    buyHome && homePrice !== undefined && homeAge !== undefined
      ? ` You buy a ${formatMoney(homePrice)} home at ${homeAge}${homeTerm !== undefined ? ` with a ${homeTerm}-year loan` : ''}.`
      : '';
  const retirement = retire && retirementAge !== undefined ? ` You retire at ${retirementAge}.` : '';
  return `${start}${flow}${home}${retirement}`;
}
