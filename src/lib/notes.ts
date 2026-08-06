import { formatMoney } from './format';

export interface NarrativeInput {
  currentAge: number;
  initialBalance: number;
  annualSaving: number;
  annualSpending: number;
}

export function buildNarrative({
  currentAge,
  initialBalance,
  annualSaving,
  annualSpending,
}: NarrativeInput): string {
  const start = `You are ${currentAge} years old. You have ${formatMoney(initialBalance)}.`;
  const net = annualSaving - annualSpending;
  if (net > 0) return `${start} You save ${formatMoney(net)} each year.`;
  if (net < 0) return `${start} You spend ${formatMoney(-net)} each year.`;
  return `${start} You don't save or spend each year.`;
}
