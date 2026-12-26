import { EngineValidationError, type SeededRng } from './types';

export const MAX_UINT32_SEED = 0xffffffff;

/**
 * Validates that a PRNG seed is a finite unsigned 32-bit integer.
 */
export function validateSeed(seed: number): void {
  if (!Number.isInteger(seed) || seed < 0 || seed > MAX_UINT32_SEED) {
    throw new EngineValidationError(
      'INVALID_SEED',
      `Seed must be an integer in [0, ${MAX_UINT32_SEED}], received ${seed}.`,
    );
  }
}

/**
 * Creates a deterministic Mulberry32 pseudo-random number generator
 * returning floating-point numbers uniformly distributed in [0, 1).
 */
export function createMulberry32(seed: number): SeededRng {
  validateSeed(seed);
  let state = seed >>> 0;

  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
