# Scenarios Design

Date: 2026-08-05
Status: Approved

## Purpose

Add a "Scenarios" feature: named parameter presets a user can apply with one click, replacing manual field-by-field entry. Ship with three scenarios:

1. **Leave it alone** — age 25 → 60, $200k initial, no saving/spending (the current defaults).
2. **Early retire** — age 30 → 60, $1M initial, spend $40k/yr.
3. **Big saver** — age 22 → 60, $0 initial, save $100k/yr.

## Design decisions

- **Scenario = preset, not state.** Selecting a scenario fills in the plan fields like Reset does. Editing fields afterward works normally; the selector keeps its label. No "Custom" tracking, no drift detection.
- **URL stores resolved values.** The scenario id is never serialized. Shared links carry the actual numbers via the existing URL codec (untouched).
- **Plan fields only.** Scenarios set `currentAge`, `endAge`, `initialBalance`, `annualSaving`, `annualSpending`. Market assumptions (expected return 7%, volatility 15%, inflation 2.5%) remain at defaults for all scenarios.
- **Native `<select>` picker** in the sidebar, above the Plan section, labeled "Scenario".

## Data model

New module `src/lib/scenarios.ts`:

```ts
export type PlanValues = Pick<
  Params,
  'currentAge' | 'endAge' | 'initialBalance' | 'annualSaving' | 'annualSpending'
>;

export interface Scenario {
  id: string;
  name: string;
  values: PlanValues;
}

export const SCENARIOS: Scenario[] = [
  { id: 'leave-it', name: 'Leave it alone', values: { currentAge: 25, endAge: 60, initialBalance: 200_000, annualSaving: 0, annualSpending: 0 } },
  { id: 'early-retire', name: 'Early retire', values: { currentAge: 30, endAge: 60, initialBalance: 1_000_000, annualSaving: 0, annualSpending: 40_000 } },
  { id: 'big-saver', name: 'Big saver', values: { currentAge: 22, endAge: 60, initialBalance: 0, annualSaving: 100_000, annualSpending: 0 } },
];

export function matchScenario(params: Params): Scenario;
```

`matchScenario` returns the scenario whose plan values exactly equal the params' plan values (params are already step-normalized from the URL), falling back to `SCENARIOS[0]`.

All preset values fall within existing `FieldDef` bounds (verified by tests).

## UI

- `ScenarioPicker` component (`src/components/ScenarioPicker.tsx`): a native `<select>` with `aria-label="Scenario"`, options rendered from `SCENARIOS`.
- Rendered in `App.tsx`'s sidebar above `<ControlPanel/>`.
- `App` holds `scenarioId` in local state (never in `params`/URL), initialized with `matchScenario(initialParams).id`.
- Selecting a scenario: `patch(scenario.values)` + `setScenarioId(id)`.
- Reset restores the currently selected scenario's plan values, the default market values, and the default `simCount` — without changing the picker (Reset = "back to this scenario's baseline", not "back to scenario 1").

## What does not change

Engine (`simulate`), percentiles, URL codec, `useSimulation`, `ParamRow`, `EChart`, `Params` type (no new fields).

## Testing

- `src/lib/scenarios.test.ts`: unique ids, non-empty names, every scenario value within its field's bounds, `endAge > currentAge`.
- `src/App.test.tsx`: selecting "Early retire" drives the URL to the resolved values (`horizon=60&bal=1000000&spend=40000`); Reset restores the selected scenario's values and default market/simCount while keeping the picker.
- e2e (`e2e/app.spec.ts`): extend the smoke test with a scenario selection step asserting the URL updates.
