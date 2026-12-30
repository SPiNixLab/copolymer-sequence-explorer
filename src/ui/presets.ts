export interface Preset {
  id: string;
  label: string;
  r1: number;
  r2: number;
  f1: number;
  description: string;
  /** Optional chemical monomer names; generic presets omit these so they never overwrite names. */
  nameA?: string;
  nameB?: string;
}

export type NamesSource = 'preset' | 'custom';

export interface MonomerNamesState {
  enabled: boolean;
  nameA: string;
  nameB: string;
  source: NamesSource;
}

export const PRIMARY_PRESETS: readonly Preset[] = [
  {
    id: 'styrene-mma',
    label: 'Styrene / MMA',
    r1: 0.52,
    r2: 0.46,
    f1: 0.4,
    nameA: 'Styrene',
    nameB: 'MMA',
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

export const EXTENDED_PRESETS: readonly Preset[] = [
  {
    id: 'styrene-maleic-anhydride',
    label: 'Styrene / Maleic Anhydride',
    r1: 0.02,
    r2: 0.0,
    f1: 0.5,
    nameA: 'Styrene',
    nameB: 'Maleic Anhydride',
    description:
      'Strongly alternating pair (approximate textbook values; verify exact temp/solvent in literature)',
  },
  {
    id: 'styrene-acrylonitrile',
    label: 'Styrene / Acrylonitrile (SAN)',
    r1: 0.4,
    r2: 0.04,
    f1: 0.5,
    nameA: 'Styrene',
    nameB: 'Acrylonitrile',
    description:
      'Azeotropic industrial copolymer (approximate textbook values; verify exact temp/solvent in literature)',
  },
  {
    id: 'mma-nba',
    label: 'MMA / n-Butyl Acrylate',
    r1: 1.86,
    r2: 0.37,
    f1: 0.5,
    nameA: 'MMA',
    nameB: 'n-BA',
    description:
      'Acrylic pair with MMA preference (approximate textbook values; verify exact temp/solvent in literature)',
  },
];

export const ALL_PRESETS: readonly Preset[] = [
  ...PRIMARY_PRESETS,
  ...EXTENDED_PRESETS,
];

export function findMatchingPreset(
  r1: number,
  r2: number,
  f1: number,
): Preset | null {
  return (
    ALL_PRESETS.find(
      (p) =>
        Math.abs(p.r1 - r1) < 1e-9 &&
        Math.abs(p.r2 - r2) < 1e-9 &&
        Math.abs(p.f1 - f1) < 1e-9,
    ) ?? null
  );
}

/**
 * Resolves monomer names when a preset is selected:
 * - If `source === 'custom'`, user-entered names are never overwritten.
 * - Generic presets (no `nameA`/`nameB`) never overwrite existing names.
 * - Chemical presets populate `nameA`/`nameB` when `source === 'preset'`.
 */
export function resolveNamesForPreset(
  current: MonomerNamesState,
  preset: Preset,
): MonomerNamesState {
  if (current.source === 'custom') {
    return current;
  }
  if (!preset.nameA || !preset.nameB) {
    return current;
  }
  return {
    ...current,
    nameA: preset.nameA,
    nameB: preset.nameB,
  };
}

/**
 * Resets monomer names back to the active preset's chemical names (or A/B).
 */
export function resetMonomerNames(
  enabled: boolean,
  activePreset: Preset | null,
): MonomerNamesState {
  return {
    enabled,
    nameA: activePreset?.nameA ?? 'A',
    nameB: activePreset?.nameB ?? 'B',
    source: 'preset',
  };
}

export function getDisplayMonomerNames(state: MonomerNamesState): {
  A: string;
  B: string;
} {
  if (!state.enabled) {
    return { A: 'A', B: 'B' };
  }
  return {
    A: state.nameA.trim() || 'A',
    B: state.nameB.trim() || 'B',
  };
}
