import { QueryNotice, useOnline } from '@/components/ui/QueryNotice';
import { MemoButton, MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { ConfirmModal } from '@/components/ConfirmModal';
import { useAuth } from '@/contexts/AuthProvider';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { RefreshControl } from 'react-native';
import { useCommunityLeaderboard, useCommunityLeaderboardPreference, useLeaderboardCatalog } from '../hooks/useCommunityLeaderboard';
import { WeeklyBoard } from '../components/WeeklyBoard';

export default function CommunityLeaderboardScreen() {
  const { t } = useTranslation('library');
  const { t: authText } = useTranslation('auth');
  const router = useRouter();
  const auth = useAuth();
  const catalog = useLeaderboardCatalog();
  const enabled = catalog.data?.boards.some(board => board.enabled && board.id === 'community-weekly' && board.kind === 'community-weekly-recall') ?? false;
  const board = useCommunityLeaderboard(enabled);
  const preference = useCommunityLeaderboardPreference();
  const [decision, setDecision] = useState<'join' | 'leave'>();
  const data = board.data;
  const joining = decision === 'join';
  const refresh = () => {
    void catalog.refetch();
    if (enabled) void board.refetch();
  };
  const rewards = data?.board.rewards;
  const joinDescription = rewards?.enabled
    ? t('leaderboardJoinBody', { days: rewards.minimumActiveDays, expiryDays: rewards.expiryDays })
    : t('leaderboardJoinBodyNoRewards');
  const connected = useOnline();
  return <MemoPage title={t('leaderboardTitle')} eyebrow={t('leaderboardThisWeek')}
    refreshControl={auth.user ? <RefreshControl refreshing={catalog.isRefetching || board.isRefetching} onRefresh={refresh} /> : undefined}
    onBack={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/achievements')}>
    {auth.user && <QueryNotice sources={enabled ? [catalog, board] : [catalog]} loading={t('leaderboardLoading')} error={t('leaderboardUnavailable')} />}
    {auth.isLoading
      ? <MemoStatus loading message={t('leaderboardLoading')} />
      : !auth.user ? <>
        <MemoStatus message={t('leaderboardSignInBody')} />
        <MemoButton label={authText('signIn')} onPress={() => router.push({ pathname: '/login', params: { returnTo: '/community/leaderboard' } })} />
      </> : !catalog.data || (enabled && !data) ? null
      : !enabled || !data ? <MemoStatus message={t('leaderboardCatalogEmptyDescription')} />
      : <>
        {preference.isError ? <MemoStatus message={t('leaderboardPreferenceError')} /> : null}
        <WeeklyBoard key={data.weekStartsAtUtc} data={data} updatedAt={board.dataUpdatedAt} stale={board.isError}
          busy={preference.isPending} onParticipation={() => setDecision(data.optedIn ? 'leave' : 'join')} />
        <ConfirmModal visible={!!decision} title={t(joining ? 'leaderboardJoinTitle' : 'leaderboardLeaveTitle')}
          description={joining ? joinDescription : t('leaderboardLeaveBody')}
          confirmText={t(joining ? 'leaderboardJoin' : 'leaderboardLeave')} cancelText={t('cancel')}
          isLoading={preference.isPending} onCancel={() => setDecision(undefined)}
          onConfirm={() => {
            if (connected && decision && !preference.isPending && joining !== data.optedIn)
              preference.mutate(joining, { onSettled: () => setDecision(undefined) });
            else setDecision(undefined);
          }} />
      </>}
  </MemoPage>;
}
