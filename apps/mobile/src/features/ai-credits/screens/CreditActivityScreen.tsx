import { MemoLoading } from '@/components/ui/MemoLoading';
import { creditHistory } from '../utils/creditHistory';
import { useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthProvider';
import { useTranslation } from '@/core/i18n/useTranslation';
import { MemoTabs } from '@/components/ui/MemoTabs';
import { MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { QueryNotice, useOnline } from '@/components/ui/QueryNotice';
import { AppText as Text } from '@/components/ui/AppText';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { aiCreditsApi } from '../api/aiCredits.api';
import { useRewardLabels } from '../components/CreditGoals';
import { useAiGenerations } from '../hooks/useAiCredits';

export default function CreditActivityScreen() {
  const { user } = useAuth();
  const { t, language } = useTranslation('numberPeg');
  const { styles } = useStyles();
  const router = useRouter();
  const online = useOnline();
  const [tab, setTab] = useState<'history' | 'jobs'>('history');
  const ledger = tab === 'history';
  const generations = useAiGenerations(!ledger);
  const locale = language === 'zh' ? 'zh-CN' : 'en-MY';
  const date = (value: string) => new Date(value).toLocaleString(locale, {
    month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
  const history = useInfiniteQuery({
    queryKey: ['ai-credits', user?.id, 'history', 'pages'],
    queryFn: ({ pageParam }) => aiCreditsApi.history(pageParam),
    initialPageParam: 0,
    getNextPageParam: (page, _pages, skip) => page.length === 50 ? skip + 50 : undefined,
    enabled: Boolean(user) && ledger,
    staleTime: 0,
  });
  const historyEntries = creditHistory(history.data?.pages.flat() ?? []);
  const entryLabels: Record<string, string> = {
    ...useRewardLabels(),
    grant: t('aiCreditsEntryGrant'),
    'referral-reward': t('aiCreditsEntryReferral'),
    'leaderboard-reward': t('aiCreditsEntryLeaderboard'),
    achievement: t('walletBadgeReward'),
    charge: t('aiCreditsEntryCharge'),
    expire: t('aiCreditsEntryExpire'),
    refund: t('aiCreditsRefund'),
  };
  const generationStates: Record<string, string> = {
    reserved: t('aiCreditsStateReserved'),
    processing: t('aiCreditsStateProcessing'),
    completed: t('aiCreditsStateCompleted'),
    failed: t('aiCreditsStateFailed'),
  };
  const generationLabels: Record<string, string> = {
    'education-course-text': t('walletCourse'),
    'number-peg-story': t('aiCreditsGenerationPegStory'),
    'number-peg-text': t('aiCreditsGenerationPegStory'),
    'palace-text': t('aiCreditsGenerationPalaceText'),
    'number-peg-image': t('aiCreditsGenerationIllustration'),
  };
  const active = ledger ? history : generations;
  const rows = ledger
    ? historyEntries
      .map(entry => ({
        id: entry.id,
        title: entry.count > 1 ? t('walletBadgeReward') + ' × ' + entry.count
          : entryLabels[entry.kind] ?? t('walletAdjustment'),
        detail: entry.count > 1 ? new Date(entry.createdAt).toLocaleDateString(locale) : date(entry.createdAt),
        amount: entry.amount.toLocaleString(locale, { signDisplay: 'always' }), positive: entry.amount > 0,
      }))
    : (generations.data ?? []).map(job => ({
      id: job.id, title: generationLabels[job.kind] ?? t('aiCreditsUnknownGeneration'),
      detail: date(job.createdAt) + ' · ' + (generationStates[job.status] ?? job.status),
      amount: job.charged ? '−' + job.charged.toLocaleString(locale) : job.status === 'completed' ? t('walletFree') : '—', positive: false,
    }));

  return <MemoPage title={t('walletActivity')} onBack={() => router.back()}
    paging={ledger && online && history.hasNextPage && !history.isFetching && !history.isError
      ? { cursor: history.data?.pages.length ?? 0, next: () => void history.fetchNextPage() } : undefined}
    refreshControl={<RefreshControl enabled={online} refreshing={ledger && history.isRefetching}
      onRefresh={() => void active.refetch()} />}>
    <MemoTabs labels={{ history: t('aiCreditsHistory'), jobs: t('aiCreditsRecentGenerations') }}
      selected={tab} onChange={setTab} />
    <QueryNotice sources={[active]} />
    {rows.length > 0 && <View style={styles.list}>
      {rows.map((row, index) => <View key={row.id} style={[styles.row, index > 0 && styles.divider]}>
        <View style={styles.copy}>
          <Text style={styles.title}>{row.title}</Text>
          <Text style={styles.date}>{row.detail}</Text>
        </View>
        <Text style={[styles.title, row.positive && styles.earned]}>{row.amount}</Text>
      </View>)}
    </View>}
    {active.isSuccess && !rows.length && !(ledger && history.hasNextPage) &&
      <MemoStatus illustrated message={t(ledger ? 'aiCreditsNoHistory' : 'aiCreditsNoGenerations')} />}
    {ledger && history.isFetchingNextPage && <MemoLoading compact message={t('aiCreditsLoading')} />}
  </MemoPage>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  list: { backgroundColor: theme.paper, borderRadius: appRadii.card, paddingHorizontal: appSpacing.lg },
  row: { flexDirection: 'row', gap: appSpacing.md, alignItems: 'center', paddingVertical: appSpacing.md },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.line },
  copy: { flex: 1, gap: appSpacing.xs },
  title: { ...appTextStyles.menuTitle, color: theme.ink },
  date: { ...appTextStyles.figmaCaption, color: theme.inkSoft },
  earned: { color: theme.violetDeep },
}));
