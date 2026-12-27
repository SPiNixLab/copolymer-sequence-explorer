# HANDOFF.md

## Current Status

**Phase 3 (V1 Interactive UI) — Complete (`v1.0.1`).**

All V1 constant-feed terminal-model features (pure TypeScript engine + responsive React/Chart.js UI + multi-chain sequence strips + unit tests + GitHub Pages deployment) are implemented and verified.

## Completed Setup

- [x] Phase 1: Scaffolded React 19 + TypeScript 5.7 (strict) + Vite 6 + Vitest 3 project, configured `base: '/copolymer-sequence-explorer/'`, added `.github/workflows/deploy.yml`, and authored the 4 core documentation files (`README.md`, `AGENTS.md`, `ARCHITECTURE.md`, `HANDOFF.md`).
- [x] Phase 2 (`src/engine/`, pure TypeScript, zero React/DOM/`Math.random()`):
  - Mulberry32 seeded PRNG (`prng.ts`), Mayo–Lewis & azeotrope solver (`mayoLewis.ts`), first-order Markov chain generator (`markov.ts`), analytical & empirical microstructure statistics (`statistics.ts`), deterministic CSV export (`export.ts`), and comprehensive Vitest suite (`engine.test.ts`).
- [x] Phase 3 (`src/components/`, `src/App.tsx`, `src/utils.ts`, `src/utils.test.ts`):
  - Light/dark theme with colorblind-safe A/B palette, tabular numerics, and inline SVG favicon.
  - `ControlsPanel.tsx` with synchronized sliders/inputs, presets, seed generator, and kinetic-stall warnings.
  - `ChainStrip.tsx` with flex blocks ($\text{DP} \le 180$), run-batched high-DPI Canvas ($\text{DP} > 180$), chain selector, and hover inspector.
  - `Charts.tsx` (Chart.js, `animation: false`) for Mayo–Lewis curve, chain $F_1$ histogram, and run-length distribution ($A$/$B$ switcher).
  - `ComparisonTable.tsx` and collapsible `AssumptionsPanel.tsx`.
  - KPI strip and one-click `exportSimulationCsv` download.

## Next Tasks / Roadmap

### Phase 4 — V2 Batch & Semi-Batch Drift (`src/engine/drift.ts` + UI)
- [ ] Batch composition drift via Skeist ODE integration (RK4) validated against analytical Meyer–Lowry integral.
- [ ] Semi-batch monomer feed scheduling (constant/programmed feed rate of $M_1$, $M_2$, or both).
- [ ] Conversion-dependent chain sampling showing sequence gradient drift along the chain and across conversion.
- [ ] Cumulative vs. instantaneous composition plots ($F_{1,\text{inst}}$, $F_{1,\text{cum}}$, $f_1$ vs. conversion $X$).
