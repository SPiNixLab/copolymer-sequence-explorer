# HANDOFF.md

## Current Status

**V1 (`v1.1.0`) — Complete and released on `main` (header/footer branding & profile links, `public/og-image.png` social metadata, `src/ui/presets.ts`, custom monomer names, 1-indexed strips with `A/B` letters & magnified loupe, 2× PNG exports, and `src/ui/InfoTooltip.tsx`).**

- Phase 1 foundation merged on `main` (`ad2c30d`).
- Phase 2 V1 pure-TypeScript simulation engine (`feat/engine-v1`, `3c6d900`) merged into `origin/main` (`6c07e56`).
- V1 remains strictly constant-feed ($r_1$, $r_2$, single $f_1$). Batch/semi-batch drift is deferred to V2.

## Completed Setup

- [x] Phase 1: Scaffolded React 19 + TypeScript 5.7 (strict) + Vite 6 + Vitest 3 project, configured `base: '/copolymer-sequence-explorer/'`, added `.github/workflows/deploy.yml`, and authored the 4 core documentation files (`README.md`, `AGENTS.md`, `ARCHITECTURE.md`, `HANDOFF.md`).
- [x] Phase 2 (`src/engine/`, pure TypeScript, zero React/DOM/`Math.random()`):
  - `types.ts`, `prng.ts` (Mulberry32), `mayoLewis.ts`, `markov.ts`, `statistics.ts`, `export.ts`, `index.ts`, and `engine.test.ts` (22 passing limiting-case & Monte Carlo convergence tests).
- [x] Phase 3 (`feat/ui-v1`, connected read-only to `src/engine/`):
  - Added `chart.js` for lightweight, responsive, 60fps canvas charts with no animation lag during slider drags.
  - `src/index.css` — publication-workbench light/dark CSS design system using a colorblind-safe Okabe-Ito-inspired monomer palette (cerulean A / amber B), tabular numeric typography, and responsive breakpoints.
  - `src/ui/utils.ts` — presets (`Styrene / MMA`, `Ideal Random`, `Alternating`, `Blocky`), kinetic regime classifier, chain composition histogram binner, local triad/run monomer inspector, and formatters (plus Node unit tests in `src/ui/utils.test.ts`).
  - `src/ui/ControlsPanel.tsx` — synchronized sliders + numeric inputs for $r_1, r_2, f_1$, DP, chain count, and PRNG seed with quick presets and graceful inline kinetic-stall warnings.
  - `src/ui/ChainStrip.tsx` — interactive color-coded chain strips (HTML/CSS flex blocks for `DP <= 180`, run-batched high-DPI Canvas for `DP > 180`) with hover inspector showing position, monomer, local triad, and run length/span.
  - `src/ui/Charts.tsx` — three interactive Chart.js plots:
    1. Mayo–Lewis $F_1$ vs. $f_1$ curve with $F_1 = f_1$ diagonal, azeotrope diamond marker, theoretical operating point, and simulated mean marker.
    2. Chain composition distribution histogram with vertical reference lines for theoretical and simulated $F_1$.
    3. Sequence run-length distribution chart comparing empirical bars against the analytical geometric Markov curve (with `A`/`B` switcher).
  - `src/ui/ComparisonTable.tsx` — Theoretical vs. Simulated comparison tables (plus $\Delta$) for $F_1, F_2$, number-/weight-average run lengths ($\bar{n}_1, n_{1,w}, \bar{n}_2, n_{2,w}$), Harwood $R$, transition probabilities, diads, and A-/B-centered triads.
  - `src/ui/AssumptionsPanel.tsx` — collapsible panel documenting constant-feed terminal-model assumptions, limitations, and the V2 drift roadmap.
  - `src/App.tsx` — responsive layout shell with light/dark theme toggle, KPI summary strip, and CSV export button wired to `exportSimulationCsv`.

## Next Tasks / Roadmap

### Phase 3 Merge (Pending Review)
- [ ] Review UI and verification results on `feat/ui-v1`, then commit, push, and merge into `main` (triggering GitHub Pages deploy).

### Phase 4 — V2 Batch & Semi-Batch Drift (`src/engine/drift.ts` + UI)
- [ ] Batch composition drift via Skeist ODE integration (RK4) validated against analytical Meyer–Lowry integral.
- [ ] Semi-batch monomer feed scheduling (constant/programmed feed rate of $M_1$, $M_2$, or both).
- [ ] Conversion-dependent chain sampling showing sequence gradient drift along the chain and across conversion.
- [ ] Cumulative vs. instantaneous composition plots ($F_{1,\text{inst}}$, $F_{1,\text{cum}}$, $f_1$ vs. conversion $X$).

## Open Setup Notes

- Confirm GitHub repository **Settings → Pages → Source** is set to **GitHub Actions** so pushes to `main` deploy cleanly.
- `npm audit` / `esbuild` postinstall warnings were intentionally left untouched while everything builds and passes.
