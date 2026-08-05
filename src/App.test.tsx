import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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
    await waitFor(() => expect(screen.getByText('Median at 95')).toBeInTheDocument());
    expect(screen.getByText('Even the worst 5% end with')).toBeInTheDocument();
    expect(screen.getByText('Chance of running out')).toBeInTheDocument();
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

  it('shows the horizon error when endAge <= currentAge', async () => {
    render(<App />);
    fireEvent.click(await screen.findByLabelText('Edit Forecast to'));
    const input = screen.getByLabelText('Forecast to value');
    fireEvent.change(input, { target: { value: '30' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(await screen.findByText('Set your forecast horizon')).toBeInTheDocument();
  });
});
