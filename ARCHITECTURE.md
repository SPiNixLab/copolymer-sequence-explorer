# ARCHITECTURE.md

## 1. Module Structure

The application enforces a strict one-way dependency boundary: React UI imports from `src/engine/`, never the reverse.

```text
src/App.tsx, src/components/* (Phase 3+)
        │
        ▼  (read-only pure TS API)
src/engine/index.ts
  ├── types.ts        Shared domain types & parameter contracts (scaffolded)
  ├── prng.ts         Seeded PRNG: Mulberry32 (Phase 2)
  ├── mayoLewis.ts    Parameter validation, F1(f1), azeotrope solver (Phase 2)
  ├── markov.ts       First-order Markov transitions & chain sampler (Phase 2)
  ├── statistics.ts   Diads, triads, run-length distributions, Harwood R (Phase 2)
  ├── export.ts       Deterministic CSV + metadata serialization (Phase 2)
  └── drift.ts        Batch/semi-batch composition drift solver (V2 roadmap)
```

All `src/engine/*.ts` modules run in Vitest's `node` environment with zero React or DOM imports, ensuring fast verification and future reuse (e.g., CLI scripts, Web Workers).

### Reproducibility Strategy

- **Seeded PRNG:** Phase 2 will implement Mulberry32 (`seed: uint32 -> () => number` in `[0, 1)`) in `src/engine/prng.ts`.
- **No `Math.random()`:** Every chain sample, initial monomer draw, and CSV export derives solely from `(params, seed)`.
- **Export provenance:** CSV outputs will include header/metadata comments recording `ENGINE_VERSION`, `r1`, `r2`, `f1`, `chainLength`, `chainCount`, and `seed`.

---

## 2. Mathematical Model (V1 — Constant-Feed Terminal Model)

Let monomers be $M_1$ (`A`) and $M_2$ (`B`), with constant instantaneous feed mole fractions $f_1 \in [0, 1]$ and $f_2 = 1 - f_1$, and reactivity ratios:

$$r_1 = \frac{k_{11}}{k_{12}} \ge 0, \qquad r_2 = \frac{k_{22}}{k_{21}} \ge 0$$

### Mayo–Lewis Instantaneous Composition

$$F_1 = \frac{r_1 f_1^2 + f_1 f_2}{r_1 f_1^2 + 2 f_1 f_2 + r_2 f_2^2}, \qquad F_2 = 1 - F_1$$

Edge handling:
- $f_1 = 0, r_2 > 0 \implies F_1 = 0$; $f_1 = 1, r_1 > 0 \implies F_1 = 1$.
- $r_1 = r_2 = 0, 0 < f_1 < 1 \implies F_1 = 0.5$ (pure alternating copolymer).
- $(r_1 = 0, f_1 = 1)$ or $(r_2 = 0, f_1 = 0)$: kinetic stall (propagation cannot proceed); flag explicitly as an invalid/degenerate state.

### Azeotropic Composition

An interior azeotrope ($F_1 = f_1, 0 < f_1 < 1$) exists when $(r_1 < 1 \land r_2 < 1)$ or $(r_1 > 1 \land r_2 > 1)$:

$$f_{1,\text{az}} = \frac{1 - r_2}{2 - r_1 - r_2}$$

When $r_1 = r_2 = 1$, every feed composition is azeotropic ($F_1 = f_1$).

### First-Order Markov Transition Probabilities

$$P_{11} = P(A \to A) = \frac{r_1 f_1}{r_1 f_1 + f_2}, \qquad P_{12} = P(A \to B) = 1 - P_{11} = \frac{f_2}{r_1 f_1 + f_2}$$

$$P_{22} = P(B \to B) = \frac{r_2 f_2}{r_2 f_2 + f_1}, \qquad P_{21} = P(B \to A) = 1 - P_{22} = \frac{f_1}{r_2 f_2 + f_1}$$

When $P_{12} + P_{21} > 0$, the stationary distribution reproduces Mayo–Lewis identically:

$$F_1 = \frac{P_{21}}{P_{12} + P_{21}}, \qquad F_2 = \frac{P_{12}}{P_{12} + P_{21}}$$

Chain initialization draws the first monomer from the stationary distribution $(F_1, F_2)$, or uses deterministic monomer identity at pure-feed limits ($f_1 = 0$ or $f_1 = 1$).

### Analytical Sequence Statistics

- **Diad fractions (chain-normalized):**
  $$f_{AA} = F_1 P_{11}, \quad f_{BB} = F_2 P_{22}, \quad f_{AB} = f_{BA} = F_1 P_{12} = F_2 P_{21}$$
- **Triad fractions (centered on $A$; analogous for $B$):**
  $$f_{AAA \mid A} = P_{11}^2, \quad f_{AAB+BAA \mid A} = 2 P_{11} P_{12}, \quad f_{BAB \mid A} = P_{12}^2$$
- **Run-length distribution (integer $n \ge 1$):**
  $$N_1(n) = P_{11}^{n-1} P_{12}, \qquad N_2(n) = P_{22}^{n-1} P_{21}$$
