# Home & Retirement Design

Date: 2026-08-05
Status: Approved

## Purpose

Add two optional sections to the wealth forecast:

1. **Home purchase** — buy a home at a given age with a down payment, amortized mortgage, and appreciation. The home contributes to net worth.
2. **Retirement** — retire at a given age; saving stops and spending switches to a retirement rate.

Both sections are **off by default**. When off, behavior is byte-identical to today (all 88 existing tests pass unchanged).

## Design decisions

- **Full home model.** Down payment is a one-time portfolio withdrawal at the purchase age. The mortgage is amortized (constant nominal monthly payment over the loan term); the annual payment comes out of the portfolio each year. The home appreciates independently. Upkeep (property tax + maintenance + insurance) is modeled as a percent of the home's current value, paid yearly from purchase onward — including after the loan is paid off.
- **Net worth = portfolio + home equity everywhere.** Chart bands, sample paths, summary cards, and the notes table all show net worth. Run-out is net-worth-based: a path runs out when net worth ≤ 0 at any age ≥ 1 (home equity counts as spendable; consequence accepted — run-out will be ~0% whenever the home has positive equity, since equity is deterministic and the portfolio is floored at 0).
- **Retirement = flow switch.** Before `retirementAge`, net flow = `annualSaving − annualSpending` (existing Plan fields). At `retirementAge`, net flow becomes `−retirementSpending`.
- **Time-varying flows inside the existing engine.** `simulate` keeps its single loop; the per-age flow replaces the scalar `netFlow`. Amortization and appreciation are pure, deterministic functions (no RNG), computed in a new `homeSchedule` module and shared by `summarize` and the UI.
- **URL stores resolved values.** All new params serialize via the existing codec; toggles follow the `showPaths` convention (`true`/`false`).

## Data model

New `Params` fields (all in `DEFAULT_PARAMS`):

| Field | Default | Range | Step | Kind | URL key |
|---|---|---|---|---|---|
| `buyHome` | false | — | — | toggle | `home` |
| `homeAge` | 35 | 1–120 | 1 | age | `hage` |
| `homePrice` | 1_000_000 | 0–10M | 1000 | money | `hprice` |
| `downPct` | 20 | 0–100 | 1 | pct | `hdown` |
| `homeRate` | 6.5 | 0–20 | 0.25 | pct | `hrate` |
| `homeTerm` | 30 | 1–40 | 1 | count | `hterm` |
| `homeAppreciation` | 3 | −5–15 | 0.5 | pct | `happr` |
| `homeUpkeep` | 3.5 | 0–10 | 0.1 | pct | `hupk` |
| `retire` | false | — | — | toggle | `retire` |
| `retirementAge` | 40 | 1–120 | 1 | age | `retage` |
| `retirementSaving` | 0 | 0–1M | 1000 | money | `retsave` |
| `retirementSpending` | 60_000 | 0–1M | 1000 | money | `retspend` |

Keys avoid colliding with the existing `ret` (expected return). Toggles serialize as `true`/`false`, parsed leniently (anything else → fallback).

`EngineParams` gains the same fields as **optional** (absent → disabled). This keeps the existing `simulate` tests compiling and passing unchanged.

## Engine

### `buildFlows(params, steps) → number[]` (new, `simulate.ts`)

Per-step (t is the 0-based step; `age = currentAge + t`):

- **Base**: `retire` on and `age ≥ retirementAge` → `retirementSaving − retirementSpending` (net, both nominal; saving defaults to 0); else `annualSaving − annualSpending`.
- **Home** (when `buyHome` on and `age ≥ homeAge` and `age ≤ endAge`):
  - One-time `−price × downPct/100` at the step where `age = homeAge`.
  - `−annualPayment` (constant nominal, below) each step after purchase until the loan is paid off.
  - `−price × (1 + appr/100)^(yearsSincePurchase) × upkeep/100` each step after purchase (upkeep scales with current home value).
- `homeAge < currentAge` (already purchased): no down payment inside the horizon; the mortgage and upkeep flows still apply. `homeAge > endAge`: no home flows at all.
- `retirementAge ≤ currentAge` (already retired): retirement spending applies from step 0.

### `homeSchedule(params) → { homeValue: number[], remainingLoan: number[] }` (new module `src/lib/home.ts`)

Pure, deterministic, one entry per step `t ∈ [0, steps)`:

- `homeValue[t] = price × (1 + appr/100)^(max(0, t − purchaseStep))`.
- Monthly rate `i = (homeRate/100)/12`; `monthlyPayment = P × i / (1 − (1+i)^(−12·term))` where `P = price × (1 − downPct/100)`.
- `remainingLoan[t]` = loan balance after `(t − purchaseStep) × 12` months of the monthly recurrence `Bₘ₊₁ = Bₘ(1+i) − monthlyPayment`, capped at `[0, P]`, zero once the term ends. When `purchaseStep < 0`, the loan is already partially amortized at `t = 0`.
- `equity[t] = homeValue[t] − remainingLoan[t]` (may be negative early — underwater allowed).
- Both arrays are empty when the section is off or `homeAge > endAge`.

