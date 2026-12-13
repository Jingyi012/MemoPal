import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthProvider';
import { getPersonalWordCursor, savePersonalWordCursor } from '../api/personalStudy.api';
import { createPersonalWordCursorWriter, type PersonalWordPosition, type PersonalWordSyncStatus } from '../utils/personalWordCursorWriter';

export function usePersonalWordCursor(courseId: string, enabled: boolean, onSynced: () => void) {
  const { user } = useAuth();
  const client = useQueryClient();
  const identity = `${user?.id ?? ''}:${courseId}`;
  const writer = useRef<ReturnType<typeof createPersonalWordCursorWriter> | null>(null);
  const initialized = useRef('');
  const onSyncedRef = useRef(onSynced);
  onSyncedRef.current = onSynced;
  const [readyIdentity, setReadyIdentity] = useState('');
  const [status, setStatus] = useState<PersonalWordSyncStatus>('idle');
  const queryKey = useMemo(() => ['education', 'personal', user?.id ?? '', 'word-cursor', courseId] as const, [user?.id, courseId]);
  const query = useQuery({
    queryKey,
    queryFn: () => getPersonalWordCursor(courseId),
    enabled: enabled && !!user?.id && !!courseId,
    staleTime: 0, gcTime: 0, retry: false, refetchOnMount: 'always', refetchOnWindowFocus: false, refetchOnReconnect: false,
  });
  useEffect(() => () => { writer.current?.dispose(); writer.current = null; initialized.current = ''; }, [identity]);
  useEffect(() => {
    if (!enabled || !user?.id || !courseId || query.isFetching || (!query.isSuccess && !query.isError)) return;
    if (initialized.current === identity) return;
    initialized.current = identity;
    setStatus('idle');
    if (query.isSuccess) writer.current = createPersonalWordCursorWriter(query.data?.version ?? 0,
      async input => {
        const saved = await savePersonalWordCursor(courseId, input);
        client.setQueryData(queryKey, saved);
        return saved;
      }, next => { setStatus(next); if (next === 'idle') onSyncedRef.current(); });
    setReadyIdentity(identity);
  }, [client, courseId, enabled, identity, query.data, query.isError, query.isFetching, query.isSuccess, queryKey, user?.id]);
  const ready = !enabled || readyIdentity === identity;
  return { ready, paused: enabled && query.isPaused, cursor: query.isSuccess ? query.data : undefined, loadError: enabled && ready && query.isError,
    status, update: (position: PersonalWordPosition) => writer.current?.update(position), retry: () => writer.current?.retry() };
}
