import { describe, expect, it } from 'vitest';
import { validateKineticParams } from '../engine';
import {
  ALL_PRESETS,
  EXTENDED_PRESETS,
  PRIMARY_PRESETS,
  resetMonomerNames,
  resolveNamesForPreset,
  type MonomerNamesState,
} from './presets';
import {
  classifyRegime,
  computeChainCompositionHistogram,
  formatChainLabel,
  formatDelta,
  formatMetric,
  getLoupeWindow,
  getMonomerContext,
} from './utils';

describe('presets & engine domain validity', () => {
  it('defines 4 primary and 3 extended literature presets, all valid under engine rules', () => {
    expect(PRIMARY_PRESETS.map((p) => p.label)).toEqual([
      'Styrene / MMA',
      'Ideal Random',
      'Alternating',
      'Blocky',
    ]);
    expect(EXTENDED_PRESETS.map((p) => p.label)).toEqual([
      'Styrene / Maleic Anhydride',
      'Styrene / Acrylonitrile (SAN)',
      'MMA / n-Butyl Acrylate',
    ]);

    for (const preset of ALL_PRESETS) {
      expect(() =>
        validateKineticParams({
          r1: preset.r1,
          r2: preset.r2,
          f1: preset.f1,
        }),
      ).not.toThrow();
    }
  });

  it('respects namesSource lock/reset rules when switching presets', () => {
    const sma = PRIMARY_PRESETS[0];
    const san = EXTENDED_PRESETS[1];
    const ideal = PRIMARY_PRESETS[1];

    const presetState: MonomerNamesState = {
      enabled: true,
      nameA: 'Styrene',
      nameB: 'MMA',
      source: 'preset',
    };

    // Chemical preset updates names when source === 'preset'
    const afterSan = resolveNamesForPreset(presetState, san);
    expect(afterSan.nameA).toBe('Styrene');
    expect(afterSan.nameB).toBe('Acrylonitrile');

    // Generic preset NEVER overwrites names
    const afterIdeal = resolveNamesForPreset(afterSan, ideal);
    expect(afterIdeal.nameA).toBe('Styrene');
    expect(afterIdeal.nameB).toBe('Acrylonitrile');

    // Custom names are locked against chemical presets
    const customState: MonomerNamesState = {
      enabled: true,
      nameA: 'Monomer X',
      nameB: 'Monomer Y',
      source: 'custom',
    };
    expect(resolveNamesForPreset(customState, sma)).toEqual(customState);

    // Reset restores active preset names (or A/B for generic)
    expect(resetMonomerNames(true, sma)).toEqual({
      enabled: true,
      nameA: 'Styrene',
      nameB: 'MMA',
      source: 'preset',
    });
    expect(resetMonomerNames(true, ideal)).toEqual({
      enabled: true,
      nameA: 'A',
      nameB: 'B',
      source: 'preset',
    });
  });
});

describe('UI utility helpers', () => {
  it('formats 1-based chain labels', () => {
    expect(formatChainLabel(0)).toBe('Chain 1');
    expect(formatChainLabel(9)).toBe('Chain 10');
  });

  it('classifies kinetic regimes clearly', () => {
    expect(classifyRegime(0, 0)).toBe('Strictly alternating');
    expect(classifyRegime(1, 1)).toBe('Ideal random (Bernoulli)');
    expect(classifyRegime(0.5, 2)).toBe('Ideal (r₁r₂ ≈ 1)');
    expect(classifyRegime(0.52, 0.46)).toBe('Alternating tendency');
    expect(classifyRegime(8, 8)).toBe('Blocky tendency');
  });

  it('bins chain compositions accurately including boundary F1 = 1', () => {
    const bins = computeChainCompositionHistogram(
      [
        { id: 0, sequence: ['B', 'B'] },
        { id: 1, sequence: ['A', 'B'] },
        { id: 2, sequence: ['A', 'A'] },
      ],
      4,
    );
    expect(bins[0].count).toBe(1);
    expect(bins[2].count).toBe(1);
    expect(bins[3].count).toBe(1);
    const totalFraction = bins.reduce((acc, b) => acc + b.fraction, 0);
    expect(totalFraction).toBeCloseTo(1, 12);
  });

  it('extracts triad context and contiguous run bounds accurately', () => {
    const seq = ['A', 'A', 'B', 'A'] as const;
    expect(getMonomerContext(seq, 0)).toEqual({
      position: 1,
      monomer: 'A',
      triad: '·AA',
      runLength: 2,
      runStart: 1,
      runEnd: 2,
    });
    expect(getMonomerContext(seq, 2)).toEqual({
      position: 3,
      monomer: 'B',
      triad: 'ABA',
      runLength: 1,
      runStart: 3,
      runEnd: 3,
    });
    expect(getMonomerContext(seq, 4)).toBeNull();
  });

  it('builds magnified loupe windows cleanly at chain ends and interior', () => {
    const seq = ['A', 'A', 'A', 'B', 'B', 'A', 'B', 'B'] as const;

    const startLoupe = getLoupeWindow(seq, 0, 3);
    expect(startLoupe?.windowStartPos).toBe(1);
    expect(startLoupe?.windowEndPos).toBe(4);
    expect(startLoupe?.units.map((u) => u.isActive)).toEqual([true, false, false, false]);
    expect(startLoupe?.units.map((u) => u.isInTriad)).toEqual([true, true, false, false]);
    expect(startLoupe?.units.map((u) => u.isInRun)).toEqual([true, true, true, false]);

    const endLoupe = getLoupeWindow(seq, 7, 3);
    expect(endLoupe?.windowStartPos).toBe(5);
    expect(endLoupe?.windowEndPos).toBe(8);
    expect(endLoupe?.units.map((u) => u.isActive)).toEqual([false, false, false, true]);
    expect(endLoupe?.units.map((u) => u.isInTriad)).toEqual([false, false, true, true]);
    expect(endLoupe?.units.map((u) => u.isInRun)).toEqual([false, false, true, true]);
  });

  it('formats metrics and signed deltas cleanly to 3 decimals with trailing zeros', () => {
    expect(formatMetric(null, 3)).toBe('—');
    expect(formatMetric(Infinity, 3)).toBe('∞');
    expect(formatMetric(0, 3)).toBe('0.000');
    expect(formatMetric(0.5, 3)).toBe('0.500');
    expect(formatMetric(1, 3)).toBe('1.000');
    expect(formatMetric(100, 3)).toBe('100.000');
    expect(formatDelta(0.502, 0.5, 3)).toBe('+0.002');
    expect(formatDelta(0.498, 0.5, 3)).toBe('-0.002');
    expect(formatDelta(0.4999, 0.5, 3)).toBe('0.000');
    expect(formatDelta(Infinity, Infinity, 3)).toBe('—');
    expect(formatDelta(null, 0.5, 3)).toBe('—');
  });
});
