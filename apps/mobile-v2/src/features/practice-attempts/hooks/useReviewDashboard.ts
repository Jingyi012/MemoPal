import { useFocusEffect } from 'expo-router';
import { useCallback, useReducer } from 'react';
import { summarizeScheduledReviews } from '../utils/reviewDashboard';
import { useDueMemoryReviews, useUpcomingMemoryReviews } from './usePracticeAttempts';

export function useReviewDashboard() {
  const due = useDueMemoryReviews();
  const upcoming = useUpcomingMemoryReviews();
  const { refetch: refreshDue } = due;
  const { refetch: refreshUpcoming } = upcoming;
  const refresh = useCallback(() => {
    void Promise.allSettled([refreshDue(), refreshUpcoming()]);
  }, [refreshDue, refreshUpcoming]);
  useFocusEffect(refresh);
  // React Query can retain the same rows after refetch. Recompute locally when
  // the device clock catches up with a slightly newer server timestamp.
  const [, tick] = useReducer((value: number) => value + 1, 0);
  useFocusEffect(useCallback(() => {
    const now = Date.now();
    const wait = [...(due.data ?? []), ...(upcoming.data ?? [])].reduce((max, item) => {
      const delay = Date.parse(item.updatedAt) - now;
      return delay > max && delay <= 60000 ? delay : max;
    }, 0);
    tick();
    if (!wait) return;
    const timer = setTimeout(tick, wait + 100);
    return () => clearTimeout(timer);
  }, [due.data, upcoming.data]));
  const summary = due.data && upcoming.data ? summarizeScheduledReviews(due.data, upcoming.data) : undefined;
  return { due, upcoming, summary, refresh };
}
