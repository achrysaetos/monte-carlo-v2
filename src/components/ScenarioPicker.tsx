import { SCENARIOS } from '../lib/scenarios';

export interface ScenarioPickerProps {
  value: string;
  onSelect: (id: string) => void;
}

export default function ScenarioPicker({ value, onSelect }: ScenarioPickerProps) {
  return (
    <div className="mb-5">
      <label
        htmlFor="forecast-scenario"
        className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.14em] text-faint"
      >
        Scenario
      </label>
      <select
        id="forecast-scenario"
        value={value}
        onChange={(e) => onSelect(e.target.value)}
        className="h-[42px] w-full rounded-xl border border-hairline bg-white py-1.5 pl-3 pr-9 text-[12.5px] font-medium text-ink focus:outline-none focus:ring-1 focus:ring-accent"
      >
        {SCENARIOS.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
    </div>
  );
}
