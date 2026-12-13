import type { PracticeActivity, PracticeActivityKind } from '@/features/practice-attempts/types/practiceAttempt.types';

export const activityKinds = ['lesson', 'review', 'practice'] as const;
export const emptyActivityCounts: Readonly<Record<PracticeActivityKind, number>> = { lesson: 0, review: 0, practice: 0 };

export function localDayKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

export function activityCountsByDay(activity: readonly PracticeActivity[]) {
  const byDay = new Map<string, Record<PracticeActivityKind, number>>();
  for (const event of activity) {
    const completedAt = new Date(event.completedAt);
    if (!Number.isFinite(completedAt.getTime())) continue;
    const key = localDayKey(completedAt);
    const counts = byDay.get(key) ?? { ...emptyActivityCounts };
    const kind = event.kind === 'lesson' || event.kind === 'review' ? event.kind : 'practice';
    counts[kind] += 1;
    byDay.set(key, counts);
  }
  return byDay;
}

export function calendarWeeks(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  return Array.from({ length: Math.ceil((offset + days) / 7) }, (_, week) =>
    Array.from({ length: 7 }, (_, column) => {
      const day = week * 7 + column - offset + 1;
      return day >= 1 && day <= days ? day : null;
    }));
}
