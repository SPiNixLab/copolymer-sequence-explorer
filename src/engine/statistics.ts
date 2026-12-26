import {
  computeStationaryDistribution,
  computeTransitionProbabilities,
  generateChains,
} from './markov';
import { findAzeotrope, validateConstantFeedParams } from './mayoLewis';
import {
  ENGINE_VERSION,
  EngineValidationError,
  type AnalyticalStatistics,
  type ChainSample,
  type CenteredATriads,
  type CenteredBTriads,
  type ConstantFeedParams,
  type EmpiricalStatistics,
  type KineticParams,
  type NormalizedTriads,
  type RunLengthBin,
  type SimulationResult,
} from './types';

/**
 * Computes long-chain analytical sequence statistics from the terminal model.
 */
export function computeAnalyticalStatistics(
  params: KineticParams,
): AnalyticalStatistics {
  const transitions = computeTransitionProbabilities(params);
  const { F1, F2 } = computeStationaryDistribution(transitions);
  const { pAA, pAB, pBB, pBA } = transitions;

  const AA = F1 * pAA;
  const AB = F1 * pAB;
  const BA = F2 * pBA;
  const BB = F2 * pBB;

  const centeredA: CenteredATriads | null =
    F1 > 0
      ? {
          AAA: pAA * pAA,
          AAB_BAA: 2 * pAA * pAB,
          BAB: pAB * pAB,
        }
      : null;

  const centeredB: CenteredBTriads | null =
    F2 > 0
      ? {
          BBB: pBB * pBB,
          BBA_ABB: 2 * pBB * pBA,
          ABA: pBA * pBA,
        }
      : null;

  const normalized: NormalizedTriads = {
    AAA: F1 * pAA * pAA,
    AAB: F1 * pAA * pAB,
    BAA: F2 * pBA * pAA,
    BAB: F2 * pBA * pAB,
    BBB: F2 * pBB * pBB,
    BBA: F2 * pBB * pBA,
    ABB: F1 * pAB * pBB,
    ABA: F1 * pAB * pBA,
  };

  const numberAverageA = F1 === 0 ? null : pAB === 0 ? Infinity : 1 / pAB;
  const weightAverageA =
    F1 === 0 ? null : pAB === 0 ? Infinity : (1 + pAA) / pAB;
  const numberAverageB = F2 === 0 ? null : pBA === 0 ? Infinity : 1 / pBA;
  const weightAverageB =
    F2 === 0 ? null : pBA === 0 ? Infinity : (1 + pBB) / pBA;

  return {
    F1,
    F2,
    transitions,
    diads: {
      AA,
      AB,
      BA,
      BB,
      hetero: AB + BA,
    },
    triads: {
      centeredA,
      centeredB,
      normalized,
    },
    runLengths: {
      numberAverageA,
      weightAverageA,
      numberAverageB,
      weightAverageB,
    },
    harwoodRunNumber: 200 * F1 * pAB,
  };
}

/**
 * Evaluates the analytical geometric run-length distribution N(n) = pSame^(n - 1) * pCross
 * for integer lengths n = 1..maxLength. Returns an empty array when pCross = 0.
 */
export function analyticalRunLengthDistribution(
  pSame: number,
  pCross: number,
  maxLength: number,
): RunLengthBin[] {
  if (!Number.isInteger(maxLength) || maxLength < 1) {
    throw new EngineValidationError(
      'INVALID_MAX_RUN_LENGTH',
      `Max run length must be an integer >= 1, received ${maxLength}.`,
    );
  }

  if (pCross === 0) {
    return [];
  }

  const bins: RunLengthBin[] = new Array<RunLengthBin>(maxLength);
  let probPower = 1;

  for (let length = 1; length <= maxLength; length++) {
    bins[length - 1] = {
      length,
      count: 0,
      fraction: probPower * pCross,
    };
    probPower *= pSame;
  }

  return bins;
}

function buildSortedBins(
  histogram: Map<number, number>,
  totalRuns: number,
): RunLengthBin[] {
  if (totalRuns === 0) {
    return [];
  }

  return Array.from(histogram.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([length, count]) => ({
      length,
      count,
      fraction: count / totalRuns,
    }));
}

/**
 * Counts empirical composition, directed diads/triads, run-length distributions,
 * number-/weight-average run lengths, and Harwood run number R from simulated chains.
 */
