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

function LogoMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 28 28" className="h-7 w-7 shrink-0">
      <defs>
        <linearGradient id="logo-accent" x1="3" y1="3" x2="25" y2="25" gradientUnits="userSpaceOnUse">
          <stop stopColor="#5a52e0" />
          <stop offset="1" stopColor="#8b7cf6" />
        </linearGradient>
      </defs>
      <rect width="28" height="28" rx="9" fill="url(#logo-accent)" />
      <path d="M7 18.5 11.5 11l3 4 2.5-3.5L21 18.5" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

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
    <header className="flex items-center gap-3 border-b border-hairline/80 px-5 py-4 lg:px-7">
      <button
        type="button"
        aria-label={sidebarOpen ? 'Close controls' : 'Open controls'}
        aria-expanded={sidebarOpen}
        aria-controls="forecast-controls"
        onClick={onToggleSidebar}
        className="rounded-lg border border-hairline px-2 py-1 text-[11px] text-muted hover:text-ink md:hidden"
      >
        Controls
      </button>
      <div className="flex min-w-0 items-center gap-3">
        <LogoMark />
        <div className="min-w-0">
          <h1 className="text-[17px] font-semibold tracking-[-0.03em] text-ink">Wealth forecast</h1>
          <p className="text-[11.5px] text-muted">Monte Carlo Portfolio Simulation</p>
        </div>
        <span className="hidden text-[12px] text-muted xl:inline">age {currentAge} → {endAge}</span>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <div className="flex gap-1 rounded-xl bg-page p-1 text-[12px] text-muted">
          {(['nominal', 'real'] as const).map((unit) => (
            <button
              key={unit}
              type="button"
              onClick={() => onDisplayChange(unit)}
              aria-pressed={display === unit}
              aria-label={UNIT_LABEL[unit]}
              title={UNIT_LABEL[unit]}
              className={cn(
                'rounded-lg px-3 py-1.5 font-medium transition-colors',
                display === unit
                  ? 'bg-white text-accent shadow-sm'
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
          className="rounded-xl bg-accent px-4 py-2 text-[12px] font-semibold text-white shadow-[0_5px_14px_rgba(90,82,224,0.24)] transition-colors hover:bg-accent-strong"
        >
          ↻ Re-run
        </button>
      </div>
    </header>
  );
}
