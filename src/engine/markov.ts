import { validateConstantFeedParams, validateKineticParams } from './mayoLewis';
import { createMulberry32 } from './prng';
import {
  EngineValidationError,
  type ChainSample,
  type ConstantFeedParams,
  type KineticParams,
  type Monomer,
  type SeededRng,
  type TransitionProbabilities,
} from './types';

/**
 * Computes first-order Markov transition probabilities for the terminal model:
 *
 *   P(A -> A) = (r1 * f1) / (r1 * f1 + f2)
 *   P(A -> B) = f2 / (r1 * f1 + f2)
 *   P(B -> B) = (r2 * f2) / (r2 * f2 + f1)
 *   P(B -> A) = f1 / (r2 * f2 + f1)
 *
 * Computing P(A -> B) and P(B -> A) directly avoids subtraction cancellation
 * when r1 or r2 is large.
 */
export function computeTransitionProbabilities(
  params: KineticParams,
): TransitionProbabilities {
  validateKineticParams(params);
  const { r1, r2, f1 } = params;
  const f2 = 1 - f1;

  if (f1 === 1) {
    return { pAA: 1, pAB: 0, pBB: 0, pBA: 1 };
  }
  if (f1 === 0) {
    return { pAA: 0, pAB: 1, pBB: 1, pBA: 0 };
  }

  const denomA = r1 * f1 + f2;
  const denomB = r2 * f2 + f1;

  return {
    pAA: (r1 * f1) / denomA,
    pAB: f2 / denomA,
    pBB: (r2 * f2) / denomB,
    pBA: f1 / denomB,
  };
}

/**
 * Computes the stationary monomer fractions (F1, F2) of a 2-state Markov chain.
 * Matches Mayo-Lewis F1 identically whenever P(A -> B) + P(B -> A) > 0.
 */
export function computeStationaryDistribution(
  transitions: TransitionProbabilities,
): { F1: number; F2: number } {
  const denom = transitions.pAB + transitions.pBA;
  if (denom === 0) {
    throw new EngineValidationError(
      'KINETIC_STALL',
      'Stationary distribution is undefined when P(A->B) + P(B->A) = 0.',
    );
  }

  return {
    F1: transitions.pBA / denom,
    F2: transitions.pAB / denom,
  };
}

/**
 * Generates a single binary copolymer sequence by sampling the first monomer
 * from `initialF1` and advancing via first-order Markov transition probabilities.
 */
export function generateChain(
  chainLength: number,
  transitions: TransitionProbabilities,
  initialF1: number,
  rng: SeededRng,
): Monomer[] {
  if (!Number.isInteger(chainLength) || chainLength < 1) {
    throw new EngineValidationError(
      'INVALID_CHAIN_LENGTH',
      `Chain length must be an integer >= 1, received ${chainLength}.`,
    );
  }

  const sequence: Monomer[] = new Array<Monomer>(chainLength);
  let current: Monomer = rng() < initialF1 ? 'A' : 'B';
  sequence[0] = current;

  for (let i = 1; i < chainLength; i++) {
    if (current === 'A') {
      current = rng() < transitions.pAA ? 'A' : 'B';
    } else {
      current = rng() < transitions.pBB ? 'B' : 'A';
    }
    sequence[i] = current;
  }

  return sequence;
}

/**
 * Generates an ensemble of reproducible copolymer chains using Mulberry32.
 */
export function generateChains(params: ConstantFeedParams): ChainSample[] {
  validateConstantFeedParams(params);

  const transitions = computeTransitionProbabilities(params);
  const { F1 } = computeStationaryDistribution(transitions);
  const rng = createMulberry32(params.seed);

  const chains: ChainSample[] = new Array<ChainSample>(params.chainCount);
  for (let id = 0; id < params.chainCount; id++) {
    chains[id] = {
      id,
      sequence: generateChain(params.chainLength, transitions, F1, rng),
    };
  }

  return chains;
}
