import type { DueMemoryReview } from '../types/practiceAttempt.types';

const weekMs = 7 * 24 * 60 * 60 * 1000;

export function summarizeScheduledReviews(
  due: readonly DueMemoryReview[],
  upcoming: readonly DueMemoryReview[],
  now = Date.now(),
) {
  // Separate reads may both contain an item that crossed the due boundary.
  const latest = new Map<string, DueMemoryReview>();
  for (const item of [...due, ...upcoming]) {
    const existing = latest.get(item.memoryItemId);
    if (!existing || Date.parse(item.updatedAt) > Date.parse(existing.updatedAt)) {
      latest.set(item.memoryItemId, item);
    }
  }
  const scheduled = [...latest.values()];
  return {
    weak: scheduled.filter(item => item.intervalDays === 0),
    recentlyRecalled: scheduled.filter(item => {
      const updated = Date.parse(item.updatedAt);
      return item.lastResultCorrect && updated >= now - weekMs && updated <= now;
    }).length,
  };
}
