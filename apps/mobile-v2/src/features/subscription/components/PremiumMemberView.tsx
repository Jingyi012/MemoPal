import { QueryNotice, useOnline } from '@/components/ui/QueryNotice';
import { AppText as Text } from '@/components/ui/AppText';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { ActionSheet } from '@/components/ActionSheet';
import AnimatedPressable from '@/components/AnimatedPressable';
import { CommonHeader } from '@/components/CommonHeader';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { memopalThemes } from '@/theme/memopalTheme';
import { typography } from '@/theme/typography';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useAiCredits } from '@/features/ai-credits/hooks/useAiCredits';
import type { PremiumSubscriptionConfig } from '@/features/subscription/types/premiumSubscriptionConfig';
import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { Check, Coins, Crown, Sparkles, X } from '@/core/icons';
import { useRef } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import Toast from 'react-native-toast-message';
import { getApiErrorMessage } from '@/core/api/apiClient';

export function PremiumMemberView({ notice, theme, config, subscription, isRefreshing, onRefresh, onCancel, onClose }: {
  notice: React.ReactNode;
  theme: typeof memopalThemes.light;
  config: PremiumSubscriptionConfig | null | undefined;
  subscription: {
    planId?: string; expiresAt?: string; autoRenew: boolean; status?: string;
  };
  isRefreshing: boolean;
  onRefresh: () => Promise<void>;
  onCancel: () => Promise<void>;
  onClose: () => void;
}) {
  const { styles } = useMemberStyles();
  const { language, t } = useTranslation('subscription');
  const credits = useAiCredits();
  const connected = useOnline();
  const plan = config?.plans.find((item) =>
    subscription.planId?.toLowerCase().includes(item.key.toLowerCase())) ?? null;
  const planName = plan?.name ?? (subscription.planId || t('premiumPlanFallback'));
  const statusLabel = subscription.status === 'trialing'
    ? t('statusTrial')
    : subscription.status === 'past_due'
      ? t('statusPaymentDue')
      : subscription.status === 'canceled' || subscription.status === 'cancelled'
        ? t('statusCancelled')
      : t('statusActive');
  const renewalLabel = subscription.autoRenew
    ? t('renewalAuto')
    : t('renewalEndOfPeriod');
  const periodDate = subscription.expiresAt
    ? new Date(subscription.expiresAt).toLocaleDateString(language === 'zh' ? 'zh-CN' : 'en-MY')
    : t('syncedFromAccount');
  const cancelSheetRef = useRef<BottomSheetModal>(null);

  return <View style={styles.memberPage}>
    <CommonHeader variant="hero"
      title={t('manage')}
      backAction={onClose}
    />
    <ScrollView contentContainerStyle={styles.memberContent} showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={isRefreshing || credits.isRefetching}
        onRefresh={() => void Promise.all([onRefresh(), credits.refetch()])} />}>
      {notice}
      <QueryNotice sources={[credits]} />
      <View style={styles.memberHero}><View style={styles.memberHeroTop}><View style={styles.memberOrb}><Crown size={27} color={theme.sun} strokeWidth={2.3} /></View><View style={styles.activeBadge}><View style={styles.activeDot} /><Text style={styles.activeBadgeText}>{statusLabel.toUpperCase()}</Text></View></View>
        <Text style={styles.memberEyebrow}>MEMOPAL PREMIUM</Text>
        <Text style={styles.memberTitle}>{t('memberActiveTitle')}</Text>
        <Text style={styles.memberSubtitle}>{t('memberActiveBody')}</Text>
      </View>

      <View style={styles.planCard}>
        <Text style={styles.planCardEyebrow}>{t('currentPlanLabel')}</Text>
        <Text style={styles.planCardTitle}>{planName}</Text>
        <View style={styles.planCardDivider} />
        <View style={styles.detailGrid}>
          <View style={styles.detailCell}><Text style={styles.detailLabel}>{t('renewalLabel')}</Text><Text style={styles.detailValue}>{renewalLabel}</Text></View>
          <View style={styles.detailCellDivider} />
          <View style={styles.detailCell}><Text style={styles.detailLabel}>{t('periodEndsLabel')}</Text><Text style={styles.detailValue}>{periodDate}</Text></View>
        </View>
        {subscription.status !== 'canceled' && subscription.status !== 'cancelled' ? (
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={t('cancelSubscription')}
            disabled={!connected} onPress={() => cancelSheetRef.current?.present()}
            style={styles.cancelButton}>
            <Text style={styles.cancelButtonText}>{t('cancelSubscription')}</Text>
          </AnimatedPressable>
        ) : (
          <View style={styles.cancelledNote}>
            <Text style={styles.cancelledNoteText}>{t('subscriptionCancelled')}</Text>
          </View>
        )}
      </View>

      <View style={styles.creditSummary}>
        <View style={styles.creditSummaryCell}><View style={[styles.creditSummaryIcon, styles.monthlyCreditIcon]}><Coins size={appIconSizes.large} color={theme.violetDeep} /></View><Text style={styles.creditSummaryValue}>{config?.monthlyAiCredits.toLocaleString() ?? '—'}</Text><Text style={styles.creditSummaryLabel}>{t('creditsEachMonth')}</Text></View>
        <View style={styles.creditSummaryDivider} />
        <View style={styles.creditSummaryCell}><View style={[styles.creditSummaryIcon, styles.availableCreditIcon]}><Sparkles size={appIconSizes.large} color={theme.grass} /></View><Text style={styles.creditSummaryValue}>{credits.data?.available.toLocaleString() ?? '—'}</Text><Text style={styles.creditSummaryLabel}>{t('creditsAvailableNow')}</Text></View>
      </View>

      {config && (config.monthlyAiCredits > 0 || config.features.length > 0) ? <View style={styles.memberSection}><Text style={styles.memberSectionTitle}>{t('premiumBenefits')}</Text>
        {config.monthlyAiCredits > 0 ? <View style={styles.creditBenefit}><View style={styles.checkCircle}><Check size={appIconSizes.small} color={theme.onAccent} strokeWidth={3} /></View><View style={styles.memberRowCopy}><Text style={styles.memberRowTitle}>{t('monthlyCreditsBenefit', { count: config.monthlyAiCredits.toLocaleString() })}</Text><Text style={styles.memberRowDescription}>{t('monthlyCreditsBenefitBody')}</Text></View></View> : null}
        {config.features.map((feature) => <View key={feature.key} style={styles.memberRow}><View style={styles.checkCircle}><Check size={appIconSizes.small} color={theme.onAccent} strokeWidth={3} /></View><View style={styles.memberRowCopy}><Text style={styles.memberRowTitle}>{feature.title}</Text><Text style={styles.memberRowDescription}>{feature.description}</Text></View></View>)}
      </View> : null}

      <Text style={styles.syncNote}>{t('cancellationSyncNote')}</Text>

    </ScrollView>
    <ActionSheet
      ref={cancelSheetRef}
      title={t('cancelRenewalTitle')}
      description={t('cancelRenewalBody', { date: periodDate })}
      actionLabel={t('cancelSubscription')}
      cancelLabel={t('keepSubscription')}
      variant="destructive"
      Icon={X}
      onAction={async () => {
        try {
          await onCancel();
        } catch (error: unknown) {
          Toast.show({
            type: 'error',
            text1: t('cancelFailed'),
            text2: getApiErrorMessage(error, t('tryAgain')),
          });
        }
      }}
    />
  </View>;
}

