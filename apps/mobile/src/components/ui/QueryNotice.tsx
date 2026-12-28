import { onlineManager } from '@tanstack/react-query';
import { View } from 'react-native';
import { appSpacing } from '@/theme/designSystem';
import { useSyncExternalStore } from 'react';
import { useTranslation } from '@/core/i18n/useTranslation';
import { queryNotice, type LoadSource } from '@/core/network/queryNotice';
import { MemoStatus } from './MemoPage';

const subscribe = (notify: () => void) => onlineManager.subscribe(notify);
const online = () => onlineManager.isOnline();

export function useOnline() { return useSyncExternalStore(subscribe, online, online); }

export function QueryNotice({ sources, loading, error, inset, requireFresh }: {
  sources: readonly LoadSource[]; loading?: string; error?: string; inset?: boolean; requireFresh?: boolean;
}) {
  const { t } = useTranslation('network');
  const state = queryNotice(sources, useOnline(), requireFresh);
  if (state === 'none') return null;
  const notice = state === 'unavailable' ? <MemoStatus illustrated message={t('notSaved')} />
    : state === 'loading' ? <MemoStatus loading message={loading ?? t('loading')} />
    : <Failure requireFresh={requireFresh} sources={sources} error={error} />;
  return inset ? <View style={{ padding: appSpacing.lg }}>{notice}</View> : notice;
}

function Failure({ sources, error, requireFresh }: { requireFresh?: boolean; sources: readonly LoadSource[]; error?: string }) {
  const { t } = useTranslation('network');
  const failed = sources.filter(item => item.isError);
  const stale = !requireFresh && failed.every(item => item.data !== undefined);
  return <MemoStatus illustrated={!stale} message={stale ? t('lastUpdate') : error ?? t('loadError')}
    retry={() => void Promise.allSettled(failed.map(item => item.isFetchNextPageError && item.fetchNextPage ? item.fetchNextPage() : item.refetch()))} />;
}
