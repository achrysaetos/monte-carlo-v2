import type { ReactNode } from 'react';
import { MARKET_FIELDS, PLAN_FIELDS, SIM_FIELD, type FieldDef } from '../lib/fields';
import type { Params } from '../lib/types';
import ParamRow from './ParamRow';

export interface ControlPanelProps {
  params: Params;
  onChange: (patch: Partial<Params>) => void;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-hairline pt-4 first:border-t-0 first:pt-0">
      <h2 className="mb-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">
        {title}
      </h2>
      {children}
    </section>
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
      <Section title="Simulation">{row(SIM_FIELD)}</Section>
    </div>
  );
}
