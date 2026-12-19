import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthProvider';
import { parseLearningActivity, updateLearningActivity, type LearningActivity } from '../utils/learningActivity';

const queues = new Map<string, Promise<unknown>>();
export function useLearningActivity({ reviewing = false }: { reviewing?: boolean } = {}) {
  const { user } = useAuth(); const client = useQueryClient();
  const userId = user?.id ?? '';
  // Read the latest device cursor instead of hydrating a second copy from the query snapshot.
  const key = ['learning-activity', 'device', userId] as const;
  const storageKey = `memopal:learning-activity:${userId}`;
  const query = useQuery({ networkMode: 'always', queryKey: key, queryFn: async () => parseLearningActivity(await AsyncStorage.getItem(storageKey)), enabled: !!userId, staleTime: Infinity });
  const mutation = useMutation({
    networkMode: 'always',
    mutationFn: async (item: Omit<LearningActivity, 'updatedAt'>) => {
      // Review has its own progress. Preserve the learner’s place in the course
      // while still acknowledging a pending sync from an earlier study session.
      if (!userId || (reviewing && item.syncPending !== false)) return;
      const operation = (queues.get(storageKey) ?? Promise.resolve()).catch(() => {}).then(async () => {
        const rows = parseLearningActivity(await AsyncStorage.getItem(storageKey));
        const updated = updateLearningActivity(rows, item, new Date().toISOString());
        await AsyncStorage.setItem(storageKey, JSON.stringify(updated)); client.setQueryData(key, updated);
      });
      queues.set(storageKey, operation);
      try { await operation; } finally { if (queues.get(storageKey) === operation) queues.delete(storageKey); }
    },
  });
  return { ...query, touch: mutation.mutate, touchAsync: mutation.mutateAsync, saveError: mutation.isError };
}
