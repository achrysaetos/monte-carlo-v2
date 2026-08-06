import { describe, expect, it } from 'vitest';
import { buildInsights, buildNarrative } from './notes';

describe('buildNarrative', () => {
  it('describes spending when only spending is set', () => {
    expect(
      buildNarrative({ currentAge: 30, initialBalance: 1_000_000, annualSaving: 0, annualSpending: 40_000 }),
    ).toBe('You are 30 years old. You have $1M. You spend $40K each year.');
  });

  it('describes saving when only saving is set', () => {
    expect(
      buildNarrative({ currentAge: 22, initialBalance: 0, annualSaving: 100_000, annualSpending: 0 }),
    ).toBe('You are 22 years old. You have $0. You save $100K each year.');
  });

  it('uses the net difference when saving exceeds spending', () => {
    expect(
      buildNarrative({ currentAge: 35, initialBalance: 500_000, annualSaving: 60_000, annualSpending: 40_000 }),
    ).toBe('You are 35 years old. You have $500K. You save $20K each year.');
  });

  it('uses the net difference when spending exceeds saving', () => {
    expect(
      buildNarrative({ currentAge: 35, initialBalance: 500_000, annualSaving: 40_000, annualSpending: 60_000 }),
    ).toBe('You are 35 years old. You have $500K. You spend $20K each year.');
  });

  it('says neither is saved nor spent when both are zero', () => {
    expect(
      buildNarrative({ currentAge: 25, initialBalance: 200_000, annualSaving: 0, annualSpending: 0 }),
    ).toBe("You are 25 years old. You have $200K. You don't save or spend each year.");
  });
});

it('builds risk, outlook, and savings insight rows', () => {
  expect(
    buildInsights({
      runOutText: '< 1%',
      medianText: '$3.3M',
      endAge: 56,
      annualSaving: 51_000,
      annualSpending: 73_000,
    }),
  ).toEqual([
    { kind: 'risk', title: 'Very low risk of running out', detail: '< 1% chance of portfolio depletion' },
    { kind: 'outlook', title: 'Strong long-term outlook', detail: 'Median portfolio of $3.3M at age 56' },
    { kind: 'flow', title: 'Net cash flow', detail: 'You spend $22K more than you save each year' },
  ]);
});

it('covers saving-only and zero-net-flow copy', () => {
  expect(buildInsights({ runOutText: '5%', medianText: '$100K', endAge: 60, annualSaving: 40_000, annualSpending: 0 })[2]).toEqual({
    kind: 'flow',
    title: 'Net cash flow',
    detail: 'You save $40K more than you spend each year',
  });
  expect(buildInsights({ runOutText: '5%', medianText: '$0', endAge: 60, annualSaving: 10_000, annualSpending: 10_000 })[2]).toEqual({
    kind: 'flow',
    title: 'Net cash flow',
    detail: 'You save and spend the same amount each year',
  });
});
