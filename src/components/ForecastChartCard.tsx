import FanChart from './FanChart';
import type { SimulationResult, Unit } from '../lib/types';

export interface ForecastChartCardProps {
  result: SimulationResult;
  inflationFactors: number[];
  display: Unit;
  showPaths: boolean;
  simCount: number;
  pending: boolean;
  onTogglePaths: () => void;
}

export default function ForecastChartCard({
  result,
  inflationFactors,
  display,
  showPaths,
  simCount,
  pending,
  onTogglePaths,
}: ForecastChartCardProps) {
  return (
    <section
      aria-labelledby="portfolio-value-heading"
      className="rounded-[18px] border border-hairline bg-card p-4 shadow-card sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="portfolio-value-heading"
            className="text-[16px] font-semibold tracking-[-0.02em] text-ink"
          >
            Portfolio value over time
          </h2>
          <p className="mt-0.5 text-[11.5px] text-muted">
            {simCount.toLocaleString()} Monte Carlo simulations
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11.5px] text-muted">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-5 rounded-full bg-accent/25" />90% of futures
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-[2px] w-5 bg-ink" />Median
          </span>
          <button
            type="button"
            aria-pressed={showPaths}
            onClick={onTogglePaths}
            className="flex items-center gap-1.5 text-muted hover:text-ink"
          >
            <span className="inline-block h-[2px] w-5 bg-path/60" />Sample paths
          </button>
        </div>
      </div>
      <div className="mt-3">
        <FanChart
          result={result}
          inflationFactors={inflationFactors}
          display={display}
          showPaths={showPaths}
        />
      </div>
      <div className="mt-1 flex items-center justify-end gap-3 px-1 text-[11.5px] text-muted">
        <span role="status">{pending ? 'Updating…' : ''}</span>
      </div>
      <p className="mt-4 rounded-xl border border-hairline/80 bg-page/60 px-3.5 py-2.5 text-[11.5px] text-muted">
        This chart shows simulated portfolio outcomes ({display === 'nominal' ? 'nominal' : 'real'}
        {' dollars) based on your inputs.'}
      </p>
    </section>
  );
}
