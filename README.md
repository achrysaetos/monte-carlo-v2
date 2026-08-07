# Monte Carlo Forecast

Interactive Monte Carlo wealth forecasting. Simulate decades of saving, spending, home buying, and retirement — and see the range of outcomes, not just one line.

![App screenshot](./screenshot.png)

## Features

- **Monte Carlo engine** — geometric Brownian motion with drift-adjusted returns (mean matches your "expected return"; percentile bands show the spread)
- **Percentile fan chart** — p5–p95 bands, 40 sample paths, and a benchmark overlay (US/China net worth by age)
- **Home purchase** — down payment, fixed-rate mortgage amortization, appreciation, and upkeep, all integrated into the cash-flow simulation
- **Retirement** — flows switch from save/spend to retirement save/spend at a chosen age, stacked with any home costs
- **Real vs nominal dollars** — toggle to view today's dollars (inflation-adjusted) or future dollars
- **At a glance** — median path milestones ($1M / $2M / $5M / $10M) and a plain-language narrative
- **Shareable state** — the whole plan is encoded in the URL

## Getting started

```bash
npm install
npm run dev       # start the dev server
npm test          # run unit tests (vitest)
npm run e2e       # run Playwright end-to-end tests
npm run build     # typecheck + production build
```

## How it works

Each simulation draws annual returns from a lognormal distribution with `mu = ln(1 + return) - volatility²/2`, applies your yearly cash flow (saving − spending, plus any mortgage payment, down payment, and upkeep), and floors the balance at zero. Percentiles are computed per age across all runs. The engine is deterministic for a given seed.

## Structure

- `src/lib/` — pure calculation modules (engine, mortgage, percentiles, scenarios) with unit tests
- `src/hooks/useSimulation.ts` — debounced simulation runner
- `src/components/` — chart, controls, summary cards, notes table
- `data/` — US/China net-worth benchmark CSV
