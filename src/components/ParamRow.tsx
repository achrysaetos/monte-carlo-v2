import { useRef, useState } from 'react';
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
        <span className="text-[12px] font-medium text-muted">
          {def.label}
          {def.hint && (
            <span
              aria-hidden="true"
              title={def.hint}
              className="ml-1 inline-flex h-3.5 w-3.5 cursor-default items-center justify-center rounded-full bg-faint/20 text-[9px] font-bold text-faint"
            >
              i
            </span>
          )}
        </span>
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
            className="param-edit tnum w-24 bg-transparent text-right text-[12px] font-semibold text-ink focus:text-accent"
          />
        ) : (
          <button
            type="button"
            onClick={start}
            aria-label={`Edit ${def.label}`}
            className="tnum w-24 text-right text-[12px] font-semibold text-ink hover:text-accent"
          >
            {formatValue(def, value)}
          </button>
        )}
      </div>
      <input
        type="range"
        min={def.min}
        max={def.max}
        step={def.sliderStep ? def.sliderStep(value) : def.step}
        value={value}
        onChange={(e) => onChange(normalizeFieldValue(Number(e.target.value), def))}
        aria-label={`${def.label} slider`}
        className="mt-1.5 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-track accent-accent"
      />
    </div>
  );
}
