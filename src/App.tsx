import { useCallback, useEffect, useMemo, useState } from 'react';
import AtAGlance, { type MilestoneRow } from './components/AtAGlance';
import ControlPanel from './components/ControlPanel';
import ForecastChartCard from './components/ForecastChartCard';
import Header from './components/Header';
import ScenarioPicker from './components/ScenarioPicker';
import SummaryCards from './components/SummaryCards';
import Notes, { type NotesRow } from './components/Notes';
import { useSimulation } from './hooks/useSimulation';
import { HOME_FIELDS, MARKET_FIELDS, RETIREMENT_FIELDS } from './lib/fields';
import { buildInflationFactors } from './lib/simulate';
import { toUnit } from './lib/convert';
import { formatMoney } from './lib/format';
import { buildNarrative } from './lib/notes';
import { findMilestoneAges, MILESTONE_TARGETS } from './lib/milestones';
import { cn } from './lib/cn';
import { parseParams, serializeParams } from './lib/url';
import { DEFAULT_PARAMS, type Params } from './lib/types';
import { matchScenario, SCENARIOS } from './lib/scenarios';

export default function App() {
  const [initialParams] = useState(() => parseParams(window.location.search));
  const [params, setParams] = useState<Params>(initialParams);
  const [scenarioId, setScenarioId] = useState(() => matchScenario(initialParams).id);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [openSection, setOpenSection] = useState('plan');
  const { result, error } = useSimulation(params);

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
      ...(Object.fromEntries(
        [...HOME_FIELDS, ...RETIREMENT_FIELDS].map((f) => [f.key, DEFAULT_PARAMS[f.key]]),
      ) as Partial<Params>),
      buyHome: DEFAULT_PARAMS.buyHome,
      retire: DEFAULT_PARAMS.retire,
      simCount: DEFAULT_PARAMS.simCount,
    };
    patch(defaults);
    setOpenSection('plan');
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
    buyHome: params.buyHome,
    homeAge: params.homeAge,
    homePrice: params.homePrice,
    homeTerm: params.homeTerm,
    retire: params.retire,
    retirementAge: params.retirementAge,
  });
  const zeroCashIndex = useMemo(() => {
    if (!result) return -1;
    return result.bands.findIndex((b, t) => t >= 1 && b.p50 <= 0);
  }, [result]);
  const ranOutAge: number | null = useMemo(() => {
    if (!result || zeroCashIndex === -1) return null;
    return result.ages[zeroCashIndex];
  }, [result, zeroCashIndex]);
  let peak = 0;
  const noteRows: NotesRow[] = result
    ? result.bands.map((band, i) => {
        const value = band.p50;
        const row: NotesRow = {
          age: band.age,
          netWorth: formatMoney(
            toUnit([value], [inflationFactors[i] ?? 1], params.display)[0],
          ),
          homeValue:
            result.homeEquity.length > 0
              ? formatMoney(
                  toUnit([result.homeEquity[i]], [inflationFactors[i] ?? 1], params.display)[0],
                )
              : undefined,
          down: value > 0 && value < peak,
          zero: value <= 0,
        };
        if (value > peak) peak = value;
        return row;
      })
    : [];
  const milestones: MilestoneRow[] = result
    ? findMilestoneAges(
        toUnit(result.bands.map((b) => b.p50), inflationFactors, params.display),
        result.ages,
        MILESTONE_TARGETS,
      ).map((age, i) => ({ label: formatMoney(MILESTONE_TARGETS[i]), age }))
    : [];

  return (
    <div className="min-h-screen bg-page px-3 py-3 sm:px-4 sm:py-4">
      <div className="mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-[1680px] flex-col overflow-hidden rounded-[20px] border border-hairline/80 bg-card shadow-[0_18px_60px_rgba(37,39,76,0.08)] sm:min-h-[calc(100vh-2rem)]">
        <Header
          display={params.display}
          sidebarOpen={sidebarOpen}
          onDisplayChange={(display) => patch({ display })}
          onRerun={rerun}
          onToggleSidebar={() => setSidebarOpen((open) => !open)}
        />
        <div className="flex min-h-0 flex-1 flex-col gap-4 p-3 sm:p-4 xl:grid xl:grid-cols-[288px_minmax(0,1fr)_304px] xl:items-start xl:gap-4">
          {sidebarOpen && (
            <button type="button" aria-label="Close controls" onClick={() => setSidebarOpen(false)} className="fixed inset-0 z-20 bg-ink/20 md:hidden" />
          )}
          <aside
            id="forecast-controls"
            aria-label="Forecast controls"
            className={cn(
              'fixed inset-y-0 left-0 z-30 w-[292px] overflow-y-auto bg-card shadow-xl md:static md:z-auto md:block md:h-auto md:w-auto md:shrink-0 md:overflow-visible md:shadow-none xl:col-start-1 xl:row-start-1',
              sidebarOpen ? 'block' : 'hidden md:block',
            )}
          >
            <div className="rounded-[18px] border border-hairline bg-card p-4 shadow-card">
              <div className="mb-4 flex items-center justify-between md:hidden">
                <span className="text-[12px] font-semibold text-ink">Forecast controls</span>
                <button type="button" aria-label="Close controls" onClick={() => setSidebarOpen(false)} className="rounded-md px-2 py-1 text-muted hover:text-ink">×</button>
              </div>
              <ScenarioPicker value={scenarioId} onSelect={applyScenario} onReset={resetPlan} />
              <ControlPanel
                params={params}
                onChange={patch}
                openSection={openSection}
                onOpenSectionChange={setOpenSection}
              />
              <p className="text-center text-[11px] text-faint">Seed: {params.seed}</p>
            </div>
          </aside>
          <main className="min-w-0 overflow-y-auto xl:col-start-2 xl:row-start-1">
            {invalid || error || !result ? (
              <div role={invalid || error ? 'alert' : 'status'} className="flex min-h-[420px] items-center justify-center rounded-[18px] border border-hairline bg-card p-6 text-muted shadow-card">
                {invalid ? 'Set your forecast horizon' : error ?? 'Calculating forecast…'}
              </div>
            ) : (
              <>
                <SummaryCards summary={result.summary} lastFactor={lastFactor} endAge={params.endAge} display={params.display} ranOutAge={ranOutAge} />
                <div className="mt-4">
                  <ForecastChartCard
                    result={result}
                    inflationFactors={inflationFactors}
                    display={params.display}
                    overlay={params.overlay}
                    onOverlayChange={(overlay) => patch({ overlay })}
                  />
                </div>
              </>
            )}
          </main>
          {result && (
            <div className="flex min-w-0 flex-col gap-4 xl:col-start-3 xl:row-start-1">
              <AtAGlance narrative={narrative} milestones={milestones} />
              <Notes rows={noteRows} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
