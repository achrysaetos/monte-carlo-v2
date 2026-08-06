import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import Notes from './Notes';

describe('Notes', () => {
  it('renders the narrative and a row per age', () => {
    render(
      <Notes
        narrative="You are 30 years old. You have $1M. You spend $40K each year."
        rows={[
          { age: 30, netWorth: '$1M' },
          { age: 31, netWorth: '$1.1M' },
          { age: 32, netWorth: '$1.2M' },
        ]}
      />,
    );
    expect(screen.getByRole('region', { name: 'Forecast notes' })).toBeInTheDocument();
    expect(screen.getByText(/You are 30 years old/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Net worth by age' })).toBeInTheDocument();
    const table = screen.getByRole('table', { name: 'Net worth by age' });
    expect(table).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /31/ })).toBeInTheDocument();
    expect(screen.getByText('$1.2M')).toBeInTheDocument();
  });

  it('renders no table rows when rows is empty', () => {
    render(<Notes narrative="You are 25 years old. You have $200K." rows={[]} />);
    expect(screen.getByRole('table', { name: 'Net worth by age' })).toBeInTheDocument();
    expect(screen.getAllByRole('row')).toHaveLength(1); // header only
  });

  it('marks the rows at and after the run-out age in red', () => {
    render(
      <Notes
        rows={[
          { age: 30, netWorth: '$1M' },
          { age: 31, netWorth: '$0', ranOut: true },
          { age: 32, netWorth: '$0', ranOut: true },
        ]}
      />,
    );
    const row30 = screen.getByRole('row', { name: /30/ });
    const row31 = screen.getByRole('row', { name: /31/ });
    expect(row30.className).not.toContain('text-red-600');
    expect(within(row31).getByRole('cell').className).toContain('text-red-600');
    expect(within(screen.getByRole('row', { name: /32/ })).getByRole('cell').className).toContain(
      'text-red-600',
    );
  });
});

describe('Notes home value column', () => {
  it('shows the home value column when any row carries one', () => {
    render(
      <Notes
        rows={[
          { age: 30, netWorth: '$1M', homeValue: '$450K' },
          { age: 31, netWorth: '$1.1M', homeValue: '$465K' },
        ]}
      />,
    );
    expect(screen.getByRole('columnheader', { name: 'Home value' })).toBeInTheDocument();
    expect(screen.getByText('$450K')).toBeInTheDocument();
  });

  it('omits the home value column when no row carries one', () => {
    render(<Notes rows={[{ age: 30, netWorth: '$1M' }]} />);
    expect(screen.queryByRole('columnheader', { name: 'Home value' })).not.toBeInTheDocument();
  });
});
