import { useRef, useState } from 'react';
import { cn } from '../lib/cn';
import { normalizeFieldValue, type FieldDef } from '../lib/fields';
import { formatMoney, formatPercent } from '../lib/format';

export interface ParamRowProps {
  def: FieldDef;
  value: number;
  onChange: (value: number) => void;
}

function formatValue(def: FieldDef, value: number): string {
  switch (def.kind) {
    case 'money':
      return formatMoney(value);
    case 'pct':
      return formatPercent(value);
    default:
      return String(value);
  }
}

export default function ParamRow({ def, value, onChange }: ParamRowProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const doneRef = useRef(false);

  const start = () => {
    doneRef.current = false;
    setDraft(String(value));
    setEditing(true);
  };

  const commit = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    const n = Number(draft);
    if (Number.isFinite(n)) onChange(normalizeFieldValue(n, def));
    setEditing(false);
  };

  return (
    <div className="mb-3">
      <div className="flex items-baseline justify-between">
        <span className="text-[12.5px] text-[#4c4f56]">{def.label}</span>
        {editing ? (
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commit();
              if (e.key === 'Escape') { doneRef.current = true; setEditing(false); }
            }}
            aria-label={`${def.label} value`}
            className="tnum w-24 rounded border border-[#e4e5e8] px-1.5 py-0.5 text-right text-[12.5px] font-semibold text-ink focus:outline-none focus:ring-1 focus:ring-accent"
          />
        ) : (
          <button
            type="button"
            onClick={start}
            aria-label={`Edit ${def.label}`}
            className={cn(
              'tnum text-[12.5px] font-semibold text-ink hover:text-accent',
              def.key === 'annualSaving' && 'text-save',
            )}
          >
            {formatValue(def, value)}
          </button>
        )}
      </div>
      <input
        type="range"
        min={def.min}
        max={def.max}
        step={def.step}
        value={value}
        onChange={(e) => onChange(normalizeFieldValue(Number(e.target.value), def))}
        aria-label={`${def.label} slider`}
        className="mt-1.5 h-1 w-full cursor-pointer appearance-none rounded-full bg-track accent-accent"
      />
    </div>
  );
}
