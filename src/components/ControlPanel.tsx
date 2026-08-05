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
    <section className="mb-5">
      <h2 className="mb-3 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-faint">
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
    <div>
      <Section title="Plan">{PLAN_FIELDS.map(row)}</Section>
      <Section title="Market">{MARKET_FIELDS.map(row)}</Section>
      <Section title="Simulation">{row(SIM_FIELD)}</Section>
    </div>
  );
}