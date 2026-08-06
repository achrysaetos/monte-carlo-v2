import { useCallback, useEffect, useMemo, useState } from 'react';
import ControlPanel from './components/ControlPanel';
import FanChart from './components/FanChart';
import Header from './components/Header';
import ScenarioPicker from './components/ScenarioPicker';
import SummaryCards from './components/SummaryCards';
import Notes, { type NotesRow } from './components/Notes';
import { useSimulation } from './hooks/useSimulation';
import { MARKET_FIELDS } from './lib/fields';
import { buildInflationFactors } from './lib/simulate';
import { toUnit } from './lib/convert';
import { formatMoney } from './lib/format';
import { buildNarrative } from './lib/notes';
import { cn } from './lib/cn';
import { parseParams, serializeParams } from './lib/url';
import { DEFAULT_PARAMS, type Params } from './lib/types';
import { matchScenario, SCENARIOS } from './lib/scenarios';

export default function App() {
  const [initialParams] = useState(() => parseParams(window.location.search));
  const [params, setParams] = useState<Params>(initialParams);
  const [scenarioId, setScenarioId] = useState(() => matchScenario(initialParams).id);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { result, error, pending } = useSimulation(params);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.search = serializeParams(params);
    window.history.replaceState(null, '', url);
  }, [params]);

  const patch = useCallback((p: Partial<Params>) => setParams((prev) => ({ ...prev, ...p })), []);

  const applyScenario = useCallback(
    (id: string) => {
      const scenario = SCENARIOS.find((s) => s.id === id);
      if (!scenario) return;
      setScenarioId(id);
      patch(scenario.values);
    },
    [patch],
  );

  const rerun = useCallback(() => {
    patch({ seed: Math.floor(Math.random() * 2 ** 31) });
  }, [patch]);

  const resetPlan = useCallback(() => {
    const scenario = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];
    const defaults = {
      ...scenario.values,
      ...(Object.fromEntries(
        MARKET_FIELDS.map((f) => [f.key, DEFAULT_PARAMS[f.key]]),
      ) as Partial<Params>),
      simCount: DEFAULT_PARAMS.simCount,
    };
    patch(defaults);
  }, [patch, scenarioId]);

  const invalid = params.endAge <= params.currentAge;
  const inflationFactors = useMemo(
    () => (result ? buildInflationFactors(result.ages.length, params.inflation) : []),
    [result, params.inflation],
  );
  const lastFactor = inflationFactors.at(-1) ?? 1;
  const narrative = buildNarrative({
    currentAge: params.currentAge,
    initialBalance: params.initialBalance,
    annualSaving: params.annualSaving,
    annualSpending: params.annualSpending,
  });
  const noteRows: NotesRow[] = result
    ? result.bands.map((band, i) => ({
        age: band.age,
        median: formatMoney(
          toUnit([band.p50], [inflationFactors[i] ?? 1], params.display)[0],
        ),
      }))
    : [];

  return (
    <div className="flex h-screen flex-col">
      <Header
        display={params.display}
        currentAge={params.currentAge}
        endAge={params.endAge}
        sidebarOpen={sidebarOpen}
        onDisplayChange={(display) => patch({ display })}
        onRerun={rerun}
        onToggleSidebar={() => setSidebarOpen((open) => !open)}
      />
      <div className="flex min-h-0 flex-1">
        {sidebarOpen && (
          <button
            type="button"
            aria-label="Close controls"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-20 bg-ink/20 md:hidden"
          />
        )}
        <aside
          id="forecast-controls"
          aria-label="Forecast controls"
          className={cn(
            'fixed inset-y-0 left-0 z-30 w-[280px] overflow-y-auto border-r border-hairline bg-paper p-5 shadow-lg md:static md:z-auto md:block md:h-auto md:w-[252px] md:shrink-0 md:overflow-y-auto md:shadow-none',
            sidebarOpen ? 'block' : 'hidden md:block',
          )}
        >
          <div className="mb-5 flex items-center justify-between md:hidden">
            <span className="text-[12px] font-semibold text-ink">Forecast controls</span>
            <button
              type="button"
              aria-label="Close controls"
              onClick={() => setSidebarOpen(false)}
              className="rounded-md px-2 py-1 text-muted hover:text-ink"
            >
              ×
            </button>
          </div>
          <ScenarioPicker value={scenarioId} onSelect={applyScenario} />
          <ControlPanel params={params} onChange={patch} />
          <p className="mt-6 text-[11px] text-faint">
            {params.simCount.toLocaleString()} simulated futures · seed {params.seed}
          </p>
          <button
            type="button"
            onClick={resetPlan}
            className="mt-3 w-full rounded-lg border border-hairline px-3 py-1.5 text-[12px] font-medium text-muted hover:border-ink/20 hover:text-ink"
          >
            Reset
          </button>
        </aside>
        <main className="min-w-0 flex-1 overflow-y-auto p-6">
          {invalid || error || !result ? (
            <div
              role={invalid || error ? 'alert' : 'status'}
              className="flex h-full items-center justify-center text-muted"
            >
              {invalid ? 'Set your forecast horizon' : error ?? 'Calculating forecast…'}
            </div>
          ) : (
            <>
              {pending && (
                <div role="status" className="mb-3 text-[11px] text-muted">
                  Updating forecast…
                </div>
              )}
              <SummaryCards
                summary={result.summary}
                lastFactor={lastFactor}
                endAge={params.endAge}
                display={params.display}
              />
              <div className="mt-4 flex flex-col gap-6 lg:flex-row">
                <div className="min-w-0 flex-1">
                  <FanChart
                    result={result}
                    inflationFactors={inflationFactors}
                    display={params.display}
                    showPaths={params.showPaths}
                  />
                  <div className="mt-1 flex flex-wrap items-center gap-x-6 gap-y-2 px-1 text-[11.5px] text-muted">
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
                </div>
                <div className="lg:w-72 lg:shrink-0">
                  <Notes narrative={narrative} rows={noteRows} />
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
