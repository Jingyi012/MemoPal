import { AppText as Text } from '@/components/ui/AppText';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import AnimatedPressable from '@/components/AnimatedPressable';
import { HeaderIconButton } from '@/components/ui/HeaderIconButton';
import { AppButton } from '@/components/ui/AppButton';
import { BaseCard } from '@/components/BaseCard';
import LoadingView from '@/components/LoadingView';
import { memopalThemes } from '@/theme/memopalTheme';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { typography } from '@/theme/typography';
import { usePremiumSubscriptionConfig } from '@/features/subscription/hooks/usePremiumSubscriptionConfig';
import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Check, Coins, Crown, Sparkles, X } from '@/core/icons';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import TermsAndConditionSheet from '../components/TermsAndConditionSheet';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useColorScheme } from 'nativewind';
import { AiCreditCoinButton } from '@/features/ai-credits/components/AiCreditBalanceLink';
import { useCurrentUser } from '@/features/profile/hooks/useCurrentUser';
import { useUserState } from '@/contexts/UserStateContext';
import { billingApi } from '@/features/subscription/api/billing';
import { getApiErrorMessage } from '@/core/api/apiClient';
import { PremiumMemberView } from '@/features/subscription/components/PremiumMemberView';

// Billing endpoints expose entitlement admin/simulation operations, not store receipt verification.
const STORE_SUBSCRIPTION_CHECKOUT_CONNECTED = false;