- **Number-average and weight-average run lengths:**
  $$\bar{n}_1 = \frac{1}{P_{12}} = 1 + r_1 \frac{f_1}{f_2}, \qquad \bar{n}_{1,w} = \frac{1 + P_{11}}{P_{12}}$$
  $$\bar{n}_2 = \frac{1}{P_{21}} = 1 + r_2 \frac{f_2}{f_1}, \qquad \bar{n}_{2,w} = \frac{1 + P_{22}}{P_{21}}$$
- **Harwood run number (runs per 100 monomer units):**
  $$R = 200 F_1 P_{12} = 200 F_2 P_{21}$$

### V2 Extension Outline (Batch / Semi-Batch Drift)

V2 adds `src/engine/drift.ts` integrating the Skeist differential composition equation over molar conversion $X \in [0, 1)$ (plus semi-batch monomer feed terms):

$$\frac{df_1}{dX} = \frac{f_1 - F_1(f_1)}{1 - X}$$

Using fixed/adaptive Runge–Kutta (RK4) or cross-checking against the analytical Meyer–Lowry integral for batch mode, each chain step samples from the conversion-dependent transition matrix $P_{ij}(f_1(X))$.

---

## 3. Assumptions & Limitations

**Assumptions (V1):**
- Terminal model kinetics: propagation rate depends only on the identity of the active chain-end monomer and the incoming monomer.
- Long-chain (steady-state) approximation: initiation, transfer, and termination events do not perturb composition or sequence probabilities.
- Constant feed composition: $f_1$ is held fixed throughout chain growth (valid for low conversion or ideal feed replenishment).
- Irreversible propagation (no depropagation / ceiling temperature effects).
- Homogeneous mixing (no diffusion-limited or phase-separated microenvironments).

**Limitations:**
- Penultimate-unit effects, bootstrap effects, and monomer-complex participation models are out of scope for V1/V2.
- Chain-length distribution (molar mass dispersity $Đ$) is fixed/user-specified rather than derived from full radical kinetics.
- Finite chains exhibit minor end-effect bias in empirical diad/triad and truncated run-length counts relative to infinite-chain analytical limits (noticeable when $\bar{n}_i$ approaches `chainLength`).
- Floating-point cancellation can occur near extreme ratios ($r_i > 10^6$ or $f_1$ within $10^{-12}$ of $0$ or $1$); validate/clamp inputs cleanly.

---

## 4. Limiting-Case Test Tolerances (Phase 2 Contract)

| Case | Parameters | Assertion | Tolerance |
| --- | --- | --- | --- |
| Probability normalization | Any valid $(r_1, r_2, f_1)$ | $\|P_{11}+P_{12}-1\|$, $\|P_{22}+P_{21}-1\|$, $\|\sum \text{diads}-1\|$, $\|\sum \text{triads}-1\|$ | `<= 1e-12` |
| Stationary vs. Mayo–Lewis | Any non-stalled $(r_1, r_2, f_1)$ | $\|F_{1,\text{Markov}} - F_{1,\text{ML}}\|$ | `<= 1e-12` |
| Pure alternating | $r_1 = r_2 = 0$, $0 < f_1 < 1$ | $P_{11}=P_{22}=0$, $F_1=0.5$, $\bar{n}_1=\bar{n}_2=1$, zero `AA`/`BB` diads | `0` (discrete) / `<= 1e-12` (float) |
| Pure homopolymer | $(f_1=1, r_1>0)$ or $(f_1=0, r_2>0)$ | $F_1 \in \{0, 1\}$, homogeneous chains | `0` (discrete) / `<= 1e-12` (float) |
| Kinetic stall rejection | $(f_1=1, r_1=0)$ or $(f_1=0, r_2=0)$ | Explicit validation error / status | Exact |
| Ideal (Bernoullian) | $r_1 r_2 = 1$ (e.g. $r_1=0.5, r_2=2$) | $\|P_{11} - F_1\|$, $\|P_{22} - F_2\|$ | `<= 1e-12` |
| Random equal reactivity | $r_1 = r_2 = 1$ | $\|F_1 - f_1\|$, $\|P_{11} - f_1\|$ | `<= 1e-12` |
| Azeotrope | $r_1, r_2 < 1$ or $r_1, r_2 > 1$ | $\|F_1(f_{1,\text{az}}) - f_{1,\text{az}}\|$ | `<= 1e-12` |
| Blocky analytical | $r_1 = r_2 = 100, f_1 = 0.5$ | $\bar{n}_1 = \bar{n}_2 = 101$, $P_{11} = P_{22} = 100/101$ | `<= 1e-12` |
| Seed reproducibility | Same `seed` run twice | Byte-identical sequences and CSV export | Exact (`===`) |
| Monte Carlo convergence | `200 × 500 = 10^5` units (moderate $r_i$) | $\|F_{1,\text{mc}} - F_{1,\text{th}}\| \le 0.01$; $\|\bar{n}_{i,\text{mc}} - \bar{n}_{i,\text{th}}\| / \bar{n}_{i,\text{th}} \le 0.05$ | Seeded statistical bound |
