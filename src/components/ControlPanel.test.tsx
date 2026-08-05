import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import ControlPanel from '../components/ControlPanel';
import { DEFAULT_PARAMS } from '../lib/types';

describe('ControlPanel', () => {
  it('renders sliders for every field', () => {
    render(<ControlPanel params={DEFAULT_PARAMS} onChange={() => {}} />);
    expect(screen.getByLabelText('Your age slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Forecast to slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Start with slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Save each year slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Spend each year slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Expected return slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Volatility slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Inflation slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Simulations slider')).toBeInTheDocument();
  });

  it('emits patches when a slider moves', () => {
    const onChange = vi.fn();
    render(<ControlPanel params={DEFAULT_PARAMS} onChange={onChange} />);
    fireEvent.change(screen.getByLabelText('Volatility slider'), { target: { value: '20' } });
    expect(onChange).toHaveBeenCalledWith({ volatility: 20 });
  });

  it('edits a value via the input and clamps to bounds', () => {
    const onChange = vi.fn();
    render(<ControlPanel params={DEFAULT_PARAMS} onChange={onChange} />);
    fireEvent.click(screen.getByLabelText('Edit Expected return'));
    const input = screen.getByLabelText('Expected return value');
    fireEvent.change(input, { target: { value: '99' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith({ expectedReturn: 20 });
  });

  it('cancels editing on Escape without emitting', () => {
    const onChange = vi.fn();
    render(<ControlPanel params={DEFAULT_PARAMS} onChange={onChange} />);
    fireEvent.click(screen.getByLabelText('Edit Volatility'));
    const input = screen.getByLabelText('Volatility value');
    fireEvent.change(input, { target: { value: '9' } });
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(onChange).not.toHaveBeenCalled();
  });
});
