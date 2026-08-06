import { describe, expect, it } from 'vitest';
import { findMilestoneAges } from './milestones';

describe('findMilestoneAges', () => {
  it('finds the first age at which each target is reached', () => {
    const values = [100, 200, 500, 1000, 2000];
    const ages = [30, 31, 32, 33, 34];
    expect(findMilestoneAges(values, ages, [200, 1000, 5000])).toEqual([31, 33, null]);
  });

  it('returns the starting age when already reached', () => {
    expect(findMilestoneAges([5_000_000], [40], [1_000_000])).toEqual([40]);
  });

  it('returns null when a target is never reached', () => {
    expect(findMilestoneAges([100], [40], [1_000_000])).toEqual([null]);
  });
});
