import { dailyPracticeGoal } from '../utils/educationHomeCourse';
import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { useUserState } from '@/contexts/UserStateContext';
import { usePracticeStats } from '@/features/practice-attempts';

export function useDailyGoalProgress() {
  const { userState } = useUserState();
  const stats = usePracticeStats();
  const { refetch } = stats;
  useFocusEffect(useCallback(() => { void refetch({ cancelRefetch: false }); }, [refetch]));
  const goal = userState.preferences.dailyMemoryGoal ?? 1;
  return { stats, ...dailyPracticeGoal(stats.data?.weeklyActivity, goal, new Date()) };
}
