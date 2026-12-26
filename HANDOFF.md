# HANDOFF.md

## Current Status

**Phase 2 (V1 Simulation Engine) — Complete on local branch `feat/engine-v1` (awaiting review before merge/push to `main`).**

Phase 1 foundation was committed and pushed to `origin/main` (`ad2c30d`). Full UI remains scoped for Phase 3.

## Completed Setup

- [x] Phase 1: Scaffolded React 19 + TypeScript 5.7 (strict) + Vite 6 + Vitest 3 project, configured `base: '/copolymer-sequence-explorer/'`, added `.github/workflows/deploy.yml`, and authored the 4 core documentation files (`README.md`, `AGENTS.md`, `ARCHITECTURE.md`, `HANDOFF.md`). Committed and pushed to `origin/main` (`ad2c30d`).
- [x] Phase 2 (`feat/engine-v1`, pure TypeScript, zero React/DOM/`Math.random()`):
  - `src/engine/types.ts` — bumped `ENGINE_VERSION` to `'0.1.0'`; added `EngineValidationError`, `EngineErrorCode`, `KineticParams`, `AzeotropeResult`, `MayoLewisPoint`, `DiadFractions`, `TriadFractions`, `RunLengthSummary`, `RunLengthBin`, `RunLengthDistribution`, `AnalyticalStatistics`, `EmpiricalStatistics`, and `SimulationResult`.
  - `src/engine/prng.ts` — Mulberry32 seeded PRNG (`createMulberry32`) and uint32 seed validator (`validateSeed`).
  - `src/engine/mayoLewis.ts` — explicit domain and kinetic-stall validation (`r1=0, f1=1` and `r2=0, f1=0`), `mayoLewisF1`, `findAzeotrope`, and `sampleMayoLewisCurve` (omitting stalled endpoints).
  - `src/engine/markov.ts` — cancellation-safe `computeTransitionProbabilities`, `computeStationaryDistribution`, `generateChain`, and `generateChains`.
  - `src/engine/statistics.ts` — `computeAnalyticalStatistics`, `analyticalRunLengthDistribution`, `computeEmpiricalStatistics`, and `runSimulation` (diads, centered & chain-normalized triads, run-length histograms, $\bar{n}_i$, $\bar{n}_{i,w}$, and Harwood run number $R$).
  - `src/engine/export.ts` — deterministic LF-delimited CSV serializer (`exportSimulationCsv`) with parameter, seed, transition, and summary metadata comments.
  - `src/engine/index.ts` — public barrel export for all V1 functions and types.
  - `src/engine/engine.test.ts` — full Vitest suite covering PRNG determinism, domain/kinetic-stall rejection, normalization & stationary identities, alternating/homopolymer/ideal/random/azeotrope/blocky limiting cases, geometric run-length distribution, hand-counted empirical verification, byte-identical CSV export, and Monte Carlo convergence (`200 × 500 = 100,000` units).

## Next Tasks / Roadmap

### Phase 2 Merge (Pending Review)
- [ ] Review test output and diff on `feat/engine-v1`, then push/merge to `main` (which triggers GitHub Pages deploy).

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

## Open Setup Notes

- Confirm GitHub repository **Settings → Pages → Source** is set to **GitHub Actions** so pushes to `main` deploy cleanly.
- `npm audit` / `esbuild` postinstall warnings were intentionally left untouched in Phase 1/2 while everything builds and passes.
