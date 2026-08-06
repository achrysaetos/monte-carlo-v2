import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import Notes from './Notes';

describe('Notes', () => {
  it('renders the narrative and a row per age', () => {
    render(
      <Notes
        narrative="You are 30 years old. You have $1M. You spend $40K each year."
        rows={[
          { age: 30, median: '$1M' },
          { age: 31, median: '$1.1M' },
          { age: 32, median: '$1.2M' },
        ]}
      />,
    );
    expect(screen.getByRole('region', { name: 'Forecast notes' })).toBeInTheDocument();
    expect(screen.getByText(/You are 30 years old/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Projected portfolio at age…' })).toBeInTheDocument();
    const table = screen.getByRole('table', { name: 'Expected balance by age' });
    expect(table).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /31/ })).toBeInTheDocument();
    expect(screen.getByText('$1.2M')).toBeInTheDocument();
  });

  it('renders no table rows when rows is empty', () => {
    render(<Notes narrative="You are 25 years old. You have $200K." rows={[]} />);
    expect(screen.getByRole('table', { name: 'Expected balance by age' })).toBeInTheDocument();
    expect(screen.getAllByRole('row')).toHaveLength(1); // header only
  });
});
