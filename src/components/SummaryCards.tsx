import { cn } from '../lib/cn';
import { toUnit } from '../lib/convert';
import { formatMoney, formatRunOutProbability } from '../lib/format';
import type { Summary, Unit } from '../lib/types';

export interface SummaryCardsProps {
  summary: Summary;
  lastFactor: number;
  endAge: number;
  display: Unit;
  ranOutAge: number | null;
}

function Stat({ label, value, accent, className }: { label: string; value: string; accent?: boolean; className?: string }) {
  return (
    <div className={className}>
      <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
        {label}
      </div>
      <div
        className={cn(
          'tnum mt-1 text-[32px] font-semibold tracking-[-0.03em] text-ink',
          accent && 'text-accent',
        )}
      >
        {value}
      </div>
    </div>
  );
}

export default function SummaryCards({ summary, lastFactor, endAge, display, ranOutAge }: SummaryCardsProps) {
  const [median, p5] = toUnit([summary.medianAtEnd, summary.p5AtEnd], [lastFactor, lastFactor], display);
  const runOutText = formatRunOutProbability(summary.runOutProbability);
  return (
    <section
      aria-live="polite"
      aria-atomic="true"
      className="rounded-[18px] border border-hairline bg-card p-5 shadow-card"
    >
      {ranOutAge !== null && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[12.5px] font-semibold text-red-700">
          You ran out of cash at age {ranOutAge}
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-3 lg:gap-0">
      <Stat label={`Median at ${endAge}`} value={formatMoney(median)} />
        <Stat
          label="Even the worst 5% end with"
          value={formatMoney(p5)}
          className="lg:border-l lg:border-hairline lg:pl-6"
        />
        <Stat
          label="Chance of running out"
          value={runOutText}
          accent
          className="lg:border-l lg:border-hairline lg:pl-6"
        />
      </div>
    </section>
  );
}
