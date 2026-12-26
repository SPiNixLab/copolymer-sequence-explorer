/**
 * Shared pure-TypeScript contracts for the Copolymer Sequence Explorer engine.
 * Zero React or DOM dependencies are allowed anywhere under `src/engine/`.
 */

export type Monomer = 'A' | 'B';

/**
 * Deterministic pseudo-random number generator returning values in [0, 1).
 * Phase 2 will implement this with Mulberry32 (`src/engine/prng.ts`).
 */
export type SeededRng = () => number;

/**
 * Input parameters for V1 constant-feed terminal-model binary copolymerization.
 */
export interface ConstantFeedParams {
  /** Reactivity ratio r1 = k11 / k12 (>= 0). */
  r1: number;
  /** Reactivity ratio r2 = k22 / k21 (>= 0). */
  r2: number;
  /** Instantaneous mole fraction of monomer A in the feed (0 <= f1 <= 1). */
  f1: number;
  /** Target degree of polymerization (chain length, integer >= 1). */
  chainLength: number;
  /** Number of independent chains to sample (integer >= 1). */
  chainCount: number;
  /** 32-bit unsigned integer seed for reproducible PRNG sampling and CSV export. */
  seed: number;
}

/**
 * First-order Markov transition probabilities under the terminal model.
 */
export interface TransitionProbabilities {
  /** P(A -> A) */
  pAA: number;
  /** P(A -> B) = 1 - pAA */
  pAB: number;
  /** P(B -> B) */
  pBB: number;
  /** P(B -> A) = 1 - pBB */
  pBA: number;
}

/**
 * Placeholder contract for a single simulated copolymer chain.
 */
export interface ChainSample {
  id: number;
  sequence: Monomer[];
}
