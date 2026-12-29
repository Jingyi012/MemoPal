import { StripeManagementButton } from './StripeManagementButton';
import { useOnline } from '@/components/ui/QueryNotice';
import { AppText as Text } from '@/components/ui/AppText';
import { appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { ActionSheet } from '@/components/ActionSheet';
import AnimatedPressable from '@/components/AnimatedPressable';
import { ShopHero } from './ShopOffer';
import { PremiumBenefits } from './PremiumBenefits';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { useTranslation } from '@/core/i18n/useTranslation';
import type { PremiumSubscriptionConfig } from '@/features/subscription/types/premiumSubscriptionConfig';
import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { X } from '@/core/icons';
import { useEffect, useRef } from 'react';
import { AppState, Linking, StyleSheet, View } from 'react-native';
import Toast from 'react-native-toast-message';
import { getApiErrorMessage } from '@/core/api/apiClient';

export function PremiumMemberView({ available, config, subscription, onRefresh, onCancel }: {
  available?: number;
  config: PremiumSubscriptionConfig | null | undefined;
  subscription: {
    provider?: string; planId?: string; expiresAt?: string; autoRenew: boolean; status?: string;
  };
  onRefresh: () => Promise<void>;
  onCancel: () => Promise<void>;
}) {
  const { styles } = useMemberStyles();
  const { language, t } = useTranslation('subscription');
  const connected = useOnline();
  const apple = subscription.provider === 'ios';
  const zh = language === 'zh';
  const returning = useRef(false);
  useEffect(() => {
    const listener = AppState.addEventListener('change', state => {
      if (state === 'active' && returning.current) {
        returning.current = false;
        void onRefresh();
      }
    });
    return () => listener.remove();
  }, [onRefresh]);
  const openStore = async (refund: boolean) => {
    const manageUrl = apple ? 'https://apps.apple.com/account/subscriptions'
      : 'https://play.google.com/store/account/subscriptions';
    const refundUrl = apple ? 'https://reportaproblem.apple.com/'
      : 'https://support.google.com/googleplay/workflow/9813244';
    returning.current = true;
    try { await Linking.openURL(refund ? refundUrl : manageUrl); }
    catch {
      returning.current = false;
      Toast.show({ type: 'error', text1: zh ? '无法打开商店，请稍后再试' : 'Could not open the store. Try again later.' });
    }
  };
  const plan = config?.plans.find((item) =>
    subscription.planId === item.key) ?? null;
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

  return <>
    <ShopHero premium eyebrow={'Premium · ' + statusLabel} title={planName} body={renewalLabel} />
    <View style={styles.planCard}>
      <View style={styles.detailGrid}>
        <View style={styles.detailCell}>
          <Text style={styles.detailLabel}>{t(subscription.autoRenew ? 'renewalDate' : 'periodEndsLabel')}</Text>
          <Text style={styles.detailValue}>{periodDate}</Text>
        </View>
        <View style={styles.detailCell}>
          <Text style={styles.detailLabel}>{t('creditsAvailableNow')}</Text>
          <Text style={styles.detailValue}>{available?.toLocaleString() ?? '—'}</Text>
        </View>
        {!!config?.monthlyAiCredits && <View style={styles.detailCell}>
          <Text style={styles.detailLabel}>{t('perMonth')}</Text>
          <Text style={styles.detailValue}>{config.monthlyAiCredits.toLocaleString()}</Text>
        </View>}
      </View>
        {subscription.provider === 'ios' || subscription.provider === 'android' ? (
          <>
            <AnimatedPressable style={styles.cancelButton} disabled={!connected} onPress={() => void openStore(false)}>
              <Text style={styles.cancelButtonText}>{subscription.autoRenew
                ? (zh ? '管理或取消续订' : 'Manage or cancel renewal')
                : (zh ? '在商店管理订阅' : 'Manage in store')}</Text>
            </AnimatedPressable>
            <AnimatedPressable accessibilityRole="link" disabled={!connected} onPress={() => void openStore(true)}>
              <Text style={styles.syncNote}>{zh ? '向商店申请退款 ↗' : 'Request a refund from the store ↗'}</Text>
            </AnimatedPressable>
          </>
        ) : subscription.provider === 'stripe' ? (
          <StripeManagementButton onReturn={onRefresh} />
        ) : subscription.status !== 'canceled' && subscription.status !== 'cancelled' ? (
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

    {config && <PremiumBenefits config={config} />}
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
  </>;
}

const useMemberStyles = createThemedStyles(theme => StyleSheet.create({
  planCard: { backgroundColor: theme.paper, borderRadius: appRadii.card, padding: appSpacing.lg, gap: appSpacing.md },
  detailGrid: { flexDirection: 'row', gap: appSpacing.md, flexWrap: 'wrap' },
  detailCell: { flexGrow: 1, gap: appSpacing.xs },
  detailLabel: { ...appTextStyles.figmaCaption, color: theme.inkSoft },
  detailValue: { ...appTextStyles.figmaLabel, color: theme.ink },
  cancelButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center',
    borderRadius: appRadii.control, backgroundColor: theme.mintTint },
  cancelButtonText: { ...appTextStyles.menuTitle, color: theme.violetDeep },
  cancelledNote: { padding: appSpacing.md, borderRadius: appRadii.control, backgroundColor: theme.mintTint },
  cancelledNoteText: { ...appTextStyles.figmaBody, color: theme.ink },
  syncNote: { ...appTextStyles.figmaBody, color: theme.violetDeep, textAlign: 'center', padding: appSpacing.sm },
}));
