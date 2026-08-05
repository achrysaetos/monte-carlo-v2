import { describe, expect, it } from 'vitest';
import { createGaussian, mulberry32 } from './rng';

describe('mulberry32', () => {
  it('is deterministic for the same seed', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const seqA = Array.from({ length: 10 }, () => a());
    const seqB = Array.from({ length: 10 }, () => b());
    expect(seqA).toEqual(seqB);
  });

  it('produces values in [0, 1)', () => {
    const r = mulberry32(1);
    for (let i = 0; i < 1000; i++) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('differs for different seeds', () => {
    const a = mulberry32(42);
    const b = mulberry32(43);
    expect(a()).not.toBe(b());
  });
});

describe('createGaussian', () => {
  it('is deterministic', () => {
    const g1 = createGaussian(7);
    const g2 = createGaussian(7);
    expect(Array.from({ length: 50 }, () => g1())).toEqual(
      Array.from({ length: 50 }, () => g2()),
    );
  });

  it('draws values with mean ~0 and stddev ~1', () => {
    const g = createGaussian(1234);
    const n = 50_000;
    const draws = Array.from({ length: n }, () => g());
    const mean = draws.reduce((a, b) => a + b, 0) / n;
    const variance = draws.reduce((a, b) => a + (b - mean) ** 2, 0) / n;
    expect(Math.abs(mean)).toBeLessThan(0.02);
    expect(Math.abs(Math.sqrt(variance) - 1)).toBeLessThan(0.05);
  });
});
