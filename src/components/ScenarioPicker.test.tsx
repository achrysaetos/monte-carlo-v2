import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import ScenarioPicker from './ScenarioPicker';
import { SCENARIOS } from '../lib/scenarios';

describe('ScenarioPicker', () => {
  it('renders a select with every scenario option', () => {
    render(<ScenarioPicker value={SCENARIOS[0].id} onSelect={() => {}} onReset={() => {}} />);
    expect(screen.getByLabelText('Scenario')).toBeInTheDocument();
    for (const s of SCENARIOS) {
      expect(screen.getByRole('option', { name: s.name })).toBeInTheDocument();
    }
  });

  it('emits the selected id', () => {
    const onSelect = vi.fn();
    render(<ScenarioPicker value={SCENARIOS[0].id} onSelect={onSelect} onReset={() => {}} />);
    fireEvent.change(screen.getByLabelText('Scenario'), { target: { value: SCENARIOS.at(-1)!.id } });
    expect(onSelect).toHaveBeenCalledWith(SCENARIOS.at(-1)!.id);
  });

  it('emits a reset request', () => {
    const onReset = vi.fn();
    render(<ScenarioPicker value={SCENARIOS[0].id} onSelect={() => {}} onReset={onReset} />);
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(onReset).toHaveBeenCalledOnce();
  });

  it('shows a disabled Custom plan option and disabled Reset when value is null', () => {
    render(<ScenarioPicker value={null} onSelect={() => {}} onReset={() => {}} />);
    const custom = screen.getByRole('option', { name: 'Custom plan' });
    expect(custom).toBeDisabled();
    expect(screen.getByLabelText('Scenario')).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Reset' })).toBeDisabled();
  });
});
