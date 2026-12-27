# Copolymer Sequence Visualizer

**Author:** Shantanu P. Nikam, PhD.

Interactive scientific visualizer for **constant-feed binary radical copolymerization** under the terminal model (Mayo–Lewis instantaneous composition & first-order Markov chain statistics).

## Features (V1)

- **Parameter Controls & Presets:** Synchronized sliders and numeric inputs for reactivity ratios ($r_1, r_2$), feed mole fraction ($f_1$), chain length ($\text{DP}$), number of chains, and reproducible Mulberry32 PRNG seed, with classic presets (*Styrene / MMA*, *Ideal Random*, *Alternating*, *Blocky*).
- **Sequence Strip Visualizer:** Colorblind-safe A/B sequence blocks ($\text{DP} \le 180$) and run-batched high-DPI Canvas ($\text{DP} > 180$) with hover inspection (position, monomer, local triad, run span).
- **Interactive Charts (Chart.js):**
  1. Mayo–Lewis $F_1$ vs. $f_1$ curve with $F_1 = f_1$ diagonal, azeotrope marker, theoretical operating point, and simulated mean ring.
  2. Chain composition distribution histogram with theoretical and simulated $F_1$ reference lines.
  3. Sequence run-length distribution comparing empirical bars vs. analytical geometric Markov curve ($A$ / $B$ switcher).
- **Microstructure Comparison Table:** Analytical vs. simulated ($\Delta = \text{Sim} - \text{Theo}$) for $F_1, F_2$, $\bar{n}_i$, $\bar{n}_{i,w}$, Harwood run number $R$, transition probabilities, diads, and centered triads.
- **Reproducible CSV Export:** Deterministic LF-delimited CSV with full parameter and seed provenance.

## Commands

```bash
npm ci
npm run dev
npm run typecheck
npm test
npm run build
```
