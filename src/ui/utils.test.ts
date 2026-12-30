import { describe, expect, it } from 'vitest';
import {
  PRESETS,
  classifyRegime,
  computeChainCompositionHistogram,
  formatDelta,
  formatMetric,
  getMonomerContext,
} from './utils';

describe('UI utility helpers', () => {
  it('defines all four expected presets with valid non-stalled domains', () => {
    const labels = PRESETS.map((p) => p.label);
    expect(labels).toEqual([
      'Styrene / MMA',
      'Ideal Random',
      'Alternating',
      'Blocky',
    ]);
    for (const p of PRESETS) {
      expect(p.r1).toBeGreaterThanOrEqual(0);
      expect(p.r2).toBeGreaterThanOrEqual(0);
      expect(p.f1).toBeGreaterThan(0);
      expect(p.f1).toBeLessThan(1);
    }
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

  it('formats metrics and signed deltas cleanly', () => {
    expect(formatMetric(null)).toBe('—');
    expect(formatMetric(Infinity)).toBe('∞');
    expect(formatDelta(0.5123, 0.5, 4)).toBe('+0.0123');
    expect(formatDelta(0.49999, 0.5, 4)).toBe('0.0000');
    expect(formatDelta(Infinity, Infinity, 4)).toBe('—');
  });
});