export function computeEmpiricalStatistics(
  chains: readonly ChainSample[],
): EmpiricalStatistics {
  if (chains.length === 0) {
    throw new EngineValidationError(
      'EMPTY_CHAINS',
      'Cannot compute empirical statistics for an empty chain ensemble.',
    );
  }

  let totalMonomers = 0;
  let countA = 0;
  let countB = 0;

  let diadCount = 0;
  let cAA = 0;
  let cAB = 0;
  let cBA = 0;
  let cBB = 0;

  let triadCount = 0;
  let cAAA = 0;
  let cAAB = 0;
  let cBAA = 0;
  let cBAB = 0;
  let cBBB = 0;
  let cBBA = 0;
  let cABB = 0;
  let cABA = 0;

  let runCountA = 0;
  let runCountB = 0;
  let sumLenSqA = 0;
  let sumLenSqB = 0;

  const runsA = new Map<number, number>();
  const runsB = new Map<number, number>();

  for (const chain of chains) {
    const seq = chain.sequence;
    const len = seq.length;
    if (len === 0) {
      continue;
    }

    totalMonomers += len;

    let runMonomer = seq[0];
    let runLen = 1;

    if (runMonomer === 'A') {
      countA++;
    } else {
      countB++;
    }

    for (let i = 1; i < len; i++) {
      const curr = seq[i];
      const prev = seq[i - 1];

      if (curr === 'A') {
        countA++;
      } else {
        countB++;
      }

      // Diad counting
      diadCount++;
      if (prev === 'A') {
        if (curr === 'A') {
          cAA++;
        } else {
          cAB++;
        }
      } else if (curr === 'A') {
        cBA++;
      } else {
        cBB++;
      }

      // Triad counting
      if (i >= 2) {
        const prev2 = seq[i - 2];
        triadCount++;
        if (prev2 === 'A') {
          if (prev === 'A') {
            if (curr === 'A') {
              cAAA++;
            } else {
              cAAB++;
            }
          } else if (curr === 'A') {
            cABA++;
          } else {
            cABB++;
          }
        } else if (prev === 'A') {
          if (curr === 'A') {
            cBAA++;
          } else {
            cBAB++;
          }
        } else if (curr === 'A') {
          cBBA++;
        } else {
          cBBB++;
        }
      }

      // Run-length tracking within chain boundaries
      if (curr === runMonomer) {
        runLen++;
      } else {
        if (runMonomer === 'A') {
          runCountA++;
          sumLenSqA += runLen * runLen;
          runsA.set(runLen, (runsA.get(runLen) ?? 0) + 1);
        } else {
          runCountB++;
          sumLenSqB += runLen * runLen;
          runsB.set(runLen, (runsB.get(runLen) ?? 0) + 1);
        }
        runMonomer = curr;
        runLen = 1;
      }
    }

    // Flush final run of the chain
    if (runMonomer === 'A') {
      runCountA++;
      sumLenSqA += runLen * runLen;
      runsA.set(runLen, (runsA.get(runLen) ?? 0) + 1);
    } else {
      runCountB++;
      sumLenSqB += runLen * runLen;
      runsB.set(runLen, (runsB.get(runLen) ?? 0) + 1);
    }
  }

  if (totalMonomers === 0) {
    throw new EngineValidationError(
      'EMPTY_CHAINS',
      'Cannot compute empirical statistics when all chains have length 0.',
    );
  }

  const F1 = countA / totalMonomers;
  const F2 = countB / totalMonomers;

  const invDiad = diadCount > 0 ? 1 / diadCount : 0;
  const diadAA = cAA * invDiad;
  const diadAB = cAB * invDiad;
  const diadBA = cBA * invDiad;
  const diadBB = cBB * invDiad;

  const invTriad = triadCount > 0 ? 1 / triadCount : 0;
  const totalCenteredA = cAAA + cAAB + cBAA + cBAB;
  const totalCenteredB = cBBB + cBBA + cABB + cABA;

  const centeredA: CenteredATriads | null =
    totalCenteredA > 0
      ? {
          AAA: cAAA / totalCenteredA,
          AAB_BAA: (cAAB + cBAA) / totalCenteredA,
          BAB: cBAB / totalCenteredA,
        }
      : null;

  const centeredB: CenteredBTriads | null =
    totalCenteredB > 0
      ? {
          BBB: cBBB / totalCenteredB,
          BBA_ABB: (cBBA + cABB) / totalCenteredB,
          ABA: cABA / totalCenteredB,
        }
      : null;

  const normalized: NormalizedTriads = {
    AAA: cAAA * invTriad,
    AAB: cAAB * invTriad,
    BAA: cBAA * invTriad,
    BAB: cBAB * invTriad,
    BBB: cBBB * invTriad,
    BBA: cBBA * invTriad,
    ABB: cABB * invTriad,
    ABA: cABA * invTriad,
  };

  const numberAverageA = runCountA > 0 ? countA / runCountA : null;
  const weightAverageA = countA > 0 ? sumLenSqA / countA : null;
  const numberAverageB = runCountB > 0 ? countB / runCountB : null;
  const weightAverageB = countB > 0 ? sumLenSqB / countB : null;

  return {
    totalMonomers,
    chainCount: chains.length,
    countA,
    countB,
    F1,
    F2,
    diadCount,
    diads: {
      AA: diadAA,
      AB: diadAB,
      BA: diadBA,
      BB: diadBB,
      hetero: diadAB + diadBA,
    },
    triadCount,
    triads: {
      centeredA,
      centeredB,
      normalized,
    },
    runCountA,
    runCountB,
    runLengths: {
      numberAverageA,
      weightAverageA,
      numberAverageB,
      weightAverageB,
    },
    runLengthDistribution: {
      A: buildSortedBins(runsA, runCountA),
      B: buildSortedBins(runsB, runCountB),
    },
    harwoodRunNumber: ((runCountA + runCountB) / totalMonomers) * 100,
  };
}

/**
 * Runs a complete reproducible V1 constant-feed simulation:
 * validates inputs, solves azeotrope & analytical statistics,
 * generates seeded chains, and computes empirical statistics.
 */
export function runSimulation(params: ConstantFeedParams): SimulationResult {
  validateConstantFeedParams(params);

  const azeotrope = findAzeotrope(params.r1, params.r2);
  const analytical = computeAnalyticalStatistics(params);
  const chains = generateChains(params);
  const empirical = computeEmpiricalStatistics(chains);

  return {
    engineVersion: ENGINE_VERSION,
    params: { ...params },
    azeotrope,
    analytical,
    empirical,
    chains,
  };
}
