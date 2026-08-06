import { describe, expect, it } from 'vitest';
import { buildNarrative } from './notes';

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

describe('buildNarrative with home and retirement', () => {
  it('describes buying a home when enabled', () => {
    const text = buildNarrative({
      currentAge: 25,
      initialBalance: 200_000,
      annualSaving: 0,
      annualSpending: 0,
      buyHome: true,
      homeAge: 30,
      homePrice: 450_000,
      homeTerm: 30,
    });
    expect(text).toContain('You buy a $450K home at 30 with a 30-year loan.');
  });

  it('describes retirement when enabled', () => {
    const text = buildNarrative({
      currentAge: 25,
      initialBalance: 200_000,
      annualSaving: 0,
      annualSpending: 0,
      retire: true,
      retirementAge: 65,
    });
    expect(text).toContain('You retire at 65.');
  });
});
