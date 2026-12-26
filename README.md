# Copolymer Sequence Explorer

Interactive binary copolymerization sequence-distribution visualizer built with React, TypeScript, and Vite.

- **V1 (planned):** Constant-feed terminal model (Mayo–Lewis composition, first-order Markov transition matrix, reproducible stochastic chain generation, sequence/run-length statistics, and deterministic CSV export).
- **V2 (roadmap):** Batch and semi-batch composition drift (Skeist / Meyer–Lowry ODE integration with programmable feed additions).

## Live Demo

> Placeholder — will be published automatically by GitHub Actions once GitHub Pages is enabled in repository settings (`Source: GitHub Actions`):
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
