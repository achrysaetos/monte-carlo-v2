import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import FanChart from './FanChart';

const { mockSetOption } = vi.hoisted(() => ({ mockSetOption: vi.fn() }));

vi.mock('echarts/core', () => ({
  init: () => ({ setOption: mockSetOption, resize: vi.fn(), dispose: vi.fn() }),
  use: vi.fn(),
}));

const result = {
  ages: [30, 31],
  bands: [
    { age: 30, p5: 100, p10: 150, p25: 200, p50: 300, p75: 400, p90: 450, p95: 500 },
    { age: 31, p5: 110, p10: 160, p25: 220, p50: 330, p75: 440, p90: 490, p95: 550 },
  ],
  summary: { medianAtEnd: 330, p5AtEnd: 110, runOutProbability: 0 },
  samplePaths: [
    [100, 300],
    [200, 150],
  ],
};

describe('FanChart', () => {
  beforeEach(() => {
    mockSetOption.mockClear();
  });

  it('renders a chart container with an aria label', () => {
    render(<FanChart result={result} inflationFactors={[1, 1.1]} display="real" showPaths />);
    expect(screen.getByRole('img', { name: 'Net worth fan chart' })).toBeInTheDocument();
  });

  it('passes an option to echarts on mount', async () => {
    render(<FanChart result={result} inflationFactors={[1, 1.1]} display="real" showPaths />);
    await act(async () => {
      await vi.dynamicImportSettled();
    });
    await waitFor(() => expect(mockSetOption).toHaveBeenCalledOnce());
  });

  it('provides a keyboard-accessible forecast data table', () => {
    render(<FanChart result={result} inflationFactors={[1, 1.1]} display="real" showPaths />);
    expect(screen.getByText('View chart data')).toBeInTheDocument();
    expect(screen.getByRole('table', { hidden: true, name: 'Forecast values by age' })).toBeInTheDocument();
  });
});