const useMemberStyles = createThemedStyles((theme) => StyleSheet.create({
  memberPage: { flex: 1, backgroundColor: theme.canvas },
  memberContent: { padding: appSpacing.lg, gap: appSpacing.comfortable, paddingBottom: appSpacing.spacious }, memberHero: { borderRadius: appRadii.hero, padding: appSpacing.xl, backgroundColor: theme.night, overflow: 'hidden' }, memberHeroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, memberOrb: { width: 50, height: 50, borderRadius: appRadii.control, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(255,201,60,0.14)', borderWidth: 1, borderColor: 'rgba(255,201,60,0.28)' },
  memberEyebrow: { color: theme.sun, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, letterSpacing: 1, marginTop: appSpacing.lgPlus }, memberTitle: { color: '#FFF', fontFamily: typography.displayExtraBold, fontSize: appTextStyles.pageTitle.fontSize, lineHeight: appTextStyles.pageTitle.lineHeight, marginTop: appSpacing.xs }, memberSubtitle: { color: 'rgba(255,255,255,0.72)', fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight, marginTop: appSpacing.microPlus, maxWidth: '90%' }, activeBadge: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.tight, borderRadius: appRadii.pill, paddingHorizontal: appSpacing.compact, paddingVertical: appSpacing.tight, backgroundColor: 'rgba(63,184,127,0.15)', borderWidth: 1, borderColor: 'rgba(95,208,154,0.28)' }, activeDot: { width: 6, height: 6, borderRadius: appRadii.r3, backgroundColor: theme.grass }, activeBadgeText: { color: '#8BE0B4', fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, letterSpacing: 0.7 },
  planCard: { borderRadius: appRadii.card, padding: appSpacing.lgMedium, backgroundColor: theme.paper, borderWidth: 1.5, borderColor: theme.line, boxShadow: '0px 4px 0px rgba(105,80,204,0.06)' }, planCardEyebrow: { color: theme.inkMuted, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, letterSpacing: 0.8 }, planCardTitle: { color: theme.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.prompt.fontSize, marginTop: appSpacing.xs }, planCardDivider: { height: 1, backgroundColor: theme.line, marginVertical: appSpacing.comfortable }, cancelButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: appSpacing.comfortable, borderRadius: appRadii.control, borderWidth: 1.5, borderColor: theme.berryLine, backgroundColor: theme.berryTint }, cancelButtonText: { color: theme.berryDeep, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize }, cancelledNote: { marginTop: appSpacing.comfortable, borderRadius: appRadii.control, paddingHorizontal: appSpacing.md, paddingVertical: appSpacing.compact, backgroundColor: theme.mintTint }, cancelledNoteText: { color: theme.successText, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, textAlign: 'center' },
  detailGrid: { minHeight: 54, flexDirection: 'row', alignItems: 'stretch' }, detailCell: { flex: 1, justifyContent: 'center' }, detailCellDivider: { width: 1, marginHorizontal: appSpacing.comfortable, backgroundColor: theme.line }, detailLabel: { color: theme.inkMuted, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, letterSpacing: 0.4 }, detailValue: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight, marginTop: appSpacing.fine },
  creditSummary: { minHeight: 118, borderRadius: appRadii.card, padding: appSpacing.lgTight, flexDirection: 'row', alignItems: 'center', backgroundColor: theme.paper, borderWidth: 1.5, borderColor: theme.line }, creditSummaryCell: { flex: 1, alignItems: 'center' }, creditSummaryIcon: { width: 34, height: 34, borderRadius: appRadii.control, justifyContent: 'center', alignItems: 'center' }, monthlyCreditIcon: { backgroundColor: theme.violetTint }, availableCreditIcon: { backgroundColor: theme.mintTint }, creditSummaryValue: { color: theme.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.stat.fontSize, marginTop: appSpacing.tight }, creditSummaryLabel: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize, marginTop: appSpacing.microTight }, creditSummaryDivider: { width: 1, height: 66, backgroundColor: theme.line },
  memberSection: { borderRadius: appRadii.card, padding: appSpacing.lgMedium, backgroundColor: theme.paper, borderWidth: 1.5, borderColor: theme.line, gap: appSpacing.lg }, memberSectionTitle: { color: theme.inkMuted, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, letterSpacing: 0.9, textTransform: 'uppercase' }, memberRow: { flexDirection: 'row', alignItems: 'flex-start', gap: appSpacing.mdTight }, creditBenefit: { flexDirection: 'row', alignItems: 'flex-start', gap: appSpacing.mdTight, paddingBottom: appSpacing.lgTight, borderBottomWidth: 1, borderBottomColor: theme.line }, checkCircle: { width: 25, height: 25, borderRadius: appRadii.r9, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.violetDeep }, memberRowCopy: { flex: 1, minWidth: 0 }, memberRowTitle: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.small.fontSize, lineHeight: appTextStyles.small.lineHeight }, memberRowDescription: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight, marginTop: appSpacing.micro }, syncNote: { color: theme.inkMuted, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight, textAlign: 'center', paddingHorizontal: appSpacing.lgPlus, marginTop: appSpacing.micro },
}));
