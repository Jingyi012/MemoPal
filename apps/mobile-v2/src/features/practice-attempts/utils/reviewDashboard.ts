import type { DueMemoryReview } from '../types/practiceAttempt.types';

export function summarizeScheduledReviews(
  due: readonly DueMemoryReview[],
  upcoming: readonly DueMemoryReview[],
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
  };
}
