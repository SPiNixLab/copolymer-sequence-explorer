# HANDOFF.md

## Current Status

**Phase 1 (Foundation Only) — Complete (awaiting review before Phase 2).**

No scientific simulation algorithms or full UI components have been implemented yet.

## Completed Setup

- [x] Inspected clean repository (`main`, initial commit `0773426`, MIT license, Node v22).
- [x] Scaffolded React 19 + TypeScript 5.7 (strict) + Vite 6 + Vitest 3 project.
- [x] Configured `vite.config.ts` with `base: '/copolymer-sequence-explorer/'` and Vitest (`environment: 'node'`).
- [x] Added `.github/workflows/deploy.yml` to run `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, and deploy `dist/` to GitHub Pages on push to `main`.
- [x] Established pure TypeScript engine boundary under `src/engine/`:
  - `src/engine/types.ts` — domain interfaces (`Monomer`, `SeededRng`, `ConstantFeedParams`, `TransitionProbabilities`, `ChainSample`)
  - `src/engine/index.ts` — barrel export (`ENGINE_VERSION = '0.1.0-scaffold'`)
  - `src/engine/engine.test.ts` — minimal Vitest smoke test
- [x] Added minimal placeholder shell in `src/App.tsx`, `src/main.tsx`, `src/index.css`, and `index.html`.
- [x] Authored the 4 core documentation files: `README.md`, `AGENTS.md`, `ARCHITECTURE.md`, `HANDOFF.md`.

## Next Tasks / Roadmap

### Phase 2 — V1 Simulation Engine (`src/engine/`, pure TypeScript)
- [ ] `prng.ts`: Implement Mulberry32 seeded PRNG + determinism tests.
- [ ] `mayoLewis.ts`: Parameter validation (including kinetic stall detection), `F1(f1)`, curve sampling, and azeotrope finder.
- [ ] `markov.ts`: First-order Markov transition matrix, stationary distribution, and stochastic chain generator.
- [ ] `statistics.ts`: Analytical & empirical diads, triads, run-length distributions, $\bar{n}_i$, $\bar{n}_{i,w}$, and Harwood run number $R$.
- [ ] `export.ts`: Deterministic CSV + parameter/seed metadata serializer.
- [ ] Full Vitest suite covering every limiting case and tolerance listed in `ARCHITECTURE.md`.

### Phase 3 — V1 Interactive UI
- [ ] Parameter control panel ($r_1, r_2, f_1$, chain length, chain count, seed, classic monomer-pair presets).
- [ ] Mayo–Lewis composition curve ($F_1$ vs $f_1$) with azeotrope marker and operating point.
- [ ] Color-coded sequence strip visualizer for sampled chains.
- [ ] Run-length distribution histogram and diad/triad comparison (analytical vs. empirical).
- [ ] One-click CSV export and shareable URL query-parameter state.
- [ ] Responsive light/dark scientific aesthetic and accessibility review.

### Phase 4 — V2 Batch & Semi-Batch Drift (`src/engine/drift.ts` + UI)
- [ ] Batch composition drift via Skeist ODE integration (RK4) validated against analytical Meyer–Lowry integral.
- [ ] Semi-batch monomer feed scheduling (constant/programmed feed rate of $M_1$, $M_2$, or both).
- [ ] Conversion-dependent chain sampling showing sequence gradient drift along the chain and across conversion.
- [ ] Cumulative vs. instantaneous composition plots ($F_{1,\text{inst}}$, $F_{1,\text{cum}}$, $f_1$ vs. conversion $X$).

## Open Setup Note

- Confirm GitHub repository **Settings → Pages → Source** is set to **GitHub Actions** so the first push to `main` deploys cleanly.
