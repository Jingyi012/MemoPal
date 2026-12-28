import api from '@/core/api/apiClient';
import type { GeneralResponse } from '@/core/types/general';

export async function fetchRoomCue(word: string, place: string, locale: string, signal: AbortSignal) {
  const response = await api.post<GeneralResponse<{ story: string | null }>>(
    '/v1/palace-associations/cue', { word, place, locale }, { signal, timeout: 5500 });
  return response.data.success ? response.data.data?.story : null;
}
