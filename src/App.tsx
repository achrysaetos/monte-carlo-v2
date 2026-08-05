import { useCallback, useEffect, useState } from 'react';
import ControlPanel from './components/ControlPanel';
import FanChart from './components/FanChart';
import Header from './components/Header';
import SummaryCards from './components/SummaryCards';
import { useSimulation } from './hooks/useSimulation';
import { parseParams, serializeParams } from './lib/url';
import type { Params } from './lib/types';

export default function App() {
  const [params, setParams] = useState<Params>(() => parseParams(window.location.search));
  const { result, error } = useSimulation(params);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.search = serializeParams(params);
    window.history.replaceState(null, '', url);
  }, [params]);

  const patch = useCallback((p: Partial<Params>) => setParams((prev) => ({ ...prev, ...p })), []);

  const rerun = useCallback(() => {
    patch({ seed: Math.floor(Math.random() * 2 ** 31) });
  }, [patch]);

  const invalid = params.endAge <= params.currentAge;
  const lastFactor = result?.inflationFactors.at(-1) ?? 1;

  return (
    <div className="flex h-screen flex-col">
      <Header
        display={params.display}
        currentAge={params.currentAge}
        endAge={params.endAge}
        onDisplayChange={(display) => patch({ display })}
        onRerun={rerun}
      />
      <div className="flex min-h-0 flex-1">
        <aside className="w-[252px] shrink-0 overflow-y-auto border-r border-hairline p-5">
          <ControlPanel params={params} onChange={patch} />
          <p className="mt-6 text-[11px] text-faint">
            {params.simCount.toLocaleString()} simulated futures · seed {params.seed}
          </p>
        </aside>
        <main className="min-w-0 flex-1 overflow-y-auto p-6">
          {invalid || !result || error ? (
            <div className="flex h-full items-center justify-center text-muted">
              Set your forecast horizon
            </div>
          ) : (
            <>
              <SummaryCards
                summary={result.summary}
                lastFactor={lastFactor}
                endAge={params.endAge}
                display={params.display}
              />
              <div className="mt-4">
                <FanChart result={result} display={params.display} showPaths={params.showPaths} />
              </div>
              <div className="mt-1 flex items-center gap-6 px-1 text-[11.5px] text-muted">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-1.5 w-5 rounded-full bg-accent/30" />
                  90% of futures
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-[2px] w-5 bg-ink" />
                  Median
                </span>
                <button
                  type="button"
                  aria-pressed={params.showPaths}
                  onClick={() => patch({ showPaths: !params.showPaths })}
                  className="flex items-center gap-1.5 text-muted hover:text-ink"
                >
                  <span className="inline-block h-[2px] w-5 bg-path/60" />
                  Sample paths
                </button>
                <span className="ml-auto">Hover any age</span>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}