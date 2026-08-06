export const MILESTONE_TARGETS = [1_000_000, 2_000_000, 5_000_000, 10_000_000] as const;

export function findMilestoneAges(
  values: number[],
  ages: number[],
  targets: readonly number[],
): (number | null)[] {
  return targets.map((target) => {
    const index = values.findIndex((v) => v >= target);
    return index === -1 ? null : (ages[index] ?? null);
  });
}