const PremiumScreen: React.FC = () => {
  const router = useRouter();
  const { t } = useTranslation('subscription');
  const { colorScheme } = useColorScheme();
  const activeTheme = memopalThemes[colorScheme ?? 'light'];
  const theme = activeTheme;
  const { styles } = useStyles();
  const { user, isLoading: isUserLoading, refetch: refetchUser } = useCurrentUser();
  const {
    config,
    isLoading: isPremiumConfigLoading,
    isError: isPremiumConfigError,
    error: premiumConfigError,
    refetch: refetchPremiumConfig,
  } = usePremiumSubscriptionConfig();
  const premiumConfigErrorMessage = getApiErrorMessage(premiumConfigError, t('premiumLoadFailed'));
  const { userState, updateState } = useUserState();
  const insets = useSafeAreaInsets();
  const termsRef = useRef<BottomSheetModal>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);

  const plans = useMemo(() => config?.plans ?? [], [config?.plans]);
  const features = useMemo(() => config?.features ?? [], [config?.features]);
  const selectedPlan = useMemo(
    () => plans.find((plan) => plan.key === selectedPlanId) ?? null,
    [plans, selectedPlanId]
  );

  useEffect(() => {
    if (plans.length === 0) {
      setSelectedPlanId(null);
      return;
    }

    const stillExists = selectedPlanId && plans.some((plan) => plan.key === selectedPlanId);
    if (!stillExists) {
      setSelectedPlanId(plans[0].key);
    }
  }, [plans, selectedPlanId]);

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([refetchPremiumConfig(), refetchUser()]);
    } finally {
      setIsRefreshing(false);
    }
  }, [refetchPremiumConfig, refetchUser]);

  const cancelSubscription = useCallback(async () => {
    const entitlement = await billingApi.cancelSubscription();
    await updateState((current) => ({
      subscription: {
        ...current.subscription,
        isPremium: entitlement.isPremium,
        planId: entitlement.planId ?? undefined,
        startedAt: entitlement.startedAt ?? undefined,
        expiresAt: entitlement.expiresAt ?? undefined,
        autoRenew: entitlement.autoRenew,
        status: entitlement.status ?? undefined,
      },
    }));
    await refetchUser();
  }, [refetchUser, updateState]);

  if (isPremiumConfigLoading || isUserLoading) {
    return <LoadingView />;
  }

  if (user?.isPremium) {
    return <PremiumMemberView theme={activeTheme}
      config={config}
      subscription={userState.subscription} isRefreshing={isRefreshing}
      onRefresh={onRefresh} onCancel={cancelSubscription} onClose={() => router.back()} />;
  }

  const topBar = (
      <View style={[styles.topBar, { paddingTop: insets.top + 8, backgroundColor: activeTheme.canvas, borderBottomColor: activeTheme.line }]}>
      <View style={styles.topBarPill}>
        <Sparkles size={appIconSizes.small} color={activeTheme.berryDeep} strokeWidth={2.5} />
        <Text style={[styles.topBarLabel, { color: activeTheme.berryDeep }]}>{t('upgrade')}</Text>
      </View>
      <View style={styles.topBarActions}>
      <AiCreditCoinButton />
      <HeaderIconButton accessibilityLabel={t('closePremiumPage')} onPress={() => router.back()} icon={X} />
      </View>
    </View>
  );

  if (!config || plans.length === 0) {
    return (
      <View style={styles.page}>
        {topBar}
        <View style={styles.unavailableContent}>
          <View style={styles.unavailableIcon}>
            <Sparkles size={appIconSizes.display} color={theme.violetDeep} />
          </View>
          <Text style={styles.unavailableTitle}>{t('premiumUnavailable')}</Text>
          <Text style={styles.unavailableBody}>
            {isPremiumConfigError ? premiumConfigErrorMessage : t('premiumNoPlansConfigured')}
          </Text>
          <AppButton label={t('tryAgain')} onPress={() => void refetchPremiumConfig()} size="regular" style={styles.retryButton} variant="secondary" />
        </View>
      </View>
    );
  }

  const canStartSubscription =
    config.subscribeButton.enabled && STORE_SUBSCRIPTION_CHECKOUT_CONNECTED;
  const subscriptionAvailabilityHint = STORE_SUBSCRIPTION_CHECKOUT_CONNECTED
    ? config.subscribeButton.pendingMessage
    : t('storeCheckoutUnavailable');

  return (
    <View style={[styles.page, { backgroundColor: activeTheme.canvas }] }>
      {topBar}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />}>
        {isPremiumConfigError ? (
          <View style={[styles.errorBanner, { borderColor: activeTheme.berryLine, backgroundColor: activeTheme.berryTint }]}>
            <Text style={styles.errorTitle}>{t('refreshUnavailable')}</Text>
            <Text style={styles.errorBody}>{premiumConfigErrorMessage}</Text>
          </View>
        ) : null}

        <LinearGradient
          colors={[theme.night, theme.nightDeep]}
          start={[0, 0]}
          end={[1, 1]}
          style={styles.heroCard}>
          <View pointerEvents="none" style={styles.heroGlow} />
          <View style={styles.heroHeader}>
            <View style={styles.heroIcon}>
              <Crown size={27} color={theme.sun} strokeWidth={2.4} />
            </View>
            <View style={styles.heroTag}>
              <Sparkles size={appIconSizes.tinyPlus} color={theme.sun} strokeWidth={2.5} />
              <Text style={styles.heroTagText}>{t('title')}</Text>
            </View>
          </View>
          <Text style={styles.heroTitle}>{config.hero.title}</Text>
          <Text style={styles.heroSubtitle}>{config.hero.subtitle}</Text>
          <View style={styles.heroRule} />
          <View style={styles.heroPromise}>
            <Check size={appIconSizes.smallPlus} color={theme.sun} strokeWidth={3} />
            <Text style={styles.heroPromiseText}>{config.sections.includedTitle}</Text>
          </View>
        </LinearGradient>

        <View style={[styles.body, { backgroundColor: activeTheme.canvas }]}>
          {features.length > 0 ? <BaseCard radius="3xl" padding="lg" shadow="sm" style={styles.featuresCard}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: activeTheme.ink }]}>{config.sections.includedTitle}</Text>
              <View style={styles.sectionMarker}>
                <Check size={appIconSizes.small} color={theme.violetDeep} strokeWidth={3} />
              </View>
            </View>
            <View style={styles.featureList}>
              {features.map((feature) => (
                <View key={feature.key} style={styles.featureRow}>
                  <View style={styles.featureIcon}>
                    <Check size={appIconSizes.smallPlus} color={theme.violetDeep} strokeWidth={3} />
                  </View>
                  <View style={styles.featureCopy}>
                    <Text style={[styles.featureTitle, { color: activeTheme.ink }]}>{feature.title}</Text>
                    <Text style={[styles.featureDescription, { color: activeTheme.inkSoft }]}>{feature.description}</Text>
                  </View>
                </View>
              ))}
            </View>
          </BaseCard> : null}

          <View style={styles.planHeading}>
            <View>
              <Text style={[styles.planHeadingTitle, { color: activeTheme.ink }]}>{t('billingCycleTitle')}</Text>
              <Text style={[styles.planHeadingBody, { color: activeTheme.inkSoft }]}>{t('billingCycleBody')}</Text>
            </View>
            {canStartSubscription ? <View style={[styles.securePill, { backgroundColor: activeTheme.mintTint }]}><Text style={[styles.securePillText, { color: activeTheme.successText }]}>{t('secureCheckout')}</Text></View> : null}
          </View>

          {config.monthlyAiCredits > 0 ? <View style={[styles.creditAllowance, { backgroundColor: activeTheme.sunTint, borderColor: activeTheme.sunLine }]}>
            <View style={[styles.creditAllowanceIcon, { backgroundColor: activeTheme.paper }]}><Coins size={appIconSizes.xlarge} color={activeTheme.sunDeep} strokeWidth={2.5} /></View>
            <View style={styles.creditAllowanceCopy}>
              <Text style={[styles.creditAllowanceTitle, { color: activeTheme.ink }]}>{t('monthlyCreditsAllowance', { count: config.monthlyAiCredits.toLocaleString() })}</Text>
              <Text style={[styles.creditAllowanceBody, { color: activeTheme.inkSoft }]}>{t('monthlyCreditsAllowanceBody')}</Text>
            </View>
          </View> : null}

          <View style={styles.planList}>
            {plans.map((plan) => {
              const selected = plan.key === selectedPlan?.key;
              return (
                <TouchableOpacity
                  key={plan.key}
                  activeOpacity={0.8}
                  onPress={() => setSelectedPlanId(plan.key)}
                  style={[
                    [styles.planCard, { backgroundColor: activeTheme.paper, borderColor: activeTheme.line }],
                    plan.isBestValue && styles.planCardBestValue,
                    selected && styles.planCardSelected,
                  ]}>
                  {plan.isBestValue && (
                    <View style={styles.bestValueBadge}>
                      <LinearGradient
                        colors={[theme.sun, theme.sunDeep]}
                        start={[0, 0]}
                        end={[1, 0]}
                        style={styles.bestValueGradient}>
                        <Text style={styles.bestValueText}>{t('bestValueBadge')}</Text>
                      </LinearGradient>
                    </View>
                  )}

                  <View style={styles.planRow}>
                    <View style={[styles.radio, selected && styles.radioSelected]}>
                      {selected && <View style={styles.radioDot} />}
                    </View>
                    <View style={styles.planDetails}>
                      <Text
                        numberOfLines={1}
                        style={[styles.planName, { color: selected ? activeTheme.violetDeep : activeTheme.ink }]}>
                        {plan.name}
                      </Text>
                      {!!plan.savings && <Text style={[styles.planSavings, { color: activeTheme.grass }]}>{plan.savings}</Text>}
                      {!!plan.subtext && <Text style={[styles.planSubtext, { color: activeTheme.inkSoft }]}>{plan.subtext}</Text>}
                    </View>
                    <View style={styles.priceBlock}>
                      <Text style={[styles.planPrice, { color: activeTheme.ink }]}>{plan.price}</Text>
                      <Text style={[styles.planLabel, { color: activeTheme.inkSoft }]}>{plan.label}</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {selectedPlan ? (
            <View style={[styles.selectionSummary, { backgroundColor: activeTheme.paper, borderColor: activeTheme.line }]}>
              <View style={styles.selectionCopy}>
                <Text style={[styles.selectionLabel, { color: activeTheme.inkSoft }]}>{t('selectionLabel')}</Text>
                <Text style={[styles.selectionName, { color: activeTheme.ink }]}>{selectedPlan.name}</Text>
              </View>
              <View style={styles.selectionPriceBlock}>
                <Text style={[styles.selectionPrice, { color: activeTheme.ink }]}>{selectedPlan.price}</Text>
                <Text style={[styles.selectionPeriod, { color: activeTheme.inkSoft }]}>{selectedPlan.label}</Text>
              </View>
            </View>
          ) : null}

          <AnimatedPressable
            disabled={!canStartSubscription}
            accessibilityState={{ disabled: !canStartSubscription }}
            accessibilityHint={!canStartSubscription ? subscriptionAvailabilityHint : undefined}
            style={[
              styles.subscribeButton,
              canStartSubscription ? styles.subscribeShadow : styles.subscribeDisabled,
            ]}>
            {canStartSubscription ? (
              <LinearGradient
                colors={[activeTheme.violetDeep, activeTheme.violet]}
                start={[0, 0]}
                end={[1, 0]}
                style={styles.subscribeGradient}>
                <Text style={[styles.subscribeText, { color: activeTheme.onAccent }]}>{config.subscribeButton.label}</Text>
                <Check size={appIconSizes.large} color={activeTheme.onAccent} strokeWidth={3} />
              </LinearGradient>
            ) : (
              <View style={[styles.disabledInner, { backgroundColor: activeTheme.violetTint }]}>
                <Text style={[styles.disabledText, { color: activeTheme.violetDeep }]}>{t('subscriptionUnavailable')}</Text>
                <Text style={styles.disabledHint}>{subscriptionAvailabilityHint}</Text>
              </View>
            )}
          </AnimatedPressable>

          {config.footer.finePrint || config.terms.sections.length > 0 ? <View style={styles.footer}>
            {config.footer.finePrint ? <Text style={[styles.finePrint, { color: activeTheme.inkMuted }]}>{config.footer.finePrint}</Text> : null}
            {config.terms.sections.length > 0 ? <TouchableOpacity onPress={() => termsRef.current?.present()}>
              <Text style={[styles.termsLink, { color: activeTheme.berryDeep }]}>{config.terms.buttonLabel || t('termsAndConditions')}</Text>
            </TouchableOpacity> : null}
          </View> : null}
        </View>
      </ScrollView>

      {config.terms.sections.length > 0 ? <TermsAndConditionSheet ref={termsRef} terms={config.terms} /> : null}
    </View>
  );
};

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  page: { flex: 1, backgroundColor: 'transparent' },
  topBarActions: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm }, topBar: { minHeight: 64, paddingHorizontal: appSpacing.lg, paddingBottom: appSpacing.compact, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: theme.canvas, borderBottomWidth: 1, borderBottomColor: theme.line },
  topBarPill: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.tight, borderRadius: appRadii.pill, borderWidth: 1.3, borderColor: theme.berryLine, backgroundColor: theme.berryTint, paddingHorizontal: appSpacing.compact, paddingVertical: appSpacing.fine },
  topBarLabel: { color: theme.berryDeep, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, letterSpacing: 0.8, textTransform: 'uppercase' },
  scrollContent: { paddingBottom: appSpacing.pageBottom },
  errorBanner: { marginHorizontal: appSpacing.lg, marginTop: appSpacing.md, borderRadius: appRadii.control, borderWidth: 1.5, borderColor: theme.berryLine, backgroundColor: theme.berryTint, paddingHorizontal: appSpacing.comfortable, paddingVertical: appSpacing.mdTight },
  errorTitle: { color: theme.berryDeep, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  errorBody: { color: theme.berryDeep, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight, marginTop: appSpacing.microPlus },
  heroCard: { minHeight: 214, marginHorizontal: appSpacing.lg, marginTop: appSpacing.lg, borderRadius: appRadii.hero, padding: appSpacing.xl, overflow: 'hidden', boxShadow: '0px 8px 16px rgba(43, 38, 65, 0.22)' },
  heroGlow: { position: 'absolute', width: 190, height: 190, borderRadius: appRadii.pill, top: -76, right: -48, backgroundColor: 'rgba(255, 201, 60, 0.2)' },
  heroHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroIcon: { width: 52, height: 52, borderRadius: appRadii.card, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255, 201, 60, 0.16)', borderWidth: 1, borderColor: 'rgba(255, 201, 60, 0.3)' },
  heroTag: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.fine, borderRadius: appRadii.pill, backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: appSpacing.compact, paddingVertical: appSpacing.tight },
  heroTagText: { color: '#FFFFFF', fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, letterSpacing: 0.5 },
  heroTitle: { color: '#FFFFFF', fontFamily: typography.displayExtraBold, fontSize: appTextStyles.pageTitle.fontSize, lineHeight: appTextStyles.pageTitle.lineHeight, marginTop: appSpacing.lgPlus },
  heroSubtitle: { color: 'rgba(255,255,255,0.78)', fontFamily: typography.bodySemibold, fontSize: appTextStyles.small.fontSize, lineHeight: appTextStyles.small.lineHeight, marginTop: appSpacing.xs, maxWidth: '88%' },
  heroRule: { height: 1, backgroundColor: 'rgba(255,255,255,0.14)', marginTop: appSpacing.lgMedium },
  heroPromise: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.smTight, marginTop: appSpacing.md },
  heroPromiseText: { color: '#FFFFFF', fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  body: { paddingHorizontal: appSpacing.lg },
  featuresCard: { marginTop: appSpacing.lg },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: appSpacing.lg },
  sectionTitle: { color: theme.inkSoft, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.sectionTitle.fontSize, letterSpacing: 1, textTransform: 'uppercase' },
  sectionMarker: { width: 28, height: 28, borderRadius: appRadii.compact, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.sunTint },
  featureList: { gap: appSpacing.lgTight },
  featureRow: { flexDirection: 'row', alignItems: 'flex-start', gap: appSpacing.compact },
  featureIcon: { width: 27, height: 27, borderRadius: appRadii.compact, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.mintTint },
  featureCopy: { flex: 1, minWidth: 0 },
  featureTitle: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.small.fontSize, lineHeight: appTextStyles.small.lineHeight },
  featureDescription: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight, marginTop: appSpacing.micro },
  planHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: appSpacing.md, marginTop: appSpacing.xlPlus }, planHeadingTitle: { color: theme.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.screenTitle.fontSize }, planHeadingBody: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize, marginTop: appSpacing.microPlus }, securePill: { borderRadius: appRadii.pill, paddingHorizontal: appSpacing.smPlus, paddingVertical: appSpacing.fine, backgroundColor: theme.mintTint }, securePillText: { color: theme.successText, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, letterSpacing: 0.6 },
  creditAllowance: { minHeight: 72, marginTop: appSpacing.mdPlus, borderRadius: appRadii.card, borderWidth: 1.5, padding: appSpacing.md, flexDirection: 'row', alignItems: 'center', gap: appSpacing.mdTight, backgroundColor: theme.sunTint, borderColor: theme.sunLine }, creditAllowanceIcon: { width: 42, height: 42, borderRadius: appRadii.control, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.paper }, creditAllowanceCopy: { flex: 1, minWidth: 0 }, creditAllowanceTitle: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaLabel.fontSize }, creditAllowanceBody: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight, marginTop: appSpacing.micro },
  planList: { gap: appSpacing.md, marginTop: appSpacing.mdPlus },
  planCard: { position: 'relative', borderRadius: appRadii.card, borderWidth: 2, borderColor: theme.line, backgroundColor: theme.paper, paddingHorizontal: appSpacing.lg, paddingVertical: appSpacing.lgMedium },
  planCardBestValue: { paddingTop: 38 },
  planCardSelected: { borderColor: theme.violet, backgroundColor: theme.violetTint, boxShadow: '0px 4px 10px rgba(122, 104, 224, 0.13)' },
  bestValueBadge: { position: 'absolute', zIndex: 2, top: 11, right: 16, borderRadius: appRadii.pill, overflow: 'hidden' },
  bestValueGradient: { borderRadius: appRadii.pill, paddingHorizontal: appSpacing.mdTight, paddingVertical: appSpacing.fine },
  bestValueText: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, letterSpacing: 0.5 },
  planRow: { flexDirection: 'row', alignItems: 'center' },
  radio: { width: 24, height: 24, borderRadius: appRadii.control, borderWidth: 2, borderColor: '#D8D4C9', alignItems: 'center', justifyContent: 'center', marginRight: 11 },
  radioSelected: { borderColor: theme.violetDeep },
  radioDot: { width: 12, height: 12, borderRadius: appRadii.r6, backgroundColor: theme.violetDeep },
  planDetails: { flex: 1, minWidth: 0 },
  planName: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaBody.fontSize, lineHeight: appTextStyles.figmaBody.lineHeight },
  planSavings: { color: theme.grass, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight, marginTop: appSpacing.microTight },
  planSubtext: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight, marginTop: appSpacing.microTight },
  priceBlock: { alignItems: 'flex-end', marginLeft: 10 },
  planPrice: { color: theme.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.prompt.fontSize, lineHeight: appTextStyles.prompt.lineHeight },
  planLabel: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize, marginTop: appSpacing.microTight },
  selectionSummary: { minHeight: 70, marginTop: appSpacing.comfortable, borderRadius: appRadii.card, borderWidth: 1.5, paddingHorizontal: appSpacing.lgTight, paddingVertical: appSpacing.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: appSpacing.md, backgroundColor: theme.paper }, selectionCopy: { flex: 1, minWidth: 0 }, selectionLabel: { color: theme.inkSoft, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, letterSpacing: 0.7 }, selectionName: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.small.fontSize, marginTop: appSpacing.microPlus }, selectionPriceBlock: { alignItems: 'flex-end' }, selectionPrice: { color: theme.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.sectionTitle.fontSize }, selectionPeriod: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize },
  subscribeButton: { width: '100%', minHeight: 56, borderRadius: appRadii.card, marginTop: appSpacing.xl, overflow: 'visible' },
  subscribeShadow: { boxShadow: '0px 6px 0px rgba(105, 80, 204, 0.3)' },
  subscribeGradient: { minHeight: 56, borderRadius: appRadii.card, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: appSpacing.sm, paddingHorizontal: appSpacing.lg },
  subscribeText: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaBody.fontSize },
  subscribeDisabled: { opacity: 0.78 },
  disabledInner: { minHeight: 56, borderRadius: appRadii.card, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.line },
  disabledText: { color: theme.inkSoft, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaBody.fontSize },
  disabledHint: { color: theme.inkMuted, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize, marginTop: appSpacing.micro },
  footer: { alignItems: 'center', marginTop: 19, marginBottom: appSpacing.md },
  finePrint: { color: '#9A97A7', fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight, textAlign: 'center' },
  termsLink: { color: theme.berryDeep, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, marginTop: appSpacing.sm, textDecorationLine: 'underline' },
  unavailableContent: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: appSpacing.xxlPlus },
  unavailableIcon: { width: 56, height: 56, borderRadius: appRadii.card, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.skyTint, marginBottom: appSpacing.comfortable },
  unavailableTitle: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.cardTitle.fontSize, lineHeight: appTextStyles.cardTitle.lineHeight, textAlign: 'center' },
  unavailableBody: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight, textAlign: 'center', marginTop: appSpacing.smTight, marginBottom: appSpacing.lgPlus },
  retryButton: { alignSelf: 'center' },
}));

export default PremiumScreen;
