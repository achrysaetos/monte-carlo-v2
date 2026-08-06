import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import ControlPanel from '../components/ControlPanel';
import { DEFAULT_PARAMS, type Params } from '../lib/types';

function PanelHarness({
  params = DEFAULT_PARAMS,
  onChange = () => {},
}: {
  params?: Params;
  onChange?: (patch: Partial<Params>) => void;
}) {
  const [openSection, setOpenSection] = useState('plan');
  return (
    <ControlPanel
      params={params}
      onChange={onChange}
      openSection={openSection}
      onOpenSectionChange={setOpenSection}
    />
  );
}

describe('ControlPanel', () => {
  it('renders sliders for every field', () => {
    render(<PanelHarness />);
    expect(screen.getByLabelText('Your age slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Forecast to slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Start with slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Save each year slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Spend each year slider')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Market' }));
    expect(screen.getByLabelText('Expected return slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Volatility slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Inflation slider')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Simulation' }));
    expect(screen.getByLabelText('Simulations slider')).toBeInTheDocument();
  });

  it('keeps a single section open: opening one closes the others', () => {
    render(<PanelHarness />);
    expect(screen.getByRole('button', { name: 'Plan' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: 'Market' })).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(screen.getByRole('button', { name: 'Market' }));
    expect(screen.getByRole('button', { name: 'Market' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: 'Plan' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByLabelText('Your age slider')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Volatility slider')).toBeInTheDocument();
  });

  it('always keeps one section open: clicking the open header does not close it', () => {
    render(<PanelHarness />);
    expect(screen.getByRole('button', { name: 'Plan' })).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Plan' }));
    expect(screen.getByRole('button', { name: 'Plan' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByLabelText('Your age slider')).toBeInTheDocument();
  });

  it('emits patches when a slider moves', () => {
    const onChange = vi.fn();
    render(<PanelHarness onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Market' }));
    fireEvent.change(screen.getByLabelText('Volatility slider'), { target: { value: '20' } });
    expect(onChange).toHaveBeenCalledWith({ volatility: 20 });
  });

  it('edits a value via the input and clamps to bounds', () => {
    const onChange = vi.fn();
    render(<PanelHarness onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Market' }));
    fireEvent.click(screen.getByLabelText('Edit Expected return'));
    const input = screen.getByLabelText('Expected return value');
    fireEvent.change(input, { target: { value: '99' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith({ expectedReturn: 20 });
  });

  it('cancels editing on Escape without emitting', () => {
    const onChange = vi.fn();
    render(<PanelHarness onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Market' }));
    fireEvent.click(screen.getByLabelText('Edit Volatility'));
    const input = screen.getByLabelText('Volatility value');
    fireEvent.change(input, { target: { value: '9' } });
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('home and retirement sections', () => {
  it('shows off toggles and hides their fields by default', () => {
    render(<PanelHarness />);
    expect(screen.getByLabelText('Own a home')).not.toBeChecked();
    expect(screen.getByLabelText('Retire')).not.toBeChecked();
    expect(screen.queryByLabelText('Home price slider')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Retire at slider')).not.toBeInTheDocument();
  });

  it('shows a note in an expanded Home section when the toggle is off', () => {
    render(<PanelHarness />);
    fireEvent.click(screen.getByRole('button', { name: 'Home' }));
    expect(screen.getByText('No home owned.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Home price slider')).not.toBeInTheDocument();
  });

  it('shows a note in an expanded Retirement section when the toggle is off', () => {
    render(<PanelHarness />);
    fireEvent.click(screen.getByRole('button', { name: 'Retirement' }));
    expect(screen.getByText('No retirement planned.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Retire at slider')).not.toBeInTheDocument();
  });

  it('replaces the note with the fields once the toggle is on', () => {
    const { rerender } = render(<PanelHarness params={{ ...DEFAULT_PARAMS, buyHome: true }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Home' }));
    expect(screen.getByLabelText('Home price slider')).toBeInTheDocument();
    expect(screen.queryByText('No home owned.')).not.toBeInTheDocument();
    rerender(<PanelHarness />);
    expect(screen.getByText('No home owned.')).toBeInTheDocument();
  });

  it('reveals fields when toggled on, expanding the section, and emits patches', () => {
    const onChange = vi.fn();
    const { rerender } = render(<PanelHarness onChange={onChange} />);
    fireEvent.click(screen.getByLabelText('Own a home'));
    expect(onChange).toHaveBeenCalledWith({ buyHome: true });
    expect(screen.getByRole('button', { name: 'Home' })).toHaveAttribute('aria-expanded', 'true');
    rerender(<PanelHarness params={{ ...DEFAULT_PARAMS, buyHome: true }} onChange={onChange} />);
    expect(screen.getByLabelText('Home price slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Interest rate slider')).toBeInTheDocument();
    expect(screen.queryByLabelText('Retire at slider')).not.toBeInTheDocument();
  });

  it('reveals retirement fields when toggled on', () => {
    const { rerender } = render(<PanelHarness />);
    fireEvent.click(screen.getByLabelText('Retire'));
    rerender(<PanelHarness params={{ ...DEFAULT_PARAMS, retire: true }} />);
    expect(screen.getByLabelText('Retire at slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Save each year after slider')).toBeInTheDocument();
    expect(screen.getByLabelText('Spend each year after slider')).toBeInTheDocument();
  });

  it('keeps the upkeep tooltip on the badge only, not the label', () => {
    render(<PanelHarness params={{ ...DEFAULT_PARAMS, buyHome: true }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Home' }));
    const hint = screen.getByTitle('Includes maintenance, property tax, and insurance');
    expect(hint).toHaveTextContent('i');
    expect(hint).not.toHaveTextContent('Upkeep');
  });

  it('explains that the retirement flows replace the pre-retirement ones', () => {
    render(<PanelHarness params={{ ...DEFAULT_PARAMS, retire: true }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Retirement' }));
    expect(screen.getByTitle('Replaces initial saving')).toHaveTextContent('i');
    expect(screen.getByTitle('Replaces initial spending')).toHaveTextContent('i');
  });
});
