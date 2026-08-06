export interface NotesRow {
  age: number;
  median: string;
}

export interface NotesProps {
  narrative: string;
  rows: NotesRow[];
}

export default function Notes({ narrative, rows }: NotesProps) {
  return (
    <section aria-label="Forecast notes">
      <p className="text-[12.5px] leading-relaxed text-muted">{narrative}</p>
      <div className="mt-3 max-h-56 overflow-y-auto rounded-lg border border-hairline bg-white">
        <table
          aria-label="Expected balance by age"
          className="w-full border-collapse text-right text-[11.5px] text-muted"
        >
          <thead>
            <tr className="border-b border-hairline text-left text-[10px] uppercase tracking-[0.08em] text-faint">
              <th scope="col" className="sticky top-0 bg-white py-1.5 pl-3 pr-3">
                Age
              </th>
              <th scope="col" className="sticky top-0 bg-white py-1.5 pl-3 pr-3">
                Expected balance
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.age} className="border-b border-hairline/70 last:border-0">
                <th scope="row" className="py-1 pl-3 pr-3 text-left font-medium text-ink">
                  {row.age}
                </th>
                <td className="py-1 pl-3 pr-3 tnum">{row.median}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
