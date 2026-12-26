/**
 * Pure TypeScript scientific simulation engine for Copolymer Sequence Explorer.
 * Zero React, DOM, or Math.random() dependencies are allowed in `src/engine/`.
 *
 * V1 modules:
 * - `types.ts`      Shared pure-TS contracts and `EngineValidationError`
 * - `prng.ts`       Seeded Mulberry32 PRNG for reproducible sampling & CSV export
 * - `mayoLewis.ts`  Domain validation, Mayo-Lewis F1(f1), curve sampling & azeotrope
 * - `markov.ts`     First-order Markov transitions & stochastic chain generator
 * - `statistics.ts` Diads, triads, run-length distributions, Harwood R & runner
 * - `export.ts`     Deterministic CSV + parameter/seed metadata serialization
 *
 * V2 planned module:
 * - `drift.ts`      Batch / semi-batch composition drift (Skeist / Meyer-Lowry)
 */

export { exportSimulationCsv } from './export';
export {
  computeStationaryDistribution,
  computeTransitionProbabilities,
  generateChain,
  generateChains,
} from './markov';
export {
  findAzeotrope,
  mayoLewisF1,
  sampleMayoLewisCurve,
  validateConstantFeedParams,
  validateKineticParams,
  validateReactivityRatios,
} from './mayoLewis';
export { MAX_UINT32_SEED, createMulberry32, validateSeed } from './prng';
export {
  analyticalRunLengthDistribution,
  computeAnalyticalStatistics,
  computeEmpiricalStatistics,
  runSimulation,
} from './statistics';
export {
  ENGINE_VERSION,
  EngineValidationError,
  type AnalyticalStatistics,
  type AzeotropeResult,
  type CenteredATriads,
  type CenteredBTriads,
  type ChainSample,
  type ConstantFeedParams,
  type DiadFractions,
  type EmpiricalStatistics,
  type EngineErrorCode,
  type KineticParams,
  type MayoLewisPoint,
  type Monomer,
  type NormalizedTriads,
  type RunLengthBin,
  type RunLengthDistribution,
  type RunLengthSummary,
  type SeededRng,
  type SimulationResult,
  type TransitionProbabilities,
} from './types';
