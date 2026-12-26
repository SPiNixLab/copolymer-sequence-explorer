import { describe, expect, it } from 'vitest';
import {
  ENGINE_VERSION,
  EngineValidationError,
  MAX_UINT32_SEED,
  analyticalRunLengthDistribution,
  computeAnalyticalStatistics,
  computeEmpiricalStatistics,
  computeStationaryDistribution,
  computeTransitionProbabilities,
  createMulberry32,
  exportSimulationCsv,
  findAzeotrope,
  generateChains,
  mayoLewisF1,
  runSimulation,
  sampleMayoLewisCurve,
  type ChainSample,
  type ConstantFeedParams,
} from './index';

const FLOAT_TOL = 1e-12;

function expectValidationError(fn: () => unknown, code: string): void {
  try {
    fn();
  } catch (err) {
    expect(err).toBeInstanceOf(EngineValidationError);
    expect((err as EngineValidationError).code).toBe(code);
    return;
  }
  throw new Error(`Expected EngineValidationError(${code}) but no error was thrown.`);
}

describe('engine metadata & Mulberry32 PRNG', () => {
  it('exports the V1 engine version without browser or React dependencies', () => {
    expect(ENGINE_VERSION).toBe('0.1.0');
  });

  it('produces identical sequences for the same seed and diverges for different seeds', () => {
    const a = createMulberry32(42);
    const b = createMulberry32(42);
    const c = createMulberry32(43);

    const seqA = Array.from({ length: 100 }, () => a());
    const seqB = Array.from({ length: 100 }, () => b());
    const seqC = Array.from({ length: 100 }, () => c());

    expect(seqA).toEqual(seqB);
    expect(seqA).not.toEqual(seqC);
    for (const value of seqA) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('exhibits near-uniform sample mean across 50,000 draws', () => {
    const rng = createMulberry32(123456);
    const n = 50_000;
    let sum = 0;
    for (let i = 0; i < n; i++) {
      sum += rng();
    }
    expect(Math.abs(sum / n - 0.5)).toBeLessThan(0.01);
  });

  it('rejects invalid seeds explicitly', () => {
    expectValidationError(() => createMulberry32(-1), 'INVALID_SEED');
    expectValidationError(() => createMulberry32(1.5), 'INVALID_SEED');
    expectValidationError(() => createMulberry32(Number.NaN), 'INVALID_SEED');
    expectValidationError(
      () => createMulberry32(MAX_UINT32_SEED + 1),
      'INVALID_SEED',
    );
  });
});

describe('domain and kinetic-stall validation', () => {
  it('rejects invalid reactivity ratios and feed fractions', () => {
    expectValidationError(() => mayoLewisF1(-0.1, 1, 0.5), 'INVALID_REACTIVITY_RATIO');
    expectValidationError(() => mayoLewisF1(1, -0.01, 0.5), 'INVALID_REACTIVITY_RATIO');
    expectValidationError(() => mayoLewisF1(Number.NaN, 1, 0.5), 'INVALID_REACTIVITY_RATIO');
    expectValidationError(
      () => mayoLewisF1(1, Number.POSITIVE_INFINITY, 0.5),
      'INVALID_REACTIVITY_RATIO',
    );
    expectValidationError(() => mayoLewisF1(1, 1, -0.01), 'INVALID_FEED_FRACTION');
    expectValidationError(() => mayoLewisF1(1, 1, 1.01), 'INVALID_FEED_FRACTION');
    expectValidationError(() => mayoLewisF1(1, 1, Number.NaN), 'INVALID_FEED_FRACTION');
  });

  it('rejects degenerate kinetic stalls explicitly', () => {
    expectValidationError(() => mayoLewisF1(0, 1, 1), 'KINETIC_STALL');
    expectValidationError(() => mayoLewisF1(1, 0, 0), 'KINETIC_STALL');
    expectValidationError(() => mayoLewisF1(0, 0, 0), 'KINETIC_STALL');
    expectValidationError(() => mayoLewisF1(0, 0, 1), 'KINETIC_STALL');
    expectValidationError(
      () => computeTransitionProbabilities({ r1: 0, r2: 0.5, f1: 1 }),
      'KINETIC_STALL',
    );
    expectValidationError(
      () => computeTransitionProbabilities({ r1: 0.5, r2: 0, f1: 0 }),
      'KINETIC_STALL',
    );
    expectValidationError(
      () => computeStationaryDistribution({ pAA: 1, pAB: 0, pBB: 1, pBA: 0 }),
      'KINETIC_STALL',
    );
  });

  it('rejects invalid chain, curve, histogram, and empty-ensemble inputs', () => {
    expectValidationError(
      () =>
        runSimulation({
          r1: 0.5,
          r2: 0.5,
          f1: 0.5,
          chainLength: 0,
          chainCount: 10,
          seed: 1,
        }),
      'INVALID_CHAIN_LENGTH',
    );
    expectValidationError(
      () =>
        runSimulation({
          r1: 0.5,
          r2: 0.5,
          f1: 0.5,
          chainLength: 10,
          chainCount: 0,
          seed: 1,
        }),
      'INVALID_CHAIN_COUNT',
    );
    expectValidationError(() => sampleMayoLewisCurve(1, 1, 1), 'INVALID_CURVE_STEPS');
    expectValidationError(
      () => analyticalRunLengthDistribution(0.5, 0.5, 0),
      'INVALID_MAX_RUN_LENGTH',
    );
    expectValidationError(() => computeEmpiricalStatistics([]), 'EMPTY_CHAINS');
    expectValidationError(
      () => computeEmpiricalStatistics([{ id: 0, sequence: [] }]),
      'EMPTY_CHAINS',
    );
  });
});

describe('analytical invariants and Mayo-Lewis / Markov equivalence', () => {
  const parameterGrid = [
    { r1: 0, r2: 0, f1: 0.2 },
    { r1: 0, r2: 0, f1: 0.5 },
    { r1: 0, r2: 0.5, f1: 0.8 },
    { r1: 0.52, r2: 0.46, f1: 0.4 },
    { r1: 0.5, r2: 2.0, f1: 0.6 },
    { r1: 1.0, r2: 1.0, f1: 0.3 },
    { r1: 2.0, r2: 3.0, f1: 0.55 },
    { r1: 100, r2: 100, f1: 0.5 },
    { r1: 100, r2: 0.01, f1: 0.15 },
    { r1: 1.0, r2: 1.0, f1: 0.0 },
    { r1: 1.0, r2: 1.0, f1: 1.0 },
  ];

  it('satisfies probability normalization, stationary equivalence, and Harwood R identity', () => {
    for (const p of parameterGrid) {
      const stats = computeAnalyticalStatistics(p);
      const mlF1 = mayoLewisF1(p.r1, p.r2, p.f1);
      const { pAA, pAB, pBB, pBA } = stats.transitions;

      expect(Math.abs(pAA + pAB - 1)).toBeLessThanOrEqual(FLOAT_TOL);
      expect(Math.abs(pBB + pBA - 1)).toBeLessThanOrEqual(FLOAT_TOL);
      expect(Math.abs(stats.F1 - mlF1)).toBeLessThanOrEqual(FLOAT_TOL);
      expect(Math.abs(stats.F1 + stats.F2 - 1)).toBeLessThanOrEqual(FLOAT_TOL);

      const diadSum =
        stats.diads.AA + stats.diads.AB + stats.diads.BA + stats.diads.BB;
      expect(Math.abs(diadSum - 1)).toBeLessThanOrEqual(FLOAT_TOL);
      expect(Math.abs(stats.diads.AB - stats.diads.BA)).toBeLessThanOrEqual(FLOAT_TOL);
      expect(
        Math.abs(stats.diads.hetero - (stats.diads.AB + stats.diads.BA)),
      ).toBeLessThanOrEqual(FLOAT_TOL);

      const t = stats.triads.normalized;
      const triadSum = t.AAA + t.AAB + t.BAA + t.BAB + t.BBB + t.BBA + t.ABB + t.ABA;
      expect(Math.abs(triadSum - 1)).toBeLessThanOrEqual(FLOAT_TOL);
      expect(Math.abs(t.AAB - t.BAA)).toBeLessThanOrEqual(FLOAT_TOL);
      expect(Math.abs(t.ABB - t.BBA)).toBeLessThanOrEqual(FLOAT_TOL);

      if (stats.triads.centeredA !== null) {
        const cA = stats.triads.centeredA;
        expect(Math.abs(cA.AAA + cA.AAB_BAA + cA.BAB - 1)).toBeLessThanOrEqual(FLOAT_TOL);
      }
      if (stats.triads.centeredB !== null) {
        const cB = stats.triads.centeredB;
        expect(Math.abs(cB.BBB + cB.BBA_ABB + cB.ABA - 1)).toBeLessThanOrEqual(FLOAT_TOL);
      }

      if (p.f1 > 0 && p.f1 < 1) {
        const f2 = 1 - p.f1;
        const rFormula = 200 / (2 + p.r1 * (p.f1 / f2) + p.r2 * (f2 / p.f1));
        expect(Math.abs(stats.harwoodRunNumber - rFormula)).toBeLessThanOrEqual(FLOAT_TOL);
      }
    }
  });
});

describe('limiting cases', () => {
  it('reproduces pure alternating limit (r1 = r2 = 0, 0 < f1 < 1)', () => {
    const result = runSimulation({
      r1: 0,
      r2: 0,
      f1: 0.25,
      chainLength: 100,
      chainCount: 20,
      seed: 7,
    });

    const a = result.analytical;
    expect(a.transitions).toEqual({ pAA: 0, pAB: 1, pBB: 0, pBA: 1 });
    expect(Math.abs(a.F1 - 0.5)).toBeLessThanOrEqual(FLOAT_TOL);
    expect(a.diads.AA).toBe(0);
    expect(a.diads.BB).toBe(0);
    expect(Math.abs(a.diads.AB - 0.5)).toBeLessThanOrEqual(FLOAT_TOL);
    expect(Math.abs(a.diads.BA - 0.5)).toBeLessThanOrEqual(FLOAT_TOL);
    expect(a.triads.centeredA).toEqual({ AAA: 0, AAB_BAA: 0, BAB: 1 });
    expect(a.triads.centeredB).toEqual({ BBB: 0, BBA_ABB: 0, ABA: 1 });
    expect(Math.abs((a.runLengths.numberAverageA ?? 0) - 1)).toBeLessThanOrEqual(FLOAT_TOL);
    expect(Math.abs((a.runLengths.numberAverageB ?? 0) - 1)).toBeLessThanOrEqual(FLOAT_TOL);
    expect(Math.abs((a.runLengths.weightAverageA ?? 0) - 1)).toBeLessThanOrEqual(FLOAT_TOL);
    expect(Math.abs((a.runLengths.weightAverageB ?? 0) - 1)).toBeLessThanOrEqual(FLOAT_TOL);
    expect(Math.abs(a.harwoodRunNumber - 100)).toBeLessThanOrEqual(FLOAT_TOL);

    // Discrete checks on every generated chain
    for (const chain of result.chains) {
      for (let i = 1; i < chain.sequence.length; i++) {
        expect(chain.sequence[i]).not.toBe(chain.sequence[i - 1]);
      }
    }
    expect(result.empirical.diads.AA).toBe(0);
    expect(result.empirical.diads.BB).toBe(0);
    expect(result.empirical.runLengths.numberAverageA).toBe(1);
    expect(result.empirical.runLengths.numberAverageB).toBe(1);
    expect(result.empirical.harwoodRunNumber).toBe(100);
    expect(result.empirical.runLengthDistribution.A).toEqual([
      { length: 1, count: 1000, fraction: 1 },
    ]);
    expect(result.empirical.runLengthDistribution.B).toEqual([
      { length: 1, count: 1000, fraction: 1 },
    ]);

    // Curve omits stalled endpoints f1=0 and f1=1
    const curve = sampleMayoLewisCurve(0, 0, 10);
    expect(curve).toHaveLength(9);
    for (const point of curve) {
      expect(point.f1).toBeGreaterThan(0);
      expect(point.f1).toBeLessThan(1);
      expect(Math.abs(point.F1 - 0.5)).toBeLessThanOrEqual(FLOAT_TOL);
    }
  });

  it('reproduces pure homopolymer limits (f1 = 1, r1 > 0 and f1 = 0, r2 > 0)', () => {
    const pureA = runSimulation({
      r1: 0.8,
      r2: 0.0,
      f1: 1,
      chainLength: 40,
      chainCount: 5,
      seed: 11,
    });
    expect(pureA.analytical.F1).toBe(1);
    expect(pureA.analytical.F2).toBe(0);
    expect(pureA.analytical.runLengths.numberAverageA).toBe(Infinity);
    expect(pureA.analytical.runLengths.weightAverageA).toBe(Infinity);
    expect(pureA.analytical.runLengths.numberAverageB).toBeNull();
    expect(pureA.analytical.runLengths.weightAverageB).toBeNull();
    expect(pureA.analytical.triads.centeredB).toBeNull();
    expect(pureA.analytical.harwoodRunNumber).toBe(0);
    expect(pureA.empirical.countA).toBe(200);
    expect(pureA.empirical.countB).toBe(0);
    expect(pureA.empirical.runLengths.numberAverageA).toBe(40);
    expect(pureA.empirical.runLengths.numberAverageB).toBeNull();
    expect(analyticalRunLengthDistribution(1, 0, 10)).toEqual([]);

    const pureB = runSimulation({
      r1: 0.0,
      r2: 1.5,
      f1: 0,
      chainLength: 30,
      chainCount: 4,
      seed: 13,
    });
    expect(pureB.analytical.F1).toBe(0);
    expect(pureB.analytical.F2).toBe(1);
    expect(pureB.analytical.runLengths.numberAverageA).toBeNull();
    expect(pureB.analytical.runLengths.numberAverageB).toBe(Infinity);
    expect(pureB.empirical.countA).toBe(0);
    expect(pureB.empirical.countB).toBe(120);
  });

  it('reproduces ideal (Bernoullian) copolymerization (r1 * r2 = 1)', () => {
    const stats = computeAnalyticalStatistics({ r1: 0.5, r2: 2.0, f1: 0.6 });
    expect(Math.abs(stats.transitions.pAA - stats.F1)).toBeLessThanOrEqual(FLOAT_TOL);
    expect(Math.abs(stats.transitions.pBA - stats.F1)).toBeLessThanOrEqual(FLOAT_TOL);
    expect(Math.abs(stats.transitions.pBB - stats.F2)).toBeLessThanOrEqual(FLOAT_TOL);
    expect(Math.abs(stats.transitions.pAB - stats.F2)).toBeLessThanOrEqual(FLOAT_TOL);
    expect(findAzeotrope(0.5, 2.0)).toEqual({ type: 'none' });
  });

  it('reproduces random equal reactivity (r1 = r2 = 1)', () => {
    const stats = computeAnalyticalStatistics({ r1: 1, r2: 1, f1: 0.37 });
    expect(Math.abs(stats.F1 - 0.37)).toBeLessThanOrEqual(FLOAT_TOL);
    expect(Math.abs(stats.transitions.pAA - 0.37)).toBeLessThanOrEqual(FLOAT_TOL);
    expect(Math.abs(stats.transitions.pBB - 0.63)).toBeLessThanOrEqual(FLOAT_TOL);
    expect(findAzeotrope(1, 1)).toEqual({ type: 'all' });
  });

  it('finds exact interior azeotropes and confirms F1(f1_az) = f1_az', () => {
    const az1 = findAzeotrope(0.52, 0.46);
    expect(az1.type).toBe('point');
    if (az1.type === 'point') {
      const f1 = mayoLewisF1(0.52, 0.46, az1.f1);
      expect(Math.abs(f1 - az1.f1)).toBeLessThanOrEqual(FLOAT_TOL);
    }

    const az2 = findAzeotrope(2, 3);
    expect(az2.type).toBe('point');
    if (az2.type === 'point') {
      expect(Math.abs(az2.f1 - 2 / 3)).toBeLessThanOrEqual(FLOAT_TOL);
      expect(Math.abs(mayoLewisF1(2, 3, az2.f1) - az2.f1)).toBeLessThanOrEqual(FLOAT_TOL);
    }

    expect(findAzeotrope(1, 0.5)).toEqual({ type: 'none' });
  });

  it('matches blocky analytical limit (r1 = r2 = 100, f1 = 0.5)', () => {
    const stats = computeAnalyticalStatistics({ r1: 100, r2: 100, f1: 0.5 });
    expect(Math.abs(stats.transitions.pAA - 100 / 101)).toBeLessThanOrEqual(FLOAT_TOL);
    expect(Math.abs(stats.transitions.pBB - 100 / 101)).toBeLessThanOrEqual(FLOAT_TOL);
    expect(Math.abs((stats.runLengths.numberAverageA ?? 0) - 101)).toBeLessThanOrEqual(
      FLOAT_TOL,
    );
    expect(Math.abs((stats.runLengths.numberAverageB ?? 0) - 101)).toBeLessThanOrEqual(
      FLOAT_TOL,
    );
    expect(Math.abs((stats.runLengths.weightAverageA ?? 0) - 201)).toBeLessThanOrEqual(
      FLOAT_TOL,
    );
    expect(Math.abs(stats.harwoodRunNumber - 100 / 101)).toBeLessThanOrEqual(FLOAT_TOL);
  });

  it('computes analytical geometric run-length distribution accurately', () => {
    const pSame = 0.7;
    const pCross = 0.3;
    const bins = analyticalRunLengthDistribution(pSame, pCross, 40);
    const total = bins.reduce((acc, bin) => acc + bin.fraction, 0);
    const expectedTailMissing = Math.pow(pSame, 40);
    expect(Math.abs(total - (1 - expectedTailMissing))).toBeLessThanOrEqual(FLOAT_TOL);
    expect(Math.abs(bins[0].fraction - pCross)).toBeLessThanOrEqual(FLOAT_TOL);
    expect(Math.abs(bins[1].fraction - pSame * pCross)).toBeLessThanOrEqual(FLOAT_TOL);
  });
});

describe('empirical counting exactness and edge cases', () => {
  it('matches hand-counted diads, triads, runs, and Harwood R across chain boundaries', () => {
    const chains: ChainSample[] = [
      { id: 0, sequence: ['A', 'A', 'B', 'A'] },
      { id: 1, sequence: ['B', 'B', 'A'] },
    ];
    const emp = computeEmpiricalStatistics(chains);

    expect(emp.totalMonomers).toBe(7);
    expect(emp.countA).toBe(4);
    expect(emp.countB).toBe(3);
    expect(emp.diadCount).toBe(5); // AA, AB, BA, BB, BA (never across chain boundary)
    expect(emp.diads.AA).toBeCloseTo(1 / 5, 12);
    expect(emp.diads.AB).toBeCloseTo(1 / 5, 12);
    expect(emp.diads.BA).toBeCloseTo(2 / 5, 12);
    expect(emp.diads.BB).toBeCloseTo(1 / 5, 12);
    expect(emp.diads.hetero).toBeCloseTo(3 / 5, 12);

    // Triads: AAB, ABA, BBA -> total 3
    expect(emp.triadCount).toBe(3);
    expect(emp.triads.normalized.AAB).toBeCloseTo(1 / 3, 12);
    expect(emp.triads.normalized.ABA).toBeCloseTo(1 / 3, 12);
    expect(emp.triads.normalized.BBA).toBeCloseTo(1 / 3, 12);
    expect(emp.triads.centeredA).toEqual({ AAA: 0, AAB_BAA: 1, BAB: 0 });
    expect(emp.triads.centeredB).toEqual({ BBB: 0, BBA_ABB: 0.5, ABA: 0.5 });

    // Runs: A=[2, 1, 1] (count 3, sumLenSq 6); B=[1, 2] (count 2, sumLenSq 5)
    expect(emp.runCountA).toBe(3);
    expect(emp.runCountB).toBe(2);
    expect(emp.runLengths.numberAverageA).toBeCloseTo(4 / 3, 12);
    expect(emp.runLengths.weightAverageA).toBeCloseTo(6 / 4, 12);
    expect(emp.runLengths.numberAverageB).toBeCloseTo(3 / 2, 12);
    expect(emp.runLengths.weightAverageB).toBeCloseTo(5 / 3, 12);
    expect(emp.runLengthDistribution.A).toEqual([
      { length: 1, count: 2, fraction: 2 / 3 },
      { length: 2, count: 1, fraction: 1 / 3 },
    ]);
    expect(emp.runLengthDistribution.B).toEqual([
      { length: 1, count: 1, fraction: 0.5 },
      { length: 2, count: 1, fraction: 0.5 },
    ]);
    expect(emp.harwoodRunNumber).toBeCloseTo((5 / 7) * 100, 12);
  });

  it('handles length-1 chains cleanly without NaN', () => {
    const emp = computeEmpiricalStatistics([
      { id: 0, sequence: ['A'] },
      { id: 1, sequence: ['B'] },
    ]);
    expect(emp.diadCount).toBe(0);
    expect(emp.triadCount).toBe(0);
    expect(emp.diads).toEqual({ AA: 0, AB: 0, BA: 0, BB: 0, hetero: 0 });
    expect(emp.triads.centeredA).toBeNull();
    expect(emp.triads.centeredB).toBeNull();
    expect(emp.runLengths).toEqual({
      numberAverageA: 1,
      weightAverageA: 1,
      numberAverageB: 1,
      weightAverageB: 1,
    });
  });
});

describe('reproducibility and deterministic CSV export', () => {
  it('produces byte-identical sequences and CSV exports for identical seeds', () => {
    const params: ConstantFeedParams = {
      r1: 0.52,
      r2: 0.46,
      f1: 0.4,
      chainLength: 50,
      chainCount: 10,
      seed: 20261226,
    };

    const run1 = runSimulation(params);
    const run2 = runSimulation(params);
    const other = runSimulation({ ...params, seed: 20261227 });

    expect(run1.chains).toEqual(run2.chains);
    expect(generateChains(params)).toEqual(run1.chains);
    expect(other.chains).not.toEqual(run1.chains);

    const csv1 = exportSimulationCsv(run1);
    const csv2 = exportSimulationCsv(run2);
    const csvOther = exportSimulationCsv(other);

    expect(csv1).toBe(csv2);
    expect(csv1).not.toBe(csvOther);
    expect(csv1).not.toContain('\r');
    expect(csv1).toContain('# engine_version=0.1.0');
    expect(csv1).toContain('r1=0.52,r2=0.46,f1=0.4,chain_length=50,chain_count=10,seed=20261226');
    expect(csv1).toContain('chain_id,length,count_A,count_B,fraction_A,sequence');
  });

  it('formats null and Infinity statistics cleanly for homopolymer CSV export', () => {
    const run = runSimulation({
      r1: 1.2,
      r2: 0.5,
      f1: 1,
      chainLength: 10,
      chainCount: 2,
      seed: 1,
    });
    const csv = exportSimulationCsv(run);
    expect(csv).toContain('analytical_nA_avg=inf');
    expect(csv).toContain('analytical_nB_avg=');
    expect(csv).toContain('0,10,10,0,1.000000,AAAAAAAAAA');
  });
});

describe('Monte Carlo convergence (200 x 500 = 100,000 monomer units)', () => {
  const regimes: Array<{ label: string; params: ConstantFeedParams }> = [
    {
      label: 'styrene/MMA-like (r1=0.52, r2=0.46, f1=0.4)',
      params: { r1: 0.52, r2: 0.46, f1: 0.4, chainLength: 500, chainCount: 200, seed: 101 },
    },
    {
      label: 'ideal Bernoullian (r1=0.5, r2=2.0, f1=0.6)',
      params: { r1: 0.5, r2: 2.0, f1: 0.6, chainLength: 500, chainCount: 200, seed: 202 },
    },
    {
      label: 'moderately blocky (r1=3.0, r2=2.0, f1=0.45)',
      params: { r1: 3.0, r2: 2.0, f1: 0.45, chainLength: 500, chainCount: 200, seed: 303 },
    },
  ];

  for (const { label, params } of regimes) {
    it(`converges to analytical theory for ${label}`, () => {
      const { analytical, empirical } = runSimulation(params);

      expect(Math.abs(empirical.F1 - analytical.F1)).toBeLessThanOrEqual(0.01);
      expect(Math.abs(empirical.diads.AA - analytical.diads.AA)).toBeLessThanOrEqual(0.01);
      expect(Math.abs(empirical.diads.BB - analytical.diads.BB)).toBeLessThanOrEqual(0.01);

      const nATh = analytical.runLengths.numberAverageA!;
      const nBTh = analytical.runLengths.numberAverageB!;
      const nAMc = empirical.runLengths.numberAverageA!;
      const nBMc = empirical.runLengths.numberAverageB!;

      expect(Math.abs(nAMc - nATh) / nATh).toBeLessThanOrEqual(0.05);
      expect(Math.abs(nBMc - nBTh) / nBTh).toBeLessThanOrEqual(0.05);

      expect(
        Math.abs(empirical.harwoodRunNumber - analytical.harwoodRunNumber) /
          analytical.harwoodRunNumber,
      ).toBeLessThanOrEqual(0.05);
    });
  }
});