### `simulate` change

`netFlow` becomes `flows[t]`: `balance = Math.max(0, balance + flows[t]); balance = Math.max(0, balance × exp(...))`. Everything else unchanged. Validation extends to the new optional fields when present (integers, finite, rate ≥ 0, term ≥ 1, downPct ∈ [0,100], upkeep ≥ 0, appreciation > −100).

**Timing semantics (amended 2026-08-05 after implementation):** the flow at age A funds the year [A, A+1] — the engine applies `flows[t-1]` at step t. `data[0]` is the raw initial balance; the final age's flow applies to the year after the horizon and is unused. Consequently the home's equity first appears in the snapshot one step AFTER the purchase age (the down payment and first-year mortgage payments leave the portfolio during the purchase year), keeping net worth flat through the purchase year — the down payment is a pure cash→equity transfer. An already-owned home (purchase before `currentAge`) is unaffected. Buying at `endAge` has no effect within the horizon.

### `summarize` change (`percentiles.ts`)

New optional parameter `equity?: number[]` (one per step, or absent):

- Bands and summary percentiles computed on `netWorth = data[s·steps+t] + equity[t]`.
- Run-out: path counts if `∃ t ≥ 1: netWorth ≤ 0`. With no equity, portfolio is floored ≥ 0 so `≤ 0` ≡ `=== 0` — the existing tests pass unchanged.

### `useSimulation` / `SimulationResult`

- Hook computes `homeSchedule` and passes equity into `summarize`; builds display paths as `portfolioPath + equity` per age.
- `SimulationResult` gains `homeValue: number[]` and `remainingLoan: number[]` (empty when off) for the notes table.
- `engineParams` memo dependency list grows to include the new numeric fields (home/retirement param changes recompute; display-only params still don't).

## UI

- **ControlPanel**: two new sections between Market and Simulation — "Home" and "Retirement" — each with a toggle in its header row (styled checkbox/switch, accessible label). Fields render with the existing `ParamRow` (slider + inline edit) and are hidden while the section is off.
- **Chart**: title changes "Portfolio value over time" → "Net worth over time". Bands and sample paths are net worth. (When both sections are off, this is the same line as today since equity is zero.)
- **Notes table**: `Age | Net worth | Home value`. The Home value column appears when the simulation carries a home schedule (i.e., `buyHome` on and the purchase age within the horizon; an out-of-horizon purchase shows no column rather than a column of dashes — deviation from the original wording, deliberate); home values are deterministic (same on every path).
- **At a glance**: `buildNarrative` gains optional sentences: "You buy a $450K home at 30 with a 30-year loan." and "You retire at 65." (only when enabled).
- **Reset**: restores home/retirement sections to their defaults (off, default values), like market fields. Seed and display remain untouched.

## Edge cases

- `homeAge < currentAge` — already-owned home: amortize from purchase, slice to horizon, no down payment taken again.
- `retirementAge ≤ currentAge` — already retired: retirement spending from step 0.
- `homeAge > endAge` — no home effect; equity arrays empty.
- `retirementAge > endAge` — switch never fires; flows stay working-life.
- `downPct = 0` — full-loan purchase; equity starts at 0 and grows via appreciation/amortization.
- Negative `homeAppreciation` allowed (down to −5) — equity can shrink; run-out may trigger via net worth ≤ 0.

## What does not change

`rng`, `EChart`/`FanChart` internals (option builder receives net-worth data as today), `ScenarioPicker`, `format`, `convert`, `cn`, `ParamRow`, `Header`.

## Testing

- `simulate.ts` / new home module: amortization balance vs closed-form `P(1+i)ᵐ − PMT·((1+i)ᵐ−1)/i`; appreciation compounding; constant payment; one-time down payment only at the purchase step; upkeep scales with current value; retirement switch; already-owned / already-retired / out-of-horizon cases; zero-vol exact recurrence with flows; determinism.
- `percentiles.ts`: equity-shifted bands; run-out on net worth ≤ 0 with negative equity; unchanged behavior without equity.
- `url.ts`: round-trip full params including new fields; clamping; toggle parsing.
- `fields.ts`: new defs within bounds; `useSimulation`: recompute on home/retirement param changes.
- `App.test.tsx`: toggles drive URL; notes table shows Home value column when on; narrative sentences; Reset restores home/retirement defaults.
- e2e: extend the smoke test — toggle Home on, assert `home=true` in the URL and the Home value column appears.

## Out of scope (accepted simplifications)

- PMI for down payments < 20%, refinancing, selling/downsizing, home-price volatility (appreciation is deterministic).
- Social Security / pensions — enter net retirement spending instead.
- Inflation-indexed saving/spending (existing model keeps fixed nominal flows; unchanged here).
