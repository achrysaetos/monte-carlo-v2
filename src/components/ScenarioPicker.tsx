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
        className="mb-2 block text-[9.5px] font-semibold uppercase tracking-[0.14em] text-faint"
      >
        Scenario
      </label>
      <select
        id="forecast-scenario"
        value={value}
        onChange={(e) => onSelect(e.target.value)}
        className="w-full rounded-md border border-hairline bg-white px-3 py-1.5 text-[12.5px] font-medium text-ink focus:outline-none focus:ring-1 focus:ring-accent"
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
