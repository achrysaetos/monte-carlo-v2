import type { Insight, InsightKind } from '../lib/notes';

export interface AtAGlanceProps {
  narrative: string;
  insights: Insight[];
}

function InsightIcon({ kind }: { kind: InsightKind }) {
  const common = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true } as const;
  if (kind === 'risk') {
    return <svg {...common}><path d="M12 3 4.5 6v5.5c0 4.6 3.1 7.7 7.5 9.5 4.4-1.8 7.5-4.9 7.5-9.5V6L12 3Z" stroke="currentColor" strokeWidth="1.8" /><path d="m8.8 12 2.1 2.1 4.4-4.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
  }
  if (kind === 'outlook') {
    return <svg {...common}><path d="M4 17 9 12l3 3 7-8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /><path d="M15 7h4v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
  }
  return <svg {...common}><path d="M12 4v16M4 12h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.8" /></svg>;
}

export default function AtAGlance({ narrative, insights }: AtAGlanceProps) {
  return (
    <section aria-labelledby="at-a-glance-heading" className="rounded-[18px] border border-hairline bg-card p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <h2 id="at-a-glance-heading" className="text-[16px] font-semibold tracking-[-0.02em] text-ink">At a glance</h2>
        <span aria-hidden="true" className="text-[24px] leading-none text-accent">✦</span>
      </div>
      <p className="mt-4 text-[12.5px] leading-[1.65] text-muted">{narrative}</p>
      <div className="mt-5 space-y-4">
        {insights.map((insight) => (
          <div key={insight.kind} className="flex gap-3">
            <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
              <InsightIcon kind={insight.kind} />
            </span>
            <div className="min-w-0">
              <p className="text-[12.5px] font-semibold text-ink">{insight.title}</p>
              <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">{insight.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
