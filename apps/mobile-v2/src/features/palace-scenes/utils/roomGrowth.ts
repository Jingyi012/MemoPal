import type { MemoryItemReviewProgress } from '@/features/practice-attempts/types/practiceAttempt.types';

export function plantStage(item: MemoryItemReviewProgress) {
  if (item.needsRelearning) return 'sprout';
  if (item.remainingRecalls === 0) return 'flower';
  return item.completedStages > 1 ? 'bud' : 'sprout';
}

export function roomGrowth(items: readonly MemoryItemReviewProgress[], ids: readonly string[]) {
  const placed = new Set(ids);
  const words = items.filter(item => placed.has(item.memoryItemId));
  const due = words.filter(item => item.isDue);
  return {
    byId: new Map(words.map(item => [item.memoryItemId, item])),
    focus: (due.find(item => item.needsRelearning) ?? due[0] ??
      words.find(item => item.needsRelearning) ?? words.find(item => item.remainingRecalls > 0))?.memoryItemId,
  };
}

/** One plant per stage, regardless of lesson size. */
export function gardenPreview(items: readonly MemoryItemReviewProgress[]) {
  const groups: Record<ReturnType<typeof plantStage>, MemoryItemReviewProgress[]> = {
    flower: [], bud: [], sprout: [],
  };
  for (const item of items) groups[plantStage(item)].push(item);
  return {
    title: !items.length ? null : groups.flower.length === items.length ? 'fullBloom'
      : groups.flower.length ? 'firstBloom' : groups.bud.length ? 'gardener' : 'planter',
    groups: (['sprout', 'bud', 'flower'] as const).flatMap(stage => {
      const members = groups[stage];
      return members.length ? [{ stage, count: members.length, item: members[0] }] : [];
    }),
  };
}
