/**
 * Shared pure-TypeScript contracts for the Copolymer Sequence Explorer engine.
 * Zero React or DOM dependencies are allowed anywhere under `src/engine/`.
 */

export const ENGINE_VERSION = '0.1.0';

export type Monomer = 'A' | 'B';

/**
 * Deterministic pseudo-random number generator returning values in [0, 1).
 * Implemented with Mulberry32 in `src/engine/prng.ts`.
 */
export type SeededRng = () => number;

/**
 * Error codes emitted by explicit physical-domain and parameter validation.
 */
export type EngineErrorCode =
  | 'INVALID_REACTIVITY_RATIO'
  | 'INVALID_FEED_FRACTION'
  | 'INVALID_CHAIN_LENGTH'
  | 'INVALID_CHAIN_COUNT'
  | 'INVALID_SEED'
  | 'INVALID_CURVE_STEPS'
  | 'INVALID_MAX_RUN_LENGTH'
  | 'EMPTY_CHAINS'
  | 'KINETIC_STALL';

/**
 * Typed validation error thrown when parameters violate physical or numeric bounds.
 */
export class EngineValidationError extends Error {
  public readonly code: EngineErrorCode;

  constructor(code: EngineErrorCode, message: string) {
    super(message);
    this.name = 'EngineValidationError';
    this.code = code;
  }
}

/**
 * Minimal kinetic inputs for terminal-model binary copolymerization.
 */
export interface KineticParams {
  /** Reactivity ratio r1 = k11 / k12 (>= 0). */
  r1: number;
  /** Reactivity ratio r2 = k22 / k21 (>= 0). */
  r2: number;
  /** Instantaneous mole fraction of monomer A in the feed (0 <= f1 <= 1). */
  f1: number;
}

/**
 * Input parameters for V1 constant-feed terminal-model binary copolymerization.
 */
export interface ConstantFeedParams extends KineticParams {
  /** Target degree of polymerization (chain length, integer >= 1). */
  chainLength: number;
  /** Number of independent chains to sample (integer >= 1). */
  chainCount: number;
  /** 32-bit unsigned integer seed for reproducible PRNG sampling and CSV export. */
  seed: number;
}

/**
 * Azeotropic composition descriptor (where F1 = f1).
 */
export type AzeotropeResult =
  | { type: 'none' }
  | { type: 'all' }
  | { type: 'point'; f1: number };

/**
 * Single point on the Mayo-Lewis instantaneous composition curve.
 */
export interface MayoLewisPoint {
  f1: number;
  F1: number;
  F2: number;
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
 * Single simulated copolymer chain.
 */
export interface ChainSample {
  id: number;
  sequence: Monomer[];
}

/**
 * Directed diad fractions (AA + AB + BA + BB = 1) plus undirected hetero-diad fraction.
 */
export interface DiadFractions {
  AA: number;
  AB: number;
  BA: number;
  BB: number;
  /** Undirected heterodiad fraction (AB + BA). */
  hetero: number;
}

/**
 * Triad fractions centered on A (normalized to sum to 1 when F1 > 0).
 */
export interface CenteredATriads {
  AAA: number;
  AAB_BAA: number;
  BAB: number;
}

/**
 * Triad fractions centered on B (normalized to sum to 1 when F2 > 0).
 */
export interface CenteredBTriads {
  BBB: number;
  BBA_ABB: number;
  ABA: number;
}

/**
 * All 8 directed triad fractions normalized over the full chain (sum = 1).
 */
export interface NormalizedTriads {
  AAA: number;
  AAB: number;
  BAA: number;
  BAB: number;
  BBB: number;
  BBA: number;
  ABB: number;
  ABA: number;
}

/**
 * Centered and chain-normalized triad summaries.
 */
export interface TriadFractions {
  centeredA: CenteredATriads | null;
  centeredB: CenteredBTriads | null;
  normalized: NormalizedTriads;
}

/**
 * Number-average and weight-average sequence (run) lengths.
 * Values are `null` when a monomer is absent and `Infinity` for an infinite homopolymer limit.
 */
export interface RunLengthSummary {
  numberAverageA: number | null;
  weightAverageA: number | null;
  numberAverageB: number | null;
  weightAverageB: number | null;
}

/**
 * Single bin in a monomer run-length distribution.
 */
export interface RunLengthBin {
  length: number;
  count: number;
  fraction: number;
}

/**
 * Empirical or analytical run-length histograms for both monomers.
 */
export interface RunLengthDistribution {
  A: RunLengthBin[];
  B: RunLengthBin[];
}

/**
 * Long-chain analytical statistics derived from Mayo-Lewis and first-order Markov equations.
 */
export interface AnalyticalStatistics {
  F1: number;
  F2: number;
  transitions: TransitionProbabilities;
  diads: DiadFractions;
  triads: TriadFractions;
  runLengths: RunLengthSummary;
  /** Harwood run number R (average number of runs per 100 monomer units). */
  harwoodRunNumber: number;
}

/**
 * Empirical sequence statistics counted from a finite ensemble of simulated chains.
 */
export interface EmpiricalStatistics {
  totalMonomers: number;
  chainCount: number;
  countA: number;
  countB: number;
  F1: number;
  F2: number;
  diadCount: number;
  diads: DiadFractions;
  triadCount: number;
  triads: TriadFractions;
  runCountA: number;
  runCountB: number;
  runLengths: RunLengthSummary;
  runLengthDistribution: RunLengthDistribution;
  /** Empirical Harwood run number R (total runs per 100 monomer units). */
  harwoodRunNumber: number;
}

/**
 * Complete output bundle for a V1 constant-feed simulation run.
 */
export interface SimulationResult {
  engineVersion: string;
  params: ConstantFeedParams;
  azeotrope: AzeotropeResult;
  analytical: AnalyticalStatistics;
  empirical: EmpiricalStatistics;
  chains: ChainSample[];
}
