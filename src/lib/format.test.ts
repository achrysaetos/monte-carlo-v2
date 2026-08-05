import { describe, expect, it } from 'vitest';
import { formatMoney, formatPercent } from './format';

describe('formatMoney', () => {
  it('compacts large amounts', () => {
    expect(formatMoney(4_900_000)).toBe('$4.9M');
    expect(formatMoney(250_000)).toBe('$250K');
    expect(formatMoney(48_000)).toBe('$48K');
  });

  it('strips a trailing .0 with no suffix', () => {
    expect(formatMoney(0)).toBe('$0');
  });
});

describe('formatPercent', () => {
  it('formats percents', () => {
    expect(formatPercent(7)).toBe('7%');
    expect(formatPercent(15)).toBe('15%');
  });
});