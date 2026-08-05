const compact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});

export function formatMoney(n: number): string {
  return compact.format(n).replace(/\.0(?=[KMBT]+$)/, '');
}

export function formatPercent(n: number): string {
  return `${n}%`;
}