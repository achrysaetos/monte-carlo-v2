import { cn } from '../lib/cn';
import type { Unit } from '../lib/types';

export interface HeaderProps {
  display: Unit;
  currentAge: number;
  endAge: number;
  sidebarOpen: boolean;
  onDisplayChange: (unit: Unit) => void;
  onRerun: () => void;
  onToggleSidebar: () => void;
}

const UNIT_LABEL: Record<Unit, string> = {
  real: "Real $ — today's dollars, adjusted for inflation",
  nominal: 'Nominal $ — future dollars, not adjusted for inflation',
};

export default function Header({
  display,
  currentAge,
  endAge,
  sidebarOpen,
  onDisplayChange,
  onRerun,
  onToggleSidebar,
}: HeaderProps) {
  return (
    <header className="flex items-center gap-2.5 border-b border-hairline px-6 py-3.5">
      <button
        type="button"
        aria-label={sidebarOpen ? 'Close controls' : 'Open controls'}
        aria-expanded={sidebarOpen}
        aria-controls="forecast-controls"
        onClick={onToggleSidebar}
        className="rounded-md border border-hairline px-2 py-1 text-[11px] text-muted hover:text-ink md:hidden"
      >
        Controls
      </button>
      <div className="mr-1 h-[22px] w-[22px] rounded-[7px] bg-gradient-to-br from-accent to-[#8b7cf6]" />
      <h1 className="text-[13.5px] font-semibold tracking-[-0.01em]">Wealth forecast</h1>
      <span className="text-[12.5px] text-muted">
        age {currentAge} → {endAge}
      </span>
      <div className="ml-auto flex items-center gap-2">
        <div className="flex gap-0.5 rounded-lg bg-[#f4f4f5] p-[2.5px] text-[12px] text-muted">
          {(['real', 'nominal'] as const).map((unit) => (
            <button
              key={unit}
              type="button"
              onClick={() => onDisplayChange(unit)}
              aria-pressed={display === unit}
              aria-label={UNIT_LABEL[unit]}
              title={UNIT_LABEL[unit]}
              className={cn(
                'rounded-md px-2.5 py-1 font-medium',
                display === unit
                  ? 'bg-white text-ink shadow-[0_1px_2px_rgba(16,24,40,0.08)]'
                  : 'hover:text-ink',
              )}
            >
              {unit === 'real' ? 'Real $' : 'Nominal $'}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onRerun}
          className="rounded-lg bg-accent px-3.5 py-1.5 text-[12px] font-medium text-white shadow-[0_1px_2px_rgba(90,82,224,0.4)] hover:bg-accent-strong"
        >
          ↻ Re-run
        </button>
      </div>
    </header>
  );
}
