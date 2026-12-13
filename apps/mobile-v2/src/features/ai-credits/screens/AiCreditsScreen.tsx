import { AppText as Text } from '@/components/ui/AppText';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { useEffect, useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { History, Plus, Sparkles, WalletCards } from '@/core/icons';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthProvider';
import { useTranslation } from '@/core/i18n/useTranslation';
import { CommonHeader } from '@/components/CommonHeader';
import AnimatedPressable from '@/components/AnimatedPressable';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { typography } from '@/theme/typography';
import { useAiCredits, useAiGenerations } from '../hooks/useAiCredits';
import { aiCreditsApi, type AiCreditEntry } from '../api/aiCredits.api';
import { AiCreditToken } from '../components/AiCreditToken';
import { useNetworkStatus } from '@/core/hooks/useNetworkStatus';

export default function AiCreditsScreen() {
  const { user } = useAuth();
  const { t, language } = useTranslation('numberPeg');
  const router = useRouter();
  const balance = useAiCredits();
  const generations = useAiGenerations();
  const [skip, setSkip] = useState(0);
  const [historyEntries, setHistoryEntries] = useState<AiCreditEntry[]>([]);
  const [historyHasMore, setHistoryHasMore] = useState(false);
  const { styles, theme } = useStyles();
  const { canShowRequestErrors } = useNetworkStatus();
  const dateLocale = language === 'zh' ? 'zh-CN' : 'en-MY';
  const formatDate = (date: string) => new Date(date).toLocaleDateString(dateLocale);
  const history = useQuery({ queryKey: ['ai-credits', user?.id, 'history', skip], queryFn: () => aiCreditsApi.history(skip), enabled: Boolean(user), staleTime: 0 });
  useEffect(() => {
    if (!history.data) return;
    setHistoryEntries((current) => {
      if (skip === 0) return history.data;
      const known = new Set(current.map((entry) => entry.id));
      return [...current, ...history.data.filter((entry) => !known.has(entry.id))];
    });
    setHistoryHasMore(history.data.length === 50);
  }, [history.data, skip]);
  const refresh = () => { setSkip(0); setHistoryEntries([]); setHistoryHasMore(false); void balance.refetch(); void generations.refetch(); void history.refetch(); };
  const entryLabels: Record<string, string> = {
    grant: t('aiCreditsEntryGrant'),
    'referral-reward': t('aiCreditsEntryReferral'),
    'leaderboard-reward': t('aiCreditsEntryLeaderboard'),
    reserve: t('aiCreditsEntryReserve'),
    release: t('aiCreditsEntryRelease'),
    charge: t('aiCreditsEntryCharge'),
    expire: t('aiCreditsEntryExpire'),
  };
  const generationStates: Record<string, string> = {
    reserved: t('aiCreditsStateReserved'),
    processing: t('aiCreditsStateProcessing'),
    completed: t('aiCreditsStateCompleted'),
    failed: t('aiCreditsStateFailed'),
  };
  const generationLabels: Record<string, string> = {
    'number-peg-story': t('aiCreditsGenerationPegStory'),
    'number-peg-text': t('aiCreditsGenerationPegStory'),
    'palace-text': t('aiCreditsGenerationPalaceText'),
    'number-peg-image': t('aiCreditsGenerationIllustration'),
  };
  const visibleGenerations = generations.data?.filter((job) => job.status !== 'failed').slice(0, 5) ?? [];
  const failedGenerationCount = generations.data?.filter((job) => job.status === 'failed').length ?? 0;
  const visibleHistory = historyEntries.filter((entry) => ['grant', 'referral-reward', 'leaderboard-reward', 'charge', 'expire'].includes(entry.kind));
  return <View style={styles.page}>
    <CommonHeader title={t('aiCreditsTitle')} showAiCredits={false} />
    <ScrollView showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={balance.isRefetching || generations.isRefetching || history.isRefetching} onRefresh={refresh} />} contentContainerStyle={styles.content}>
      <LinearGradient colors={[theme.night, theme.nightDeep]} start={[0, 0]} end={[1, 1]} style={styles.hero}>
        <View pointerEvents="none" style={styles.heroGlow} />
        <View style={styles.heroTop}><Text style={styles.heroBadgeText}>{t('aiCreditsHeroBadge')}</Text><Sparkles size={appIconSizes.largePlus} color={theme.sun} /></View>
        <View style={styles.energyRow}>
          <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.5} style={styles.heroNumber}>{balance.isPending ? '…' : balance.data?.available ?? '—'}</Text><Text style={styles.heroLabel}>{t('aiCreditsAvailable')}</Text></View>
          <AiCreditToken size={76} />
        </View>
        <View style={styles.heroFoot}><Text style={styles.heroFootText}>{t('aiCreditsStory')} {balance.data?.textCost ?? '—'} · {t('aiCreditsImage')} {balance.data?.imageCost ?? '—'}</Text><Text style={styles.heroFootText}>{t('aiCreditsPerCreation')}</Text></View>
      </LinearGradient>
      {balance.data && <View style={styles.breakdown}><View style={styles.breakdownCell}><Text style={styles.breakdownValue}>{balance.data.subscription}</Text><Text style={styles.breakdownLabel}>{t('aiCreditsSubscription')}</Text></View><View style={styles.divider} /><View style={styles.breakdownCell}><Text style={styles.breakdownValue}>{balance.data.purchased}</Text><Text style={styles.breakdownLabel}>{t('aiCreditsPurchasedRewards')}</Text></View></View>}
      <AnimatedPressable
        accessibilityLabel={t('aiCreditsBuyAccessibility')}
        onPress={() => router.push('/buy-ai-credits')}
        style={styles.buyButton}>
        <View style={styles.buyIcon}><Plus size={appIconSizes.large} color={theme.onAccent} strokeWidth={3} /></View>
        <View style={styles.buyCopy}>
          <Text style={styles.buyTitle}>{t('aiCreditsBuyTitle')}</Text>
          <Text style={styles.buySubtitle}>{balance.data?.purchasesEnabled
            ? t('aiCreditsTopUpOptions')
            : t('aiCreditsExploreOptions')}</Text>
        </View>
        <Text style={styles.buyArrow}>›</Text>
      </AnimatedPressable>
      {balance.data?.nextExpiry && <View style={styles.notice}><WalletCards size={appIconSizes.medium} color={theme.ink} /><Text style={styles.noticeText}>{t('aiCreditsExpiryNotice', { date: formatDate(balance.data.nextExpiry) })}</Text></View>}
      <View style={styles.infoCard}><Text style={styles.sectionTitle}>{t('aiCreditsHowTitle')}</Text><Text style={styles.body}>{t('aiCreditsHowBody')}{balance.data && !balance.data.purchasesEnabled ? ` ${t('aiCreditsUnavailableNote')}` : ''}</Text></View>
      {canShowRequestErrors && (balance.isError || history.isError || generations.isError) && <View style={styles.error}><Text style={styles.errorText}>{t('aiCreditsLoadError')}</Text><AnimatedPressable onPress={refresh} style={styles.retry}><Text style={styles.retryText}>{t('aiCreditsRetry')}</Text></AnimatedPressable></View>}
      <View style={styles.sectionHeader}><History size={appIconSizes.mediumPlus} color={theme.violetDeep} /><Text style={styles.sectionTitle}>{t('aiCreditsRecentGenerations')}</Text></View>
      {generations.isPending && <ActivityIndicator color={theme.violetDeep} />}
      {visibleGenerations.length === 0 && <Text style={styles.empty}>{failedGenerationCount > 0
        ? t('aiCreditsRecentFailed', { count: failedGenerationCount })
        : t('aiCreditsNoGenerations')}</Text>}
      {visibleGenerations.map((job) => <View key={job.id} style={styles.job}><View style={styles.jobTop}><View style={styles.jobStatusPill}><Text style={styles.jobStatus}>{generationStates[job.status] ?? job.status}</Text></View><Text style={styles.jobCost}>{job.charged} {t('aiCreditsCost')}</Text></View><View style={styles.jobMeta}><Text style={styles.jobKind}>{generationLabels[job.kind] ?? t('aiCreditsUnknownGeneration')}</Text><Text style={styles.jobDate}>{formatDate(job.createdAt)}</Text></View></View>)}
      <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>{t('aiCreditsHistory')}</Text></View>
      {visibleHistory.map((entry) => <View key={entry.id} style={styles.historyRow}><Text style={styles.historyKind}>{entryLabels[entry.kind] ?? entry.kind}</Text><Text numberOfLines={1} style={[styles.historyAmount, entry.amount < 0 && styles.negative]}>{entry.amount > 0 ? '+' : ''}{entry.amount}</Text><Text style={styles.historyDate}>{formatDate(entry.createdAt)}</Text></View>)}
      {visibleHistory.length === 0 && <Text style={styles.empty}>{t('aiCreditsNoHistory')}</Text>}
      {historyEntries.length > 0 && historyHasMore && <AnimatedPressable disabled={history.isFetching} onPress={() => setSkip((current) => current + 50)} style={styles.loadMoreButton}><Text style={styles.loadMoreText}>{history.isFetching ? t('aiCreditsLoading') : t('aiCreditsLoadMore')}</Text></AnimatedPressable>}
    </ScrollView>
  </View>;
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  page: { flex: 1, backgroundColor: theme.canvas },
  content: { padding: appSpacing.lg, gap: appSpacing.comfortable, paddingBottom: appSpacing.pageBottom },
  hero: { borderRadius: appRadii.r28, padding: appSpacing.xl, overflow: 'hidden' },
  heroGlow: { position: 'absolute', width: 190, height: 190, borderRadius: appRadii.pill, top: -86, right: -48, backgroundColor: 'rgba(255,201,60,0.12)' },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroBadgeText: { color: 'rgba(255,255,255,0.82)', fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, letterSpacing: 0.6 },
  energyRow: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.lg, marginTop: appSpacing.lgPlus },
  heroNumber: { color: '#FFF', fontFamily: typography.displayExtraBold, fontSize: appTextStyles.word.fontSize, lineHeight: appTextStyles.word.lineHeight, marginTop: appSpacing.microTight },
  heroLabel: { color: 'rgba(255,255,255,0.72)', fontFamily: typography.bodySemibold, fontSize: appTextStyles.small.fontSize },
  heroFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.14)', marginTop: appSpacing.lgPlus, paddingTop: appSpacing.md },
  heroFootText: { color: 'rgba(255,255,255,0.76)', fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize },
  breakdown: { flexDirection: 'row', alignItems: 'center', padding: appSpacing.lg, borderRadius: appRadii.card, backgroundColor: theme.paper, borderWidth: 1.5, borderColor: theme.line },
  breakdownCell: { flex: 1, alignItems: 'center' },
  breakdownValue: { color: theme.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.prompt.fontSize },
  breakdownLabel: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize, marginTop: appSpacing.micro },
  divider: { width: 1, height: 32, backgroundColor: theme.line },
  notice: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm, padding: appSpacing.md, borderRadius: appRadii.control, backgroundColor: theme.sunTint },
  noticeText: { flex: 1, color: theme.ink, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight },
  infoCard: { padding: appSpacing.lg, borderRadius: appRadii.card, backgroundColor: theme.paper, borderWidth: 1.5, borderColor: theme.line },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm, marginTop: appSpacing.xs, paddingHorizontal: appSpacing.micro },
  sectionTitle: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.sectionTitle.fontSize },
  body: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight, marginTop: appSpacing.smTight },
  error: { padding: appSpacing.comfortable, borderRadius: appRadii.control, backgroundColor: theme.berryTint, borderWidth: 1, borderColor: theme.berryLine },
  errorText: { color: theme.berryDeep, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize },
  retry: { minHeight: 44, marginTop: appSpacing.sm, justifyContent: 'center' },
  retryText: { color: theme.berryDeep, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  empty: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize },
  job: { padding: appSpacing.lg, borderRadius: appRadii.card, backgroundColor: theme.paper, borderWidth: 1.5, borderColor: theme.line, gap: appSpacing.sm },
  jobTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: appSpacing.microPlus },
  jobStatus: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  jobStatusPill: { borderRadius: appRadii.pill, paddingHorizontal: appSpacing.sm, paddingVertical: appSpacing.xs, backgroundColor: theme.mintTint },
  jobCost: { color: theme.violetDeep, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  jobMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: appSpacing.compact },
  jobKind: { flex: 1, color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize },
  jobDate: { color: theme.inkMuted, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize },
  historyRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: appSpacing.compact, borderBottomWidth: 1, borderBottomColor: theme.line },
  historyKind: { flex: 1, color: theme.ink, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize },
  historyAmount: { flexShrink: 0, textAlign: 'right', color: theme.successText, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  negative: { color: theme.berryDeep, },
  historyDate: { width: 80, textAlign: 'right', color: theme.inkMuted, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize },
  loadMoreButton: { minHeight: 44, borderRadius: appRadii.control, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.paper, borderWidth: 1, borderColor: theme.line },
  loadMoreText: { color: theme.violetDeep, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  buyButton: { minHeight: 76, borderRadius: appRadii.card, padding: appSpacing.comfortable, flexDirection: 'row', alignItems: 'center', gap: appSpacing.md, backgroundColor: theme.paper, borderWidth: 1, borderColor: theme.line },
  buyIcon: { width: 42, height: 42, borderRadius: appRadii.control, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.violetDeep },
  buyCopy: { flex: 1, minWidth: 0 },
  buyTitle: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaLabel.fontSize },
  buySubtitle: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight, marginTop: appSpacing.micro },
  buyArrow: { color: theme.violetDeep, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.pageTitle.fontSize, lineHeight: appTextStyles.pageTitle.lineHeight },
}));
