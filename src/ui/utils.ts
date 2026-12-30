import type { ChainSample, Monomer } from '../engine';

export interface Preset {
  id: string;
  label: string;
  r1: number;
  r2: number;
  f1: number;
  description: string;
}

export const PRESETS: readonly Preset[] = [
  {
    id: 'styrene-mma',
    label: 'Styrene / MMA',
    r1: 0.52,
    r2: 0.46,
    f1: 0.4,
    description: 'Classic free-radical pair (60 °C), azeotrope near f₁ = 0.53',
  },
  {
    id: 'ideal-random',
    label: 'Ideal Random',
    r1: 1.0,
    r2: 1.0,
    f1: 0.5,
    description: 'Equal reactivity ratios (r₁ = r₂ = 1), Bernoullian sequence',
  },
  {
    id: 'alternating',
    label: 'Alternating',
    r1: 0.0,
    r2: 0.0,
    f1: 0.5,
    description: 'Strong cross-propagation (r₁ = r₂ = 0), strict ABAB',
  },
  {
    id: 'blocky',
    label: 'Blocky',
    r1: 8.0,
    r2: 8.0,
    f1: 0.5,
    description: 'Strong homopropagation preference (r₁, r₂ ≫ 1)',
  },
];

/**
 * Classifies the kinetic sequence tendency for display beside the kinetics controls.
 */
export function classifyRegime(r1: number, r2: number): string {
  if (r1 === 0 && r2 === 0) {
    return 'Strictly alternating';
  }
  const product = r1 * r2;
  if (Math.abs(r1 - 1) < 1e-9 && Math.abs(r2 - 1) < 1e-9) {
    return 'Ideal random (Bernoulli)';
  }
  if (Math.abs(product - 1) < 1e-6) {
    return 'Ideal (r₁r₂ ≈ 1)';
  }
  if (r1 < 1 && r2 < 1) {
    return product < 0.05 ? 'Strongly alternating' : 'Alternating tendency';
  }
  if (r1 > 1 && r2 > 1) {
    return 'Blocky tendency';
  }
  return 'Composition-biased';
}

export interface CompositionBin {
  start: number;
  end: number;
  midpoint: number;
  label: string;
  count: number;
  fraction: number;
}

/**
 * Bins per-chain mole fractions F1 into equal-width histogram bins spanning [0, 1].
 */
export function computeChainCompositionHistogram(
  chains: readonly ChainSample[],
  binCount = 20,
): CompositionBin[] {
  const safeBins = Math.max(2, Math.floor(binCount));
  const counts = new Array<number>(safeBins).fill(0);

  for (const chain of chains) {
    if (chain.sequence.length === 0) {
      continue;
    }
    let countA = 0;
    for (let i = 0; i < chain.sequence.length; i++) {
      if (chain.sequence[i] === 'A') {
        countA++;
      }
    }
    const f1 = countA / chain.sequence.length;
    const idx = Math.min(safeBins - 1, Math.floor(f1 * safeBins));
    counts[idx]++;
  }

  const total = chains.length || 1;
  return counts.map((count, i) => {
    const start = i / safeBins;
    const end = (i + 1) / safeBins;
    const midpoint = (start + end) / 2;
    return {
      start,
      end,
      midpoint,
      label: midpoint.toFixed(2),
      count,
      fraction: count / total,
    };
  });
}

export interface MonomerContext {
  position: number;
  monomer: Monomer;
  triad: string;
  runLength: number;
  runStart: number;
  runEnd: number;
}

/**
 * Extracts local triad context and contiguous run bounds for a monomer index in a chain.
 */
export function getMonomerContext(
  sequence: readonly Monomer[],
  index: number,
): MonomerContext | null {
  if (sequence.length === 0 || index < 0 || index >= sequence.length) {
    return null;
  }

  const monomer = sequence[index];
  let runStart = index;
  while (runStart > 0 && sequence[runStart - 1] === monomer) {
    runStart--;
  }
  let runEnd = index;
  while (runEnd < sequence.length - 1 && sequence[runEnd + 1] === monomer) {
    runEnd++;
  }

  const left = index > 0 ? sequence[index - 1] : '·';
  const right = index < sequence.length - 1 ? sequence[index + 1] : '·';

  return {
    position: index + 1,
    monomer,
    triad: `${left}${monomer}${right}`,
    runLength: runEnd - runStart + 1,
    runStart: runStart + 1,
    runEnd: runEnd + 1,
  };
}

export function formatMetric(value: number | null, digits = 4): string {
  if (value === null) {
    return '—';
  }
  if (!Number.isFinite(value)) {
    return value > 0 ? '∞' : '−∞';
  }
  return value.toFixed(digits);
}

export function formatDelta(
  simulated: number | null,
  theoretical: number | null,
  digits = 4,
): string {
  if (
    simulated === null ||
    theoretical === null ||
    !Number.isFinite(simulated) ||
    !Number.isFinite(theoretical)
  ) {
    return '—';
  }
  const diff = simulated - theoretical;
  const rounded = diff.toFixed(digits);
  if (rounded === `-0.${'0'.repeat(digits)}` || rounded === `0.${'0'.repeat(digits)}`) {
    return `0.${'0'.repeat(digits)}`;
  }
  return diff > 0 ? `+${rounded}` : rounded;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}
