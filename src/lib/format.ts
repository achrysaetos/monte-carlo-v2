const compact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});

export function formatMoney(n: number): string {
  return compact.format(n).replace(/\.0(?![0-9])/, '');
}

export function formatPercent(n: number): string {
  return `${n}%`;
}

export function formatRunOutProbability(probability: number): string {
  return probability < 0.01 ? '< 1%' : `${Math.round(probability * 100)}%`;
}
