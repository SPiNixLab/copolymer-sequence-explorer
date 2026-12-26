/**
 * Pure TypeScript scientific simulation engine for Copolymer Sequence Explorer.
 *
 * Phase 2 planned modules (zero React / DOM imports):
 * - `prng.ts`       Seeded PRNG (Mulberry32) for reproducible tests & CSV export
 * - `mayoLewis.ts`  Instantaneous composition (Mayo-Lewis), azeotrope & validation
 * - `markov.ts`     First-order Markov transitions & stochastic chain generator
 * - `statistics.ts` Triad/diad fractions, number-average run lengths, sequence histograms
 * - `export.ts`     Deterministic CSV / metadata serialization
 *
 * V2 planned module:
 * - `drift.ts`      Batch / semi-batch composition drift (Skeist / Meyer-Lowry)
 */

export const ENGINE_VERSION = '0.1.0-scaffold';

export type {
  ChainSample,
  ConstantFeedParams,
  Monomer,
  SeededRng,
  TransitionProbabilities,
} from './types';
