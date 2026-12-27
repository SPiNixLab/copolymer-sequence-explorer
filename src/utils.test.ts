import { describe, expect, it } from 'vitest';
import {
  buildCompositionHistogram,
  clampNumber,
  detectKineticStall,
  formatNumber,
  formatSignedDelta,
  getRunSpanAt,
} from './utils';

describe('UI utils', () => {
  it('formats numbers and signed deltas', () => {
    expect(formatNumber(0.5, 3)).toBe('0.500');
    expect(formatNumber(Number.NaN)).toBe('—');
    expect(formatSignedDelta(0.52, 0.5, 2)).toBe('+0.02');
    expect(formatSignedDelta(0.48, 0.5, 2)).toBe('-0.02');
  });

  it('clamps numbers safely', () => {
    expect(clampNumber(1.5, 0, 1)).toBe(1);
    expect(clampNumber(-0.2, 0, 1)).toBe(0);
    expect(clampNumber(Number.NaN, 0, 1)).toBe(0);
  });

  it('detects kinetic stalls', () => {
    expect(detectKineticStall(0, 1, 1)).toContain('r1 = 0');
    expect(detectKineticStall(1, 0, 0)).toContain('r2 = 0');
    expect(detectKineticStall(0.52, 0.46, 0.5)).toBeNull();
  });

  it('bins chain compositions into histogram', () => {
    const bins = buildCompositionHistogram(
      [
        { id: 0, sequence: ['A', 'B'] },
        { id: 1, sequence: ['A', 'A'] },
      ],
      10,
    );
    expect(bins).toHaveLength(10);
    expect(bins[5].count).toBe(1);
    expect(bins[9].count).toBe(1);
  });

  it('inspects run span and local triad', () => {
    const seq = ['A', 'A', 'B', 'B', 'B', 'A', 'B'] as const;
    const info = getRunSpanAt(seq, 3);
    expect(info).toEqual({
      position: 4,
      monomer: 'B',
      triad: 'BBB',
      runStart: 3,
      runEnd: 5,
      runLength: 3,
    });
    expect(getRunSpanAt(seq, 0)?.triad).toBe('·AA');
    expect(getRunSpanAt(seq, 99)).toBeNull();
  });
});
