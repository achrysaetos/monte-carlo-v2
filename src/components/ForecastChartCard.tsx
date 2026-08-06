import FanChart from './FanChart';
import { cn } from '../lib/cn';
import { BENCHMARK_SERIES } from '../lib/benchmark';
import { BENCHMARK_STYLE } from '../lib/buildFanOption';
import type { Overlay, SimulationResult, Unit } from '../lib/types';

export interface ForecastChartCardProps {
  result: SimulationResult;
  inflationFactors: number[];
  display: Unit;
  overlay: Overlay;
  onOverlayChange: (overlay: Overlay) => void;
}

const OVERLAY_LABEL: Record<Overlay, string> = {
  off: 'Off',
  paths: 'Sample paths',
  bench: 'Benchmark',
};

export default function ForecastChartCard({
  result,
  inflationFactors,
  display,
  overlay,
  onOverlayChange,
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
            Net worth over time
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11.5px] text-muted">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-5 rounded-full bg-accent/25" />90% of futures
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-[2px] w-5 bg-ink" />Median
          </span>
          <div className="flex gap-1 rounded-xl bg-page p-1 text-[12px] text-muted">
            {(['off', 'paths', 'bench'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onOverlayChange(mode)}
                aria-pressed={overlay === mode}
                className={cn(
                  'rounded-lg px-2.5 py-1 font-medium transition-colors',
                  overlay === mode ? 'bg-white text-accent shadow-sm' : 'hover:text-ink',
                )}
              >
                {OVERLAY_LABEL[mode]}
              </button>
            ))}
          </div>
          {overlay === 'paths' && (
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-[2px] w-5 bg-path/60" />Sample paths
            </span>
          )}
          {overlay === 'bench' &&
            BENCHMARK_SERIES.map((series) => {
              const style = BENCHMARK_STYLE[series.id];
              return (
                <span
                  key={series.id}
                  className="flex items-center gap-1.5 text-[11.5px] text-muted"
                  title={series.id.startsWith('cn') ? 'Converted from CNY at 7.2/USD' : undefined}
                >
                  <span
                    className="inline-block h-[2px] w-5"
                    style={{
                      borderTop: `2px ${style.dashed ? 'dashed' : 'solid'} ${style.color}`,
                    }}
                  />
                  {series.label} ({series.vintage})
                </span>
              );
            })}
        </div>
      </div>
      <div className="mt-3">
        <FanChart
          result={result}
          inflationFactors={inflationFactors}
          display={display}
          overlay={overlay}
        />
      </div>
    </section>
  );
}
