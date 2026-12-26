# AGENTS.md

Concise operating rules for **Antigravity**, **Codex**, and **Claude Code** working in `copolymer-sequence-explorer`.

## Commands

| Purpose | Command |
| --- | --- |
| Install (clean CI) | `npm ci` |
| Dev server | `npm run dev` |
| Typecheck | `npm run typecheck` |
| Unit tests | `npm test` |
| Production build | `npm run build` |

Run `npm run typecheck && npm test && npm run build` before finishing any code change.

## Folder Layout

```text
.github/workflows/deploy.yml   GitHub Pages CI/CD (builds & deploys dist/ on push to main)
src/
  engine/                      Pure TypeScript scientific simulation engine (ZERO React/DOM)
    index.ts                   Public engine barrel export
    types.ts                   Pure TS input/output contracts
    engine.test.ts             Vitest unit tests (node environment)
  App.tsx                      React UI shell (minimal Phase 1 placeholder)
  main.tsx                     React entry point
  index.css                    Global styles
index.html                     Vite HTML entry
vite.config.ts                 Vite + Vitest config (base: '/copolymer-sequence-explorer/')
```

Planned Phase 2 engine modules under `src/engine/`: `prng.ts` (Mulberry32), `mayoLewis.ts`, `markov.ts`, `statistics.ts`, `export.ts`. V2 adds `drift.ts`.

## Branch & PR Workflow

- Work on short-lived feature branches (e.g., `feat/engine-mayo-lewis`, `feat/ui-controls`) branched from `main`.
- Keep PRs small and phase-scoped. Every push to `main` triggers a full test, build, and GitHub Pages deploy via `.github/workflows/deploy.yml`.
- Update `HANDOFF.md` at the end of each phase or meaningful milestone.

## Always

- Keep `src/engine/` pure TypeScript with zero React, DOM, or browser-global dependencies.
- Use the seeded PRNG (Mulberry32, planned in `src/engine/prng.ts`) for all stochastic sampling so tests and CSV exports are strictly reproducible.
- Validate physical parameter domains (e.g., `r1 >= 0`, `r2 >= 0`, `0 <= f1 <= 1`, degenerate kinetic stalls) explicitly and return/throw clear errors.
- Write analytical and limiting-case Vitest tests matching the tolerances in `ARCHITECTURE.md`.
- Preserve `base: '/copolymer-sequence-explorer/'` in `vite.config.ts`.
- Keep strict TypeScript passing (`strict: true`, no unused locals/parameters).

## Never

- Never import `react`, `react-dom`, `window`, `document`, or `Math.random()` inside `src/engine/`.
- Never add documentation files beyond the 4 core docs (`README.md`, `AGENTS.md`, `ARCHITECTURE.md`, `HANDOFF.md`) without explicit user approval.
- Never commit `dist/`, `node_modules/`, `.env`, or generated secrets.
- Never build features from later phases (e.g., full UI or V2 drift) when a prompt restricts scope to an earlier phase.
- Never weaken test tolerances to mask a numerical or modeling bug.
