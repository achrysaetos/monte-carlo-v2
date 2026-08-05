import { describe, expect, it } from 'vitest';
import { toUnit } from './convert';

describe('toUnit', () => {
  it('converts nominal values to real by dividing inflation factors', () => {
    expect(toUnit([100, 110, 121], [1, 1.1, 1.21], 'real')).toEqual([100, 100, 100]);
  });

  it('returns a copy for nominal display', () => {
    const v = [1, 2, 3];
    const out = toUnit(v, [1, 1, 1], 'nominal');
    expect(out).toEqual(v);
    expect(out).not.toBe(v);
  });
});