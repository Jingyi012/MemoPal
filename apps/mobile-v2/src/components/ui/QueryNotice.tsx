import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { useTranslation } from '@/core/i18n/useTranslation';
import { queryNotice, type LoadSource } from '@/core/network/queryNotice';
import { MemoStatus } from './MemoPage';

const subscribe = (notify: () => void) => onlineManager.subscribe(notify);
const online = () => onlineManager.isOnline();

export function useOnline() { return useSyncExternalStore(subscribe, online, online); }

export function QueryNotice({ sources, loading, error }: {
  sources: readonly LoadSource[]; loading?: string; error?: string;
}) {
  const { t } = useTranslation('network');
  const state = queryNotice(sources, useOnline());
  if (state === 'none') return null;
  if (state === 'unavailable') return <MemoStatus message={t('notSaved')} />;
  if (state === 'loading') return <MemoStatus loading message={loading ?? t('loading')} />;
  const failed = sources.filter(item => item.isError);
  const stale = failed.every(item => item.data !== undefined);
  return <MemoStatus message={stale ? t('lastUpdate') : error ?? t('loadError')}
    retry={() => void Promise.allSettled(failed.map(item => item.refetch()))} />;
}
