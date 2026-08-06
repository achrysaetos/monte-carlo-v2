import { cn } from '../lib/cn';

export interface NotesRow {
  age: number;
  netWorth: string;
  homeValue?: string;
  down?: boolean;
  zero?: boolean;
}

export interface NotesProps {
  rows: NotesRow[];
  narrative?: string;
}

export default function Notes({ narrative, rows }: NotesProps) {
  const showHome = rows.some((row) => row.homeValue !== undefined);
  return (
    <section aria-label="Forecast notes" className="rounded-[18px] border border-hairline bg-card p-5 shadow-card">
      <h2 id="projection-heading" className="text-[16px] font-semibold tracking-[-0.02em] text-ink">
        Net worth by age
      </h2>
      {narrative && <p className="mt-3 text-[12.5px] leading-relaxed text-muted">{narrative}</p>}
      <div className="no-scrollbar mt-3 max-h-[252px] overflow-y-auto rounded-xl border border-hairline bg-white">
        <table
          aria-label="Net worth by age"
          className="w-full border-collapse text-right text-[11.5px] text-muted"
        >
          <thead>
            <tr className="border-b border-hairline text-left text-[10px] uppercase tracking-[0.08em] text-faint">
              <th scope="col" className="sticky top-0 bg-white py-1.5 pl-3 pr-3">
                Age
              </th>
              <th scope="col" className="sticky top-0 bg-white py-1.5 pl-3 pr-3 text-right">
                {showHome ? 'Cash amount' : 'Net worth'}
              </th>
              {showHome && (
                <th scope="col" className="sticky top-0 bg-white py-1.5 pl-3 pr-3 text-right">
                  Home value
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.age} className="border-b border-hairline/70 last:border-0">
                <th
                  scope="row"
                  className={cn(
                    'py-1 pl-3 pr-3 text-left font-medium',
                    row.zero ? 'text-faint' : row.down ? 'text-red-600' : 'text-ink',
                  )}
                >
                  {row.age}
                </th>
                <td className={cn('py-1 pl-3 pr-3 tnum', row.zero ? 'text-faint' : row.down && 'text-red-600')}>
                  {row.netWorth}
                </td>
                {showHome && (
                  <td className={cn('py-1 pl-3 pr-3 tnum', row.zero ? 'text-faint' : row.down && 'text-red-600')}>
                    {row.homeValue ?? '—'}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
