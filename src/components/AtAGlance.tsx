export interface MilestoneRow {
  label: string;
  age: number | null;
}

export interface AtAGlanceProps {
  narrative: string;
  milestones: MilestoneRow[];
}

export default function AtAGlance({ narrative, milestones }: AtAGlanceProps) {
  return (
    <section aria-labelledby="at-a-glance-heading" className="rounded-[18px] border border-hairline bg-card p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <h2 id="at-a-glance-heading" className="text-[16px] font-semibold tracking-[-0.02em] text-ink">At a glance</h2>
        <span aria-hidden="true" className="text-[24px] leading-none text-accent">✦</span>
      </div>
      <p className="mt-4 text-[12.5px] leading-[1.65] text-muted">{narrative}</p>
      <div className="mt-5 space-y-2.5">
        {milestones.map((m) => (
          <div key={m.label} className="flex items-baseline justify-between gap-3">
            <span className="text-[12.5px] font-semibold text-ink">{m.label}</span>
            <span className="tnum text-[11.5px] text-muted">
              {m.age === null ? '—' : `Age ${m.age}`}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
