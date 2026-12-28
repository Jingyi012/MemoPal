import type { DueMemoryReview } from '../types/practiceAttempt.types';

/** Presentation only: the server still decides whether an item is due. */
export function isReviewOverdue(
  review: Pick<DueMemoryReview, 'dueAt' | 'intervalDays' | 'lastResultCorrect'>,
  now = new Date(),
) {
  const due = new Date(review.dueAt);
  if (review.intervalDays === 0 && !review.lastResultCorrect) return due.getTime() < now.getTime();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return due.getTime() < startOfToday.getTime();
}

export function formatReviewTime(value: string, zh: boolean) {
  const date = new Date(value);
  const pad = (number: number) => String(number).padStart(2, '0');
  return zh ? `${date.getMonth() + 1}月${date.getDate()}日 ${pad(date.getHours())}:${pad(date.getMinutes())}`
    : date.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}
