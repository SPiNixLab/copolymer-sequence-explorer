import { describe, expect, it } from 'vitest';
import { ENGINE_VERSION } from './index';

describe('engine scaffold', () => {
  it('exports the engine version without browser or React dependencies', () => {
    expect(ENGINE_VERSION).toBe('0.1.0-scaffold');
  });
});
