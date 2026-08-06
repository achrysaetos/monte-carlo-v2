import raw from '../../data/us_china_net_worth_by_age.csv?raw';

export const FX_RATE = 7.2; // CNY per USD — fixed conversion rate

export interface BenchmarkSeries {
  id: 'us10' | 'us1' | 'cn10' | 'cn1';
  label: string;
  vintage: string;
  values: Map<number, number>; // age → USD (CNY columns already converted)
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const fields: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        fields.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
    fields.push(current);
    rows.push(fields);
  }
  return rows;
}

const rows = parseCsv(raw);

export const BENCHMARK_HEADER: string[] = rows[0];

const SERIES_DEFS = [
  { id: 'us10', label: 'U.S. top 10%', vintage: '2022', col: 1, cny: false },
  { id: 'us1', label: 'U.S. top 1%', vintage: '2022', col: 2, cny: false },
  { id: 'cn10', label: 'China top 10%', vintage: '2018', col: 3, cny: true },
  { id: 'cn1', label: 'China top 1%', vintage: '2018', col: 4, cny: true },
] as const;

export const BENCHMARK_AGES: number[] = rows.slice(1).map((r) => Number(r[0]));

export const BENCHMARK_SERIES: BenchmarkSeries[] = SERIES_DEFS.map((def) => {
  const values = new Map<number, number>();
  for (const row of rows.slice(1)) {
    const age = Number(row[0]);
    const value = Number(row[def.col]);
    values.set(age, def.cny ? value / FX_RATE : value);
  }
  return { id: def.id, label: def.label, vintage: def.vintage, values };
});

export function benchmarkValueAt(age: number): (number | null)[] {
  return BENCHMARK_SERIES.map((s) => s.values.get(age) ?? null);
}
