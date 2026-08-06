import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import AtAGlance from './AtAGlance';

const milestones = [
  { label: '$1M', age: 34 },
  { label: '$2M', age: 41 },
  { label: '$5M', age: null },
  { label: '$10M', age: null },
];

describe('AtAGlance', () => {
  it('renders the narrative and milestone rows', () => {
    render(<AtAGlance narrative="You are 27 years old. You have $1M." milestones={milestones} />);
    expect(screen.getByRole('heading', { name: 'At a glance' })).toBeInTheDocument();
    expect(screen.getByText(/You are 27 years old/)).toBeInTheDocument();
    expect(screen.getByText('Age 34')).toBeInTheDocument();
    expect(screen.getByText('Age 41')).toBeInTheDocument();
    expect(screen.getAllByText('—')).toHaveLength(2);
  });

  it('does not add an interactive control', () => {
    render(<AtAGlance narrative="Narrative" milestones={milestones} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
