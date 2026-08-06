# Notes Section Design

Date: 2026-08-05
Status: Approved

## Purpose

Add a responsive notes section under the main chart explaining, in plain language, what the current inputs are (age, starting balance, annual save/spend) and what the chart expects to happen (median balance at each age). The narrative reflects the *live* inputs — it updates as the user edits sliders or switches scenarios — so it doubles as an explanation of "what input changes this forecast assumes".

## Design decisions

- **Narrative format (three sentences, user-specified):** "You are 30 years old. You have $1M. You spend $40k each year." No mention of horizon or market assumptions (per user).
- **Table format (user-specified):** Age + Median columns, one row per age, values in the currently selected display unit (real/nominal), matching the chart.
- **Dynamic, not per-scenario copy:** narrative sentences are built from live `params`; the table is built from the live simulation `bands` (p50 per age). No scenario-id branching.
- **Responsive:** the narrative wraps naturally; the table lives in a scrollable wrapper (`max-h` + `overflow-y-auto`) so a 36-row table stays compact on mobile. Same pattern the removed chart-data table used.

## Wording rules

For `currentAge`, `initialBalance`, `annualSaving`, `annualSpending`:

- Spend only (`spending > 0`, `saving = 0`): "You are {age}. You have {balance}. You spend {spend} each year."
- Save only (`saving > 0`, `spending = 0`): "You are {age}. You have {balance}. You save {save} each year."
- Both nonzero: "You are {age}. You have {balance}. You save {save} and spend {spend} each year."
- Neither: "You are {age}. You have {balance}. You don't save or spend each year."

Amounts formatted with the existing `formatMoney` (compact: $1M, $250K). The narrative uses today-dollar values, so no unit conversion applies (only future table values need it).

## Components

### `src/lib/notes.ts` (new, pure)

```ts
export interface NarrativeInput {
  currentAge: number;
  initialBalance: number;
  annualSaving: number;
  annualSpending: number;
}

export function buildNarrative(input: NarrativeInput): string;
```

Returns the three-sentence paragraph per the wording rules above.

### `src/components/Notes.tsx` (new)

Props: `{ narrative: string; ages: number[]; medians: number[] }` — receives the already-converted, already-formatted median strings and the age labels. The component stays dumb: it knows nothing about units or formatting; `App` does the conversion (p50 per band via `toUnit` → `formatMoney`).

### Wiring — `src/App.tsx`

Render `<Notes>` inside the `result`-ready branch of the main column, **to the right of the chart** (chart + legend in the left column, notes in a fixed-width right column, stacking vertically below the chart on narrow screens via `lg:` breakpoints). `App` computes: the narrative string via `buildNarrative(params)` and the per-age median strings via `bands[i].p50` → `toUnit` (display unit) → `formatMoney`.

## What does not change

Engine, percentiles, URL codec, `useSimulation`, `ScenarioPicker`, `ParamRow`, `EChart`, `SummaryCards`, `Params` type.

## Testing

- `src/lib/notes.test.ts`: wording rules — spend only, save only, both, neither — and compact formatting (e.g. `$1M` for 1,000,000).
- `src/components/Notes.test.tsx`: narrative renders; table renders one row per age with the passed median values; correct aria-label.
- `src/App.test.tsx`: one assertion that the notes section (narrative + table) appears under the chart with default params.
