import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import AtAGlance from './AtAGlance';

const insights = [
  { kind: 'risk' as const, title: 'Very low risk of running out', detail: '< 1% chance of portfolio depletion' },
  { kind: 'outlook' as const, title: 'Strong long-term outlook', detail: 'Median portfolio of $3.3M at age 56' },
  { kind: 'flow' as const, title: 'Net cash flow', detail: 'You spend $22K more than you save each year' },
];

describe('AtAGlance', () => {
  it('renders the narrative and all insight rows', () => {
    render(<AtAGlance narrative="You are 27 years old. You have $1M." insights={insights} />);
    expect(screen.getByRole('heading', { name: 'At a glance' })).toBeInTheDocument();
    expect(screen.getByText(/You are 27 years old/)).toBeInTheDocument();
    expect(screen.getByText('Very low risk of running out')).toBeInTheDocument();
    expect(screen.getByText('Median portfolio of $3.3M at age 56')).toBeInTheDocument();
    expect(screen.getByText('You spend $22K more than you save each year')).toBeInTheDocument();
  });

  it('does not add an interactive control', () => {
    render(<AtAGlance narrative="Narrative" insights={insights} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
