import { useAndroidOffers } from '@/features/subscription/components/StripeCheckoutButton';
import { StripeManagementButton } from '../components/StripeManagementButton';
import { useIsFocused } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { QueryNotice, useOnline } from '@/components/ui/QueryNotice';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoStatus } from '@/components/ui/MemoPage';
import { MemoActionSheet } from '@/components/ui/MemoActionSheet';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useEntitlement } from '../hooks/useSubscriptionEntitlementSync';
import { useCurrentUser } from '@/features/profile/hooks/useCurrentUser';
import { useStoreCheckout } from '@/features/ai-credits/hooks/useStoreCheckout';
import { useStoreSession } from '@/features/ai-credits/hooks/StoreProvider';
import { useAiCredits } from '@/features/ai-credits/hooks/useAiCredits';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appSpacing, appTextStyles } from '@/theme/designSystem';
import { CreditPackView } from '@/features/ai-credits/components/CreditPackView';
import { ShopPage, type ShopTab, type OfferSelection } from '../components/ShopPage';
import { ShopHero, ShopOffer } from '../components/ShopOffer';
import { PremiumMemberView } from '../components/PremiumMemberView';
import { PremiumBenefits } from '../components/PremiumBenefits';
import { billingApi } from '../api/billing';
import { usePremiumSubscriptionConfig } from '../hooks/usePremiumSubscriptionConfig';
import type { PremiumSubscriptionConfig } from '../types/premiumSubscriptionConfig';

export default function ShopScreen({ initialTab = 'premium' }: { initialTab?: ShopTab }) {
  const [tab, setTab] = useState<ShopTab>(initialTab);
  const [pack, selectPack] = useState<string | null>(null);
  const [plan, selectPlan] = useState<string | null>(null);
  return tab === 'packs'
    ? <CreditPackView selection={pack} select={selectPack} setTab={setTab} />
    : <PremiumView selection={plan} select={selectPlan} setTab={setTab} />;
}

function PremiumView({ selection, select, setTab }: OfferSelection & { setTab: (tab: ShopTab) => void }) {
  const { t } = useTranslation('subscription');
  const { user, query: account, refetch: refetchUser } = useCurrentUser();
  const { config, query: settings, refetch: refetchPremiumConfig } = usePremiumSubscriptionConfig();
  const credits = useAiCredits(true);
  const focused = useIsFocused();
  const entitlementQuery = useEntitlement(focused ? 15_000 : false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([refetchPremiumConfig(), entitlementQuery.refetch()]);
      await Promise.all([refetchUser(), credits.refetch()]);
    } finally {
      setIsRefreshing(false);
    }
  }, [refetchPremiumConfig, refetchUser, entitlementQuery, credits]);

  const cancelSubscription = useCallback(async () => {
    await billingApi.cancelSubscription();
    await Promise.all([refetchUser(), entitlementQuery.refetch()]);
  }, [refetchUser, entitlementQuery]);

  const activePlan = entitlementQuery.data;
  const member = activePlan?.isPremium;
  const sources = user ? [account, settings, entitlementQuery, credits] : [account];
  return <ShopPage selected="premium" setTab={setTab} refreshing={isRefreshing} onRefresh={onRefresh}>
    <QueryNotice sources={sources} error={t('premiumLoadFailed')} />
    {user && activePlan && (member ? <PremiumMemberView
      config={config} available={credits.data?.available}
      subscription={{
        provider: activePlan.provider ?? undefined, planId: activePlan.planId ?? undefined,
        expiresAt: activePlan.expiresAt ?? undefined, autoRenew: activePlan.autoRenew,
        status: activePlan.status ?? undefined,
      }} onRefresh={onRefresh} onCancel={cancelSubscription} />
      : activePlan.provider === 'stripe' && (activePlan.status === 'disputed' || activePlan.status === 'past_due')
        ? <>
          <ShopHero premium eyebrow={t('title')} title={t('renewalFailed')}
            body={activePlan.status === 'disputed' ? t('paymentDisputed') : t('renewalRecovery')} />
          <StripeManagementButton onReturn={onRefresh} />
        </>
      : config?.plans.length ? <PremiumOffers selection={selection} select={select} config={config} days={credits.data?.subscriptionDays}
          enabled={!settings.isError && !entitlementQuery.isError && !account.isError} />
      : <><RestoreOnly />{settings.isSuccess ? <MemoStatus illustrated message={t('premiumNoPlansConfigured')}
          retry={() => void refetchPremiumConfig()} /> : null}</>)}
  </ShopPage>;
}

