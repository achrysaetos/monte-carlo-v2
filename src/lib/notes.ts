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
  if (annualSaving > 0 && annualSpending > 0) {
    return `${start} You save ${formatMoney(annualSaving)} and spend ${formatMoney(annualSpending)} each year.`;
  }
  if (annualSaving > 0) {
    return `${start} You save ${formatMoney(annualSaving)} each year.`;
  }
  if (annualSpending > 0) {
    return `${start} You spend ${formatMoney(annualSpending)} each year.`;
  }
  return `${start} You don't save or spend each year.`;
}
