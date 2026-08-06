import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from './App';

const { mockSetOption } = vi.hoisted(() => ({ mockSetOption: vi.fn() }));

vi.mock('echarts/core', () => ({
  init: () => ({ setOption: mockSetOption, resize: vi.fn(), dispose: vi.fn() }),
  use: vi.fn(),
}));

describe('App', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
    mockSetOption.mockClear();
  });

  it('renders the shell and headline summary', async () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Wealth forecast' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('Median at 60')).toBeInTheDocument());
    expect(screen.getByText('Even the worst 5% end with')).toBeInTheDocument();
    expect(screen.getByText('Chance of running out')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Net worth over time' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'At a glance' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Net worth by age' })).toBeInTheDocument();
    expect(screen.getByText('Monte Carlo Portfolio Simulation')).toBeInTheDocument();
    const glance = screen.getByRole('heading', { name: 'At a glance' }).closest('section')!;
    expect(within(glance).getByText('$1M')).toBeInTheDocument();
    expect(within(glance).getByText('$2M')).toBeInTheDocument();
    expect(within(glance).getByText('$5M')).toBeInTheDocument();
    expect(within(glance).getByText('$10M')).toBeInTheDocument();
  });

  it('shows calculation status before the first result is ready', () => {
    render(<App />);
    expect(screen.getByRole('status')).toHaveTextContent('Calculating forecast');
  });

  it('provides a mobile controls toggle', () => {
    render(<App />);
    const toggle = screen.getByRole('button', { name: 'Open controls' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('complementary', { name: 'Forecast controls' })).toBeInTheDocument();
  });

  it('updates the URL when a param changes', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Market' }));
    fireEvent.change(await screen.findByLabelText('Volatility slider'), {
      target: { value: '20' },
    });
    await waitFor(() => expect(window.location.search).toContain('vol=20'));
  });

  it('re-runs with a new seed', async () => {
    render(<App />);
    const seed = () => new URLSearchParams(window.location.search).get('seed');
    const before = seed();
    fireEvent.click(screen.getByRole('button', { name: '↻ Re-run' }));
    await waitFor(() => expect(seed()).not.toBe(before));
  });

  it('resets plan and market params but keeps the seed', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Market' }));
    fireEvent.change(await screen.findByLabelText('Volatility slider'), {
      target: { value: '20' },
    });
    await waitFor(() => expect(new URLSearchParams(window.location.search).get('vol')).toBe('20'));
    fireEvent.click(screen.getByRole('button', { name: '↻ Re-run' }));
    const seedAfterRerun = new URLSearchParams(window.location.search).get('seed');

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));

    await waitFor(() => {
      const q = new URLSearchParams(window.location.search);
      expect(q.get('age')).toBe('25');
      expect(q.get('horizon')).toBe('60');
      expect(q.get('bal')).toBe('200000');
      expect(q.get('save')).toBe('0');
      expect(q.get('spend')).toBe('0');
      expect(q.get('vol')).toBe('15');
      expect(q.get('ret')).toBe('7');
      expect(q.get('seed')).toBe(seedAfterRerun);
    });
  });

  it('shows the horizon error when endAge <= currentAge', async () => {
    render(<App />);
    fireEvent.click(await screen.findByLabelText('Edit Forecast to'));
    const input = screen.getByLabelText('Forecast to value');
    fireEvent.change(input, { target: { value: '20' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(await screen.findByText('Set your forecast horizon')).toBeInTheDocument();
  });

  it('marks declining rows red and zero rows faded in the table', async () => {
    // With 0 volatility the median is deterministic: it declines from the
    // $1M start and reaches zero at age 36.
    window.history.replaceState(null, '', '/?bal=1000000&spend=120000&ret=5&vol=0');
    render(<App />);
    await screen.findByText('Median at 60');
    const cellOf = (age: number) =>
      within(screen.getByRole('row', { name: new RegExp(`^${age} `) })).getByRole('cell');
    expect(cellOf(25).className).not.toContain('text-red-600');
    expect(cellOf(31).className).toContain('text-red-600');
    expect(cellOf(40).className).toContain('text-faint');
  });

  it('warns when the median net worth runs out of cash', async () => {
    window.history.replaceState(null, '', '/?bal=100000&spend=1000000');
    render(<App />);
    expect(await screen.findByText('You ran out of cash at age 26')).toBeInTheDocument();
  });

  it('warns when starting with zero and cash stays at zero after the first year', async () => {
    window.history.replaceState(null, '', '/?bal=0');
    render(<App />);
    expect(await screen.findByText('You ran out of cash at age 26')).toBeInTheDocument();
  });

  it('applies a scenario to the plan fields', async () => {
    render(<App />);
    fireEvent.change(await screen.findByLabelText('Scenario'), { target: { value: 'invest-1m-at-30' } });
    await waitFor(() => {
      const q = new URLSearchParams(window.location.search);
      expect(q.get('age')).toBe('30');
      expect(q.get('horizon')).toBe('60');
      expect(q.get('bal')).toBe('1000000');
      expect(q.get('spend')).toBe('0');
    });
  });

  it('highlights the matching scenario on load from a URL', () => {
    window.history.replaceState(null, '', '/?age=30&horizon=60&bal=1000000&spend=0');
    render(<App />);
    expect(screen.getByLabelText('Scenario')).toHaveValue('invest-1m-at-30');
  });

  it('Reset restores the selected scenario and market defaults without changing the picker', async () => {
    render(<App />);
    fireEvent.change(await screen.findByLabelText('Scenario'), { target: { value: 'invest-1m-at-30' } });
    fireEvent.click(screen.getByRole('button', { name: 'Market' }));
    fireEvent.change(screen.getByLabelText('Volatility slider'), { target: { value: '20' } });
    fireEvent.click(screen.getByRole('button', { name: 'Simulation' }));
    fireEvent.change(screen.getByLabelText('Simulations slider'), { target: { value: '5000' } });

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));

    await waitFor(() => {
      const q = new URLSearchParams(window.location.search);
      expect(q.get('age')).toBe('30');
      expect(q.get('horizon')).toBe('60');
      expect(q.get('bal')).toBe('1000000');
      expect(q.get('spend')).toBe('0');
      expect(q.get('vol')).toBe('15');
      expect(q.get('sims')).toBe('10000');
    });
    expect(screen.getByLabelText('Scenario')).toHaveValue('invest-1m-at-30');
  });

  it('shows narrative notes and the expected-balance table under the chart', async () => {
    render(<App />);
    expect(await screen.findByText(/You are 25 years old/)).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Net worth by age' })).toBeInTheDocument();
  });

  it('Reset reopens the Plan section', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Market' }));
    expect(screen.queryByLabelText('Your age slider')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(await screen.findByLabelText('Your age slider')).toBeInTheDocument();
    expect(screen.queryByLabelText('Volatility slider')).not.toBeInTheDocument();
  });

  it('reset restores home and retirement to defaults', async () => {
    render(<App />);
    fireEvent.click(await screen.findByLabelText('Own a home'));
    fireEvent.click(screen.getByLabelText('Retire'));
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    await waitFor(() => {
      const q = new URLSearchParams(window.location.search);
      expect(q.get('home')).toBe('false');
      expect(q.get('retire')).toBe('false');
      expect(q.get('hprice')).toBe('1000000');
    });
  });
});
