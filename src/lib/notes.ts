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

export type InsightKind = 'risk' | 'outlook' | 'flow';

export interface Insight {
  kind: InsightKind;
  title: string;
  detail: string;
}

export interface InsightInput {
  runOutText: string;
  medianText: string;
  endAge: number;
  annualSaving: number;
  annualSpending: number;
}

export function buildInsights({
  runOutText,
  medianText,
  endAge,
  annualSaving,
  annualSpending,
}: InsightInput): Insight[] {
  const net = annualSaving - annualSpending;
  const flowDetail =
    net > 0
      ? `You save ${formatMoney(net)} more than you spend each year`
      : net < 0
        ? `You spend ${formatMoney(-net)} more than you save each year`
        : 'You save and spend the same amount each year';
  return [
    {
      kind: 'risk',
      title: runOutText === '< 1%' ? 'Very low risk of running out' : 'Chance of running out',
      detail: `${runOutText} chance of portfolio depletion`,
    },
    {
      kind: 'outlook',
      title: medianText === '$0' ? 'Long-term outlook' : 'Strong long-term outlook',
      detail: `Median portfolio of ${medianText} at age ${endAge}`,
    },
    { kind: 'flow', title: 'Net cash flow', detail: flowDetail },
  ];
}
