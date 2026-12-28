import { useQuery } from '@tanstack/react-query';
import api from '@/core/api/apiClient';
import type { GeneralResponse } from '@/core/types/general';
import { defaultSpeechRules, type SpeechRules } from '../../../../../../shared/learning/speechRules.ts';

export function useSpeechRules() {
  const { data } = useQuery({
    queryKey: ['speech-rules'],
    queryFn: async () => {
      const response = await api.get<GeneralResponse<SpeechRules>>('/system-settings/speech-rules', { timeout: 3000 });
      const rules = response.data.data;
      return rules && Array.isArray(rules.languages) ? rules : defaultSpeechRules;
    },
    retry: false,
    staleTime: 30000,
  });
  return data ?? defaultSpeechRules;
}
