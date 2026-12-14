import { getGamificationRules } from '@/features/gamification/shared/api/gamificationRules';
import { useQuery } from '@tanstack/react-query';

import { useIsFocused } from '@react-navigation/native';
import { xpProgress } from '../utils/levelProgress';

// Both tabs stay mounted. Refresh on focus and derive progress from the same rule snapshot.
export function useGamificationRules(totalXp: number) {
  const focused = useIsFocused();
  const query = useQuery({
    queryKey: ['gamification-rules'],
    queryFn: getGamificationRules,
    enabled: focused,
    staleTime: 0,
  });
  return { query, rules: query.data, progress: query.data ? xpProgress(totalXp, query.data.xpPerLevel) : null, refetch: query.refetch };
}
