import type { ReactNode } from 'react';
import { HOME_FIELDS, MARKET_FIELDS, PLAN_FIELDS, RETIREMENT_FIELDS, SIM_FIELD, type FieldDef } from '../lib/fields';
import type { Params } from '../lib/types';
import ParamRow from './ParamRow';

export interface ControlPanelProps {
  params: Params;
  onChange: (patch: Partial<Params>) => void;
}

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="border-t border-hairline pt-4 first:border-t-0 first:pt-0">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Toggle({ checked, label, onChange }: { checked: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-muted">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-3.5 w-3.5 accent-accent"
      />
      {label}
    </label>
  );
}

export default function ControlPanel({ params, onChange }: ControlPanelProps) {
  const row = (def: FieldDef) => (
    <ParamRow
      key={def.key}
      def={def}
      value={params[def.key] as number}
      onChange={(v) => onChange({ [def.key]: v } as Partial<Params>)}
    />
  );
  return (
    <div className="space-y-4 pb-1">
      <Section title="Plan">{PLAN_FIELDS.map(row)}</Section>
      <Section title="Market">{MARKET_FIELDS.map(row)}</Section>
      <Section
        title="Home"
        action={<Toggle checked={params.buyHome} label="Own a home" onChange={(v) => onChange({ buyHome: v })} />}
      >
        {params.buyHome && HOME_FIELDS.map(row)}
      </Section>
      <Section
        title="Retirement"
        action={<Toggle checked={params.retire} label="Retire" onChange={(v) => onChange({ retire: v })} />}
      >
        {params.retire && RETIREMENT_FIELDS.map(row)}
      </Section>
      <Section title="Simulation">{row(SIM_FIELD)}</Section>
    </div>
  );
}
