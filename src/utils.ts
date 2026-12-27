import type { ChainSample, ConstantFeedParams } from './engine';

export interface PresetDefinition {
  id: string;
  label: string;
  r1: number;
  r2: number;
  f1: number;
  description: string;
}

export const PRESETS: PresetDefinition[] = [
  {
    id: 'styrene-mma',
    label: 'Styrene / MMA',
    r1: 0.52,
    r2: 0.46,
    f1: 0.5,
    description: 'Classic azeotropic radical copolymerization (r1=0.52, r2=0.46)',
  },
  {
    id: 'ideal-random',
    label: 'Ideal Random',
    r1: 1.0,
    r2: 1.0,
    f1: 0.5,
    description: 'Equal reactivity Bernoullian random copolymer (r1=1, r2=1)',
  },
  {
    id: 'alternating',
    label: 'Alternating',
    r1: 0.02,
    r2: 0.02,
    f1: 0.5,
    description: 'Strong cross-propagation tendency (r1=0.02, r2=0.02)',
  },
  {
    id: 'blocky',
    label: 'Blocky',
    r1: 8.0,
    r2: 8.0,
    f1: 0.5,
    description: 'Strong homopropagation tendency (r1=8, r2=8)',
  },
];

export const DEFAULT_PARAMS: ConstantFeedParams = {
  r1: 0.52,
  r2: 0.46,
  f1: 0.5,
  chainLength: 120,
  chainCount: 80,
  seed: 42,
};

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function formatNumber(value: number, digits = 4): string {
  if (!Number.isFinite(value)) return '—';
  return value.toFixed(digits);
}

export function formatSignedDelta(sim: number, theo: number, digits = 4): string {
  if (!Number.isFinite(sim) || !Number.isFinite(theo)) return '—';
  const delta = sim - theo;
  const sign = delta > 0 ? '+' : '';
  return `${sign}${delta.toFixed(digits)}`;
}

export function generateRandomSeed(): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] >>> 0;
  }
  return Math.floor(Math.random() * 0xffffffff) >>> 0;
}

export function detectKineticStall(r1: number, r2: number, f1: number): string | null {
  if (r1 === 0 && f1 === 1) {
    return 'Kinetic stall: r1 = 0 with f1 = 1.0 means A-radicals cannot add A and no B monomer is present.';
  }
  if (r2 === 0 && f1 === 0) {
    return 'Kinetic stall: r2 = 0 with f1 = 0.0 means B-radicals cannot add B and no A monomer is present.';
  }
  return null;
}

export interface HistogramBin {
  center: number;
  label: string;
  count: number;
}

export function chainF1(chain: ChainSample): number {
  if (chain.sequence.length === 0) return 0;
  let countA = 0;
  for (const m of chain.sequence) {
    if (m === 'A') countA += 1;
  }
  return countA / chain.sequence.length;
}

export function buildCompositionHistogram(
  chains: readonly ChainSample[],
  binCount = 20,
): HistogramBin[] {
  const bins: HistogramBin[] = Array.from({ length: binCount }, (_, i) => {
    const start = i / binCount;
    const end = (i + 1) / binCount;
    const center = (start + end) / 2;
    return {
      center,
      label: `${(start * 100).toFixed(0)}–${(end * 100).toFixed(0)}%`,
      count: 0,
    };
  });

  for (const chain of chains) {
    const f1 = chainF1(chain);
    const idx = Math.min(binCount - 1, Math.max(0, Math.floor(f1 * binCount)));
    bins[idx].count += 1;
  }

  return bins;
}

export interface HoverInspection {
  position: number;
  monomer: string;
  triad: string;
  runStart: number;
  runEnd: number;
  runLength: number;
}

export function getRunSpanAt(sequence: readonly string[], index: number): HoverInspection | null {
  if (index < 0 || index >= sequence.length) return null;
  const monomer = sequence[index];
  let runStart = index;
  while (runStart > 0 && sequence[runStart - 1] === monomer) {
    runStart -= 1;
  }
  let runEnd = index;
  while (runEnd < sequence.length - 1 && sequence[runEnd + 1] === monomer) {
    runEnd += 1;
  }
  const left = index > 0 ? sequence[index - 1] : '·';
  const right = index < sequence.length - 1 ? sequence[index + 1] : '·';

  return {
    position: index + 1,
    monomer,
    triad: `${left}${monomer}${right}`,
    runStart: runStart + 1,
    runEnd: runEnd + 1,
    runLength: runEnd - runStart + 1,
  };
}
