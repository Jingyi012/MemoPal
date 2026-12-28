import { useQuery } from '@tanstack/react-query';
import api from '@/core/api/apiClient';
import type { GeneralResponse } from '@/core/types/general';
import { defaultTrialRules, isTrialRules, type TrialRules } from '../../../../../../shared/learning/trialRules.ts';

export function useTrialRules() {
  const query = useQuery({
    queryKey: ['onboarding', 'trial-rules'],
    queryFn: async () => {
      const { data } = await api.get<GeneralResponse<TrialRules | null>>('/system-settings/trial-rules', { timeout: 2500 });
      return data.success && isTrialRules(data.data) ? data.data : defaultTrialRules;
    },
    retry: false,
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
  // Keep the first lesson playable without a connection.
  return query.isLoading ? null : query.data ?? defaultTrialRules;
}
