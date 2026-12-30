# Copolymer Sequence Visualizer

**Author:** Shantanu P. Nikam, PhD.

Interactive binary copolymerization sequence-distribution visualizer built with React, TypeScript, Vite, and Chart.js.

- **V1 (constant-feed terminal model):** Interactive controls for reactivity ratios ($r_1, r_2$), constant feed mole fraction ($f_1$), chain length (`DP`), ensemble size, and Mulberry32 PRNG seed; quick presets (Styrene / MMA, Ideal Random, Alternating, Blocky); interactive color-coded copolymer chain strips (flex blocks for `DP <= 180`, run-batched Canvas for longer chains); Mayo–Lewis curve, chain composition histogram, and sequence run-length distribution plots; Theoretical vs. Simulated comparison tables (composition, mean/weight-average run lengths, Harwood $R$, diads, triads); deterministic CSV export; and collapsible assumptions/limitations panel.
- **V2 (roadmap):** Batch and semi-batch composition drift (Skeist / Meyer–Lowry ODE integration with programmable feed additions).

## Live Demo

> Published automatically by GitHub Actions when GitHub Pages is enabled in repository settings (`Source: GitHub Actions`):
>
> `https://spinixlab.github.io/copolymer-sequence-explorer/`

## Local Development

Prerequisites: Node.js 22+ and npm.

```bash
npm install
npm run dev
```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run typecheck` | Run TypeScript type checking (`tsc -b --noEmit`) |
| `npm test` | Run Vitest unit tests once |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run build` | Typecheck project references and build `dist/` |
| `npm run preview` | Preview the production `dist/` bundle locally |

## Project Documentation

- [`AGENTS.md`](./AGENTS.md) — Rules and workflow conventions for AI coding agents
- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — Module layout, equations, assumptions, limitations, and test tolerances
- [`HANDOFF.md`](./HANDOFF.md) — Current phase status, completed work, and roadmap

## License

MIT — see [`LICENSE`](./LICENSE).
