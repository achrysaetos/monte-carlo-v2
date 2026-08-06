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

  it('marks rows below the running peak in red', () => {
    render(
      <Notes
        rows={[
          { age: 30, netWorth: '$1M' },
          { age: 31, netWorth: '$900K', down: true },
          { age: 32, netWorth: '$1.1M' },
          { age: 33, netWorth: '$1.05M', down: true },
        ]}
      />,
    );
    expect(within(screen.getByRole('row', { name: /31/ })).getByRole('cell').className).toContain(
      'text-red-600',
    );
    expect(within(screen.getByRole('row', { name: /32/ })).getByRole('cell').className).not.toContain(
      'text-red-600',
    );
    expect(within(screen.getByRole('row', { name: /33/ })).getByRole('cell').className).toContain(
      'text-red-600',
    );
  });

  it('fades rows once cash reaches zero', () => {
    render(
      <Notes
        rows={[
          { age: 30, netWorth: '$100K' },
          { age: 31, netWorth: '$0', zero: true },
          { age: 32, netWorth: '$0', zero: true },
        ]}
      />,
    );
    expect(within(screen.getByRole('row', { name: /30/ })).getByRole('cell').className).not.toContain(
      'text-faint',
    );
    expect(within(screen.getByRole('row', { name: /31/ })).getByRole('cell').className).toContain(
      'text-faint',
    );
  });
});

describe('Notes home value column', () => {
  it('labels the cash column as Cash amount when the home column is shown', () => {
    render(
      <Notes
        rows={[
          { age: 30, netWorth: '$1M', homeValue: '$450K' },
          { age: 31, netWorth: '$1.1M', homeValue: '$465K' },
        ]}
      />,
    );
    expect(screen.getByRole('columnheader', { name: 'Cash amount' })).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Net worth' })).not.toBeInTheDocument();
  });

  it('keeps the Net worth label when no home is owned', () => {
    render(<Notes rows={[{ age: 30, netWorth: '$1M' }]} />);
    expect(screen.getByRole('columnheader', { name: 'Net worth' })).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Cash amount' })).not.toBeInTheDocument();
  });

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
