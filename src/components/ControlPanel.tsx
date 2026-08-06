import { type ReactNode } from 'react';
import { HOME_FIELDS, MARKET_FIELDS, PLAN_FIELDS, RETIREMENT_FIELDS, SIM_FIELD, type FieldDef } from '../lib/fields';
import { cn } from '../lib/cn';
import type { Params } from '../lib/types';
import ParamRow from './ParamRow';

export interface ControlPanelProps {
  params: Params;
  onChange: (patch: Partial<Params>) => void;
  openSection: string;
  onOpenSectionChange: (section: string) => void;
}

function Section({
  id,
  title,
  open,
  onToggle,
  action,
  children,
}: {
  id: string;
  title: string;
  open: boolean;
  onToggle: () => void;
  action?: ReactNode;
  children: ReactNode;
}) {
  const panelId = `${id}-panel`;
  return (
    <section className="border-t border-hairline pt-4 first:border-t-0 first:pt-0">
      <div className={cn('flex items-center justify-between', open && 'mb-3')}>
        <h2>
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            aria-controls={open ? panelId : undefined}
            className="flex items-center gap-1 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-faint hover:text-ink"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
              className={cn(
                'h-3 w-3 transition-transform motion-reduce:transition-none',
                open && 'rotate-180',
              )}
            >
              <path
                fillRule="evenodd"
                d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z"
                clipRule="evenodd"
              />
            </svg>
            {title}
          </button>
        </h2>
        {action}
      </div>
      {open && <div id={panelId}>{children}</div>}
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

export default function ControlPanel({
  params,
  onChange,
  openSection,
  onOpenSectionChange,
}: ControlPanelProps) {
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
      <Section id="plan" title="Plan" open={openSection === 'plan'} onToggle={() => onOpenSectionChange('plan')}>
        {PLAN_FIELDS.map(row)}
      </Section>
      <Section id="market" title="Market" open={openSection === 'market'} onToggle={() => onOpenSectionChange('market')}>
        {MARKET_FIELDS.map(row)}
      </Section>
      <Section
        id="home"
        title="Home"
        open={openSection === 'home'}
        onToggle={() => onOpenSectionChange('home')}
        action={
          <Toggle
            checked={params.buyHome}
            label="Own a home"
            onChange={(v) => {
              onChange({ buyHome: v });
              if (v) onOpenSectionChange('home');
            }}
          />
        }
      >
        {params.buyHome ? (
          HOME_FIELDS.map(row)
        ) : (
          <p className="text-[11px] text-faint">Turn on "Own a home" to configure.</p>
        )}
      </Section>
      <Section
        id="retirement"
        title="Retirement"
        open={openSection === 'retirement'}
        onToggle={() => onOpenSectionChange('retirement')}
        action={
          <Toggle
            checked={params.retire}
            label="Retire"
            onChange={(v) => {
              onChange({ retire: v });
              if (v) onOpenSectionChange('retirement');
            }}
          />
        }
      >
        {params.retire ? (
          RETIREMENT_FIELDS.map(row)
        ) : (
          <p className="text-[11px] text-faint">Turn on "Retire" to configure.</p>
        )}
      </Section>
      <Section id="simulation" title="Simulation" open={openSection === 'simulation'} onToggle={() => onOpenSectionChange('simulation')}>
        {row(SIM_FIELD)}
      </Section>
    </div>
  );
}
