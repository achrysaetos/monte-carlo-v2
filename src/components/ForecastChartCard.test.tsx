import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ForecastChartCard from './ForecastChartCard';

vi.mock('./FanChart', () => ({
  default: () => <div role="img" aria-label="Net worth fan chart" />,
}));

const result = {
  ages: [30, 31],
  bands: [
    { age: 30, p5: 100, p10: 120, p25: 150, p50: 200, p75: 250, p90: 280, p95: 300 },
    { age: 31, p5: 110, p10: 130, p25: 160, p50: 220, p75: 270, p90: 300, p95: 330 },
  ],
  summary: { medianAtEnd: 220, p5AtEnd: 110, runOutProbability: 0 },
  samplePaths: [[100, 200]],
};

describe('ForecastChartCard', () => {
  it('renders context, legend, status, and explanatory footer', () => {
    render(<ForecastChartCard result={result} inflationFactors={[1, 1.02]} display="nominal" showPaths onTogglePaths={() => {}} simCount={10_000} pending={false} />);
    expect(screen.getByRole('heading', { name: 'Portfolio value over time' })).toBeInTheDocument();
    expect(screen.getByText('10,000 Monte Carlo simulations')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sample paths/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/This chart shows simulated portfolio outcomes/)).toBeInTheDocument();
  });

  it('preserves the path toggle and pending status', () => {
    const onTogglePaths = vi.fn();
    render(<ForecastChartCard result={result} inflationFactors={[1, 1.02]} display="real" showPaths={false} onTogglePaths={onTogglePaths} simCount={500} pending />);
    fireEvent.click(screen.getByRole('button', { name: /Sample paths/ }));
    expect(onTogglePaths).toHaveBeenCalledOnce();
    expect(screen.getByRole('status')).toHaveTextContent('Updating…');
  });
});
