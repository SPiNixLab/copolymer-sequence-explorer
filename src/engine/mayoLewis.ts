import { validateSeed } from './prng';
import {
  EngineValidationError,
  type AzeotropeResult,
  type ConstantFeedParams,
  type KineticParams,
  type MayoLewisPoint,
} from './types';

/**
 * Validates that monomer reactivity ratios r1 and r2 are finite and non-negative.
 */
export function validateReactivityRatios(r1: number, r2: number): void {
  if (!Number.isFinite(r1) || r1 < 0) {
    throw new EngineValidationError(
      'INVALID_REACTIVITY_RATIO',
      `Reactivity ratio r1 must be a finite number >= 0, received ${r1}.`,
    );
  }
  if (!Number.isFinite(r2) || r2 < 0) {
    throw new EngineValidationError(
      'INVALID_REACTIVITY_RATIO',
      `Reactivity ratio r2 must be a finite number >= 0, received ${r2}.`,
    );
  }
}

/**
 * Validates terminal-model kinetic parameters and rejects degenerate kinetic stalls.
 *
 * A kinetic stall occurs when the only available monomer cannot homopropagate:
 * - r1 = 0 with pure A feed (f1 = 1)
 * - r2 = 0 with pure B feed (f1 = 0)
 */
export function validateKineticParams(params: KineticParams): void {
  const { r1, r2, f1 } = params;
  validateReactivityRatios(r1, r2);

  if (!Number.isFinite(f1) || f1 < 0 || f1 > 1) {
    throw new EngineValidationError(
      'INVALID_FEED_FRACTION',
      `Feed mole fraction f1 must be a finite number in [0, 1], received ${f1}.`,
    );
  }

  if (r1 === 0 && f1 === 1) {
    throw new EngineValidationError(
      'KINETIC_STALL',
      'Kinetic stall: pure A feed (f1 = 1) cannot propagate when r1 = 0 (k11 = 0).',
    );
  }

  if (r2 === 0 && f1 === 0) {
    throw new EngineValidationError(
      'KINETIC_STALL',
      'Kinetic stall: pure B feed (f1 = 0) cannot propagate when r2 = 0 (k22 = 0).',
    );
  }
}

/**
 * Validates all input parameters for a V1 constant-feed simulation run.
 */
export function validateConstantFeedParams(params: ConstantFeedParams): void {
  validateKineticParams(params);

  if (!Number.isInteger(params.chainLength) || params.chainLength < 1) {
    throw new EngineValidationError(
      'INVALID_CHAIN_LENGTH',
      `Chain length must be an integer >= 1, received ${params.chainLength}.`,
    );
  }

  if (!Number.isInteger(params.chainCount) || params.chainCount < 1) {
    throw new EngineValidationError(
      'INVALID_CHAIN_COUNT',
      `Chain count must be an integer >= 1, received ${params.chainCount}.`,
    );
  }

  validateSeed(params.seed);
}

/**
 * Computes the instantaneous copolymer mole fraction F1 of monomer A
 * from the Mayo-Lewis equation:
 *
 *   F1 = (r1 * f1^2 + f1 * f2) / (r1 * f1^2 + 2 * f1 * f2 + r2 * f2^2)
 */
export function mayoLewisF1(r1: number, r2: number, f1: number): number {
  validateKineticParams({ r1, r2, f1 });

  if (f1 === 0) {
    return 0;
  }
  if (f1 === 1) {
    return 1;
  }

  const f2 = 1 - f1;
  const f1f2 = f1 * f2;
  const r1f1sq = r1 * f1 * f1;
  const r2f2sq = r2 * f2 * f2;

  const numerator = r1f1sq + f1f2;
  const denominator = r1f1sq + 2 * f1f2 + r2f2sq;
  return numerator / denominator;
}

/**
 * Finds the azeotropic feed composition where F1 = f1 for 0 < f1 < 1.
 *
 * - r1 = 1 and r2 = 1 -> every feed composition is azeotropic (`type: 'all'`)
 * - (r1 < 1 && r2 < 1) or (r1 > 1 && r2 > 1) -> unique interior azeotrope (`type: 'point'`)
 * - Otherwise -> no interior azeotrope (`type: 'none'`)
 */
export function findAzeotrope(r1: number, r2: number): AzeotropeResult {
  validateReactivityRatios(r1, r2);

  if (r1 === 1 && r2 === 1) {
    return { type: 'all' };
  }

  if ((r1 < 1 && r2 < 1) || (r1 > 1 && r2 > 1)) {
    return {
      type: 'point',
      f1: (1 - r2) / (2 - r1 - r2),
    };
  }

  return { type: 'none' };
}

/**
 * Samples the Mayo-Lewis composition curve across f1 in [0, 1] using `steps` intervals.
 * Degenerate stalled endpoints (r2 = 0 at f1 = 0, or r1 = 0 at f1 = 1) are omitted
 * because F1 exhibits a jump discontinuity to 0.5 as those boundaries are approached.
 */
export function sampleMayoLewisCurve(
  r1: number,
  r2: number,
  steps = 100,
): MayoLewisPoint[] {
  validateReactivityRatios(r1, r2);

  if (!Number.isInteger(steps) || steps < 2) {
    throw new EngineValidationError(
      'INVALID_CURVE_STEPS',
      `Curve steps must be an integer >= 2, received ${steps}.`,
    );
  }

  const points: MayoLewisPoint[] = [];

  for (let i = 0; i <= steps; i++) {
    const f1 = i === 0 ? 0 : i === steps ? 1 : i / steps;

    if ((r2 === 0 && f1 === 0) || (r1 === 0 && f1 === 1)) {
      continue;
    }

    const F1 = mayoLewisF1(r1, r2, f1);
    points.push({ f1, F1, F2: 1 - F1 });
  }

  return points;
}
