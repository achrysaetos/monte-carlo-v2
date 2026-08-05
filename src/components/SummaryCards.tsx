import { cn } from '../lib/cn';
import { toUnit } from '../lib/convert';
import { formatMoney } from '../lib/format';
import type { Summary, Unit } from '../lib/types';

export interface SummaryCardsProps {
  summary: Summary;
  lastFactor: number;
  endAge: number;
  display: Unit;
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div>
      <div className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted">
        {label}
      </div>
      <div
        className={cn(
          'tnum mt-0.5 text-[27px] font-light tracking-[-0.02em] text-ink',
          accent && 'text-accent',
        )}
      >
        {value}
      </div>
    </div>
  );
}

export default function SummaryCards({ summary, lastFactor, endAge, display }: SummaryCardsProps) {
  const [median, p5] = toUnit([summary.medianAtEnd, summary.p5AtEnd], [lastFactor, lastFactor], display);
  const runOutText =
    summary.runOutProbability < 0.01
      ? '< 1%'
      : `${Math.round(summary.runOutProbability * 100)}%`;
  return (
    <div aria-live="polite" aria-atomic="true" className="flex flex-wrap items-baseline gap-x-11 gap-y-3">
      <Stat label={`Median at ${endAge}`} value={formatMoney(median)} />
      <Stat label="Even the worst 5% end with" value={formatMoney(p5)} />
      <Stat label="Chance of running out" value={runOutText} accent />
    </div>
  );
}
