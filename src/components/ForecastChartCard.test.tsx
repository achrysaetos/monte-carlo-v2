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
  homeValue: [],
  remainingLoan: [],
};

describe('ForecastChartCard', () => {
  it('renders the heading and legend', () => {
    render(<ForecastChartCard result={result} inflationFactors={[1, 1.02]} display="nominal" overlay="paths" onOverlayChange={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Net worth over time' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sample paths' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Off' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('emits overlay changes', () => {
    const onOverlayChange = vi.fn();
    render(<ForecastChartCard result={result} inflationFactors={[1, 1.02]} display="real" overlay="off" onOverlayChange={onOverlayChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Benchmark' }));
    expect(onOverlayChange).toHaveBeenCalledWith('bench');
  });

  it('shows benchmark legend chips in bench mode', () => {
    render(<ForecastChartCard result={result} inflationFactors={[1, 1.02]} display="nominal" overlay="bench" onOverlayChange={() => {}} />);
    expect(screen.getByText('U.S. top 10% (2022)')).toBeInTheDocument();
    expect(screen.getByText('China top 1% (2018)')).toBeInTheDocument();
    expect(screen.getAllByTitle('Converted from CNY at 7.2/USD')).toHaveLength(2); // both China chips
    expect(screen.getAllByText('Sample paths')).toHaveLength(1); // segmented button only, no chip
  });

  it('shows the sample-path chip in paths mode and nothing extra in off mode', () => {
    const { rerender } = render(<ForecastChartCard result={result} inflationFactors={[1, 1.02]} display="nominal" overlay="paths" onOverlayChange={() => {}} />);
    expect(screen.getAllByText('Sample paths')).toHaveLength(2); // segmented button + chip
    expect(screen.queryByText('U.S. top 10% (2022)')).not.toBeInTheDocument();
    rerender(<ForecastChartCard result={result} inflationFactors={[1, 1.02]} display="nominal" overlay="off" onOverlayChange={() => {}} />);
    expect(screen.getAllByText('Sample paths')).toHaveLength(1); // segmented button only
    expect(screen.queryByText('U.S. top 10% (2022)')).not.toBeInTheDocument();
  });
});
