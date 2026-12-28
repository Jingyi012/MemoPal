import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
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
  const summary = due.data && upcoming.data ? summarizeScheduledReviews(due.data, upcoming.data) : undefined;
  return { due, upcoming, summary };
}
