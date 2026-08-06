import { formatMoney } from './format';

export interface NarrativeInput {
  currentAge: number;
  initialBalance: number;
  annualSaving: number;
  annualSpending: number;
  buyHome?: boolean;
  homeAge?: number;
  homePrice?: number;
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
  retire,
  retirementAge,
}: NarrativeInput): string {
  const net = annualSaving - annualSpending;
  const flow =
    net > 0
      ? `and you save ${formatMoney(net)} each year.`
      : net < 0
        ? `and you spend ${formatMoney(-net)} each year.`
        : `and you don't save or spend each year.`;
  const start = `You are ${currentAge} years old with ${formatMoney(initialBalance)}, ${flow}`;
  const home =
    buyHome && homePrice !== undefined && homeAge !== undefined
      ? ` You buy a ${formatMoney(homePrice)} home at ${homeAge}.`
      : '';
  const retirement = retire && retirementAge !== undefined ? ` You retire at ${retirementAge}.` : '';
  return `${start}${home}${retirement}`;
}