function RestoreOnly() {
  const { store, message } = useStoreSession();
  const { t } = useTranslation('numberPeg');
  const { styles } = useStyles();
  if (!store) return null;
  return <View style={styles.footer}>
    <TouchableOpacity accessibilityRole="button" disabled={message === 'walletRestoring'}
      onPress={() => void store.restore()} style={styles.link}>
      <Text style={styles.action}>{t('walletRestore')}</Text>
    </TouchableOpacity>
    {message && <Text accessibilityLiveRegion="polite" style={styles.body}>{t(message)}</Text>}
  </View>;
}

function PremiumOffers({ config, days, enabled, selection, select }: OfferSelection & {
  config: PremiumSubscriptionConfig; days?: number; enabled: boolean;
}) {
  const { t, language } = useTranslation('subscription');
  const { t: wallet } = useTranslation('numberPeg');
  const { styles } = useStyles();
  const [termsOpen, setTermsOpen] = useState(false);
  const { plans, monthlyAiCredits, subscribeButton, terms, footer } = config;
  const online = useOnline();
  const checkout = online && enabled && subscribeButton.enabled;
  const policies = Object.fromEntries(plans.map(({ key, trialDays, androidBasePlanId, androidOfferId }) =>
    [key, { trialDays, androidBasePlanId, androidOfferId }]));
  const channelOffers = useAndroidOffers(checkout);
  const store = useStoreCheckout(checkout && !channelOffers.stripe && !channelOffers.loading, plans.map(plan => plan.key), true, policies);
  const selected = plans.find(plan => plan.key === selection) ?? plans[0];
  const count = monthlyAiCredits.toLocaleString(language === 'zh' ? 'zh-CN' : 'en-MY');
  const choices = plans.map(plan => ({
    key: plan.key, title: plan.name, price: plan.price, period: plan.label,
    badge: plan.savings || (plan.isBestValue ? t('bestValueBadge') : undefined),
    note: store.trial(plan.key) ? t('verifiedTrial', { days: store.trial(plan.key) }) : plan.subtext,
  }));

  return <>
    <ShopHero premium eyebrow={config.hero.title || t('title')}
      title={monthlyAiCredits ? t('monthly', { count }) : config.hero.title || t('title')}
      body={[config.features.length ? t('planBody') : t('planOnly'),
        monthlyAiCredits && days ? t('validDays', { days }) : ''].filter(Boolean).join(' ')} />
    <ShopOffer channelOffers={channelOffers} choices={choices} selected={selected.key} select={select} store={store}
      heading={t('planChoice')} action={store.trial(selected.key) ? t('afterTrial', { days: store.trial(selected.key) }) : subscribeButton.label || t('subAction')}
      enabled={checkout} unavailable={subscribeButton.enabled ? t('storeOff') : t('subscriptionUnavailable')} />
    <PremiumBenefits config={config} />
    <View style={styles.footer}>
      <Text style={styles.body}>{channelOffers.stripe ? t('webRenewal') : footer.finePrint || t('renewalNote')}</Text>
      <View style={styles.links}>
        {store.restore && <TouchableOpacity accessibilityRole="button" disabled={store.busy}
          onPress={() => void store.restore?.()} style={styles.link}>
          <Text textBreakStrategy="simple" style={styles.action}>{wallet('walletRestore')}</Text>
        </TouchableOpacity>}
        {terms.sections.length > 0 && <TouchableOpacity accessibilityRole="button" style={styles.link}
          onPress={() => setTermsOpen(true)}>
          <Text textBreakStrategy="simple" style={styles.action}>{terms.buttonLabel || t('termsAndConditions')}</Text>
        </TouchableOpacity>}
      </View>
    </View>
    {termsOpen && <MemoActionSheet title={terms.title || t('termsAndConditions')} onClose={() => setTermsOpen(false)}>
      {terms.sections.map((item, index) => <View key={index} style={styles.section}>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.copy}>{item.body}</Text>
      </View>)}
    </MemoActionSheet>}
  </>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  footer: { alignItems: 'center', gap: appSpacing.xs },
  links: { alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'center', gap: appSpacing.sm },
  link: { minHeight: 44, flex: 1, justifyContent: 'center' },
  action: { ...appTextStyles.menuTitle, textAlign: 'center', color: theme.violetDeep },
  body: { ...appTextStyles.figmaCaption, color: theme.inkSoft, textAlign: 'center' },
  section: { gap: appSpacing.xs },
  title: { ...appTextStyles.figmaLabel, color: theme.ink },
  copy: { ...appTextStyles.figmaBody, color: theme.inkSoft },
}));
