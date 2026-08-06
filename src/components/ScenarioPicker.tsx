import { SCENARIOS } from '../lib/scenarios';

export interface ScenarioPickerProps {
  value: string | null;
  onSelect: (id: string) => void;
  onReset: () => void;
}

export default function ScenarioPicker({ value, onSelect, onReset }: ScenarioPickerProps) {
  return (
    <div className="mb-5">
      <div className="mb-2 flex items-center justify-between">
        <label
          htmlFor="forecast-scenario"
          className="text-[10px] font-semibold uppercase tracking-[0.14em] text-faint"
        >
          Scenario
        </label>
        <button
          type="button"
          onClick={onReset}
          disabled={value === null}
          className="text-[11px] font-medium text-muted hover:text-accent disabled:cursor-default disabled:opacity-40 disabled:hover:text-muted"
        >
          Reset
        </button>
      </div>
      <div className="relative">
        <select
          id="forecast-scenario"
          value={value ?? ''}
          onChange={(e) => onSelect(e.target.value)}
          className="h-[42px] w-full cursor-pointer appearance-none rounded-xl border border-hairline bg-white py-1.5 pl-3 pr-9 text-[12.5px] font-medium text-ink transition-colors hover:border-ink/20"
        >
          {value === null && (
            <option value="" disabled>
              Custom plan
            </option>
          )}
          {SCENARIOS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z"
            clipRule="evenodd"
          />
        </svg>
      </div>
    </div>
  );
}
