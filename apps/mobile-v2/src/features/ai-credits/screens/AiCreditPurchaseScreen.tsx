import { AppText as Text } from '@/components/ui/AppText';
import { AppTextInput as TextInput } from '@/components/ui/AppTextInput';
import { appIconSizes } from '@/theme/designSystem';
import AnimatedPressable from '@/components/AnimatedPressable';
import { AppButton } from '@/components/ui/AppButton';
import { CommonHeader } from '@/components/CommonHeader';
import { useTranslation } from '@/core/i18n/useTranslation';
import { usePremiumSubscriptionConfig } from '@/features/subscription/hooks/usePremiumSubscriptionConfig';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ArrowRight, Check, Coins, LockKeyhole, RefreshCw, Sparkles } from '@/core/icons';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { useAiCredits } from '../hooks/useAiCredits';
import { isValidCustomCreditAmount } from '../utils/aiCreditPurchase';
import { useStyles } from '../styles/aiCreditPurchaseStyles';

// The current mobile/API contracts have no store checkout or receipt verification.
const CHECKOUT_INTEGRATION_CONNECTED = false;

export default function AiCreditPurchaseScreen() {
  const router = useRouter();
  const { language, t } = useTranslation('numberPeg');
  const balance = useAiCredits();
  const premium = usePremiumSubscriptionConfig();
  const { styles, theme } = useStyles();
  const purchaseConfig = balance.data?.purchaseConfig;
  const purchasesEnabled = balance.data?.purchasesEnabled === true;
  const checkoutAvailable = purchasesEnabled && CHECKOUT_INTEGRATION_CONNECTED;
  const [customAmount, setCustomAmount] = useState('');
  const [selectedPackKey, setSelectedPackKey] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    if (!purchaseConfig) return;
    setCustomAmount((current) => current || String(purchaseConfig.customMinCredits));
    if (!purchaseConfig.customPurchaseEnabled && purchaseConfig.packs.length > 0) {
      setSelectedPackKey((current) => current ?? purchaseConfig.packs[0].key);
    }
  }, [purchaseConfig]);

  const customCredits = Number(customAmount);
  const customIsValid = isValidCustomCreditAmount(customAmount, purchaseConfig);
  const selectedPack = purchaseConfig?.packs.find((pack) => pack.key === selectedPackKey) ?? null;
  const selectedCredits = selectedPack?.credits ?? (customIsValid ? customCredits : 0);
  const selectedPrice =
    selectedPack?.price ??
    (customIsValid ? customCredits * (purchaseConfig?.pricePerCredit ?? 0) : 0);
  const premiumCredits = premium.config?.monthlyAiCredits;
  const priceText = useMemo(
    () => formatPrice(selectedPrice, purchaseConfig?.currencyCode, purchaseConfig?.currencySymbol, language),
    [language, purchaseConfig?.currencyCode, purchaseConfig?.currencySymbol, selectedPrice]
  );

  const selectCustom = (value: string) => {
    setSelectedPackKey(null);
    setCustomAmount(value.replace(/[^0-9]/g, ''));
  };

  const selectPack = (key: string, credits: number) => {
    setSelectedPackKey(key);
    setCustomAmount(String(credits));
  };

  const refresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([balance.refetch(), premium.refetch()]);
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <View style={styles.page}>
      <CommonHeader title={t('aiPurchaseTitle')} showAiCredits={false} />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void refresh()} />}>
        <LinearGradient
          colors={[theme.night, theme.nightDeep]}
          start={[0, 0]}
          end={[1, 1]}
          style={styles.hero}>
          <View pointerEvents="none" style={styles.glow} />
          <View style={styles.heroTop}>
            <View style={styles.coin}>
              <Coins size={25} color={theme.sun} strokeWidth={2.5} />
            </View>
            <View style={styles.balancePill}>
              {balance.isPending ? (
                <ActivityIndicator size="small" color={theme.sun} />
              ) : (
                <Text style={styles.balancePillText}>
                  {balance.data?.available ?? 0} {t('aiPurchaseAvailable')}
                </Text>
              )}
            </View>
          </View>
          <Text style={styles.heroTitle}>
            {t('aiPurchaseHeroTitle')}
          </Text>
          <Text style={styles.heroBody}>
            {t('aiPurchaseHeroBody')}
          </Text>
        </LinearGradient>

        {purchaseConfig?.customPurchaseEnabled ? (
          <View style={styles.purchaseSection}>
            <Text style={styles.sectionTitle}>
              {t('aiPurchaseCustomAmount')}
            </Text>
            <View style={styles.customCard}>
              <View style={styles.inputRow}>
                <TextInput
                  accessibilityLabel={t('aiPurchaseCustomAccessibility')}
                  keyboardType="number-pad"
                  maxLength={7}
                  onChangeText={selectCustom}
                  onFocus={() => setSelectedPackKey(null)}
                  placeholder={String(purchaseConfig.customMinCredits)}
                  placeholderTextColor={theme.inkMuted}
                  selectionColor={theme.violetDeep}
                  style={styles.amountInput}
                  value={customAmount}
                />
                <Text style={styles.creditUnit}>{t('aiPurchaseCreditUnit')}</Text>
              </View>
              <View style={styles.customMeta}>
                <Text style={[styles.rangeText, !customIsValid && styles.invalidText]}>
                  {t('aiPurchaseRange', { min: purchaseConfig.customMinCredits, max: purchaseConfig.customMaxCredits, step: purchaseConfig.customStep })}
                </Text>
              </View>
            </View>
          </View>
        ) : null}

        {purchaseConfig?.packs.length ? (
          <View style={styles.purchaseSection}>
            <Text style={styles.sectionTitle}>{t('aiPurchaseQuickTopUps')}</Text>
            <View style={styles.packGrid}>
              {purchaseConfig.packs.map((pack) => {
                const selected = pack.key === selectedPackKey;
                return (
                  <AnimatedPressable
                    key={pack.key}
                    onPress={() => selectPack(pack.key, pack.credits)}
                    accessibilityState={{ selected }}
                    containerStyle={styles.packContainer}
                    style={[styles.packCard, selected && styles.packCardSelected]}>
                    {pack.badge ? (
                      <View style={styles.packBadge}>
                        <Text style={styles.packBadgeText}>{pack.badge}</Text>
                      </View>
                    ) : null}
                    <View style={styles.packTop}>
                      <Text style={[styles.packLabel, selected && styles.selectedText]}>
                        {pack.label}
                      </Text>
                      {selected ? (
                        <View style={styles.check}>
                          <Check size={appIconSizes.tiny} color={theme.onAccent} strokeWidth={3} />
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.packCredits}>{pack.credits.toLocaleString(language === 'zh' ? 'zh-CN' : 'en-US')}</Text>
                    <Text style={styles.packUnit}>{t('aiPurchasePackUnit')}</Text>
                    <Text style={styles.packPrice}>
                      {formatPrice(
                        pack.price,
                        purchaseConfig.currencyCode,
                        purchaseConfig.currencySymbol,
                        language
                      )}
                    </Text>
                  </AnimatedPressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {!checkoutAvailable ? (
          <View style={styles.statusCard}>
            <View style={styles.statusIcon}>
              <LockKeyhole size={appIconSizes.xlarge} color={theme.violetDeep} />
            </View>
            <View style={styles.statusCopy}>
              <Text style={styles.statusTitle}>
                {purchasesEnabled ? t('aiPurchaseCheckoutConnectedTitle') : t('aiPurchaseNotLiveTitle')}
              </Text>
              <Text style={styles.statusBody}>
                {purchasesEnabled ? t('aiPurchaseCheckoutConnectedBody') : t('aiPurchaseNotLiveBody')}
              </Text>
            </View>
          </View>
        ) : null}

        <AnimatedPressable
          disabled={!checkoutAvailable}
          accessibilityState={{ disabled: !checkoutAvailable }}
          accessibilityHint={t('aiPurchaseCheckoutHint')}
          style={[styles.checkoutButton, !checkoutAvailable && styles.checkoutButtonDisabled]}>
          <View>
            <Text style={styles.checkoutTitle}>
              {checkoutAvailable ? t('aiPurchaseBuyCredits', { credits: selectedCredits.toLocaleString(language === 'zh' ? 'zh-CN' : 'en-US') })
                : purchasesEnabled ? t('aiPurchaseCheckoutUnavailable') : t('aiPurchaseComingSoon')}
            </Text>
            <Text style={styles.checkoutPrice}>{selectedCredits > 0 ? priceText : '—'}</Text>
          </View>
          <ArrowRight size={appIconSizes.largePlus} color={theme.onAccent} strokeWidth={2.5} />
        </AnimatedPressable>

        <View style={styles.premiumCard}>
          <View style={styles.premiumTop}>
            <View style={styles.sparkleBadge}>
              <Sparkles size={appIconSizes.mediumPlus} color={theme.sunDeep} />
            </View>
            <Text style={styles.premiumEyebrow}>{t('aiPurchasePremium')}</Text>
          </View>
          <Text style={styles.premiumTitle}>
            {premiumCredits == null
              ? t('aiPurchaseMonthlyCreditsUnavailable')
              : t('aiPurchaseMonthlyCredits', { credits: premiumCredits.toLocaleString(language === 'zh' ? 'zh-CN' : 'en-US') })}
          </Text>
          <Text style={styles.premiumBody}>
            {t('aiPurchasePremiumBody')}
          </Text>
          <AnimatedPressable onPress={() => router.push('/premium')} style={styles.premiumButton}>
            <Text style={styles.premiumButtonText}>
              {t('aiPurchaseComparePlans')}
            </Text>
            <ArrowRight size={appIconSizes.mediumPlus} color={theme.onAccent} strokeWidth={2.5} />
          </AnimatedPressable>
        </View>

        {balance.isError ? (
          <AppButton icon={RefreshCw} label={t('aiPurchaseLoadError')} onPress={() => void balance.refetch()} size="regular" style={styles.retryButton} variant="secondary" />
        ) : null}
        <Text style={styles.footnote}>
          {t('aiPurchaseFootnote')}
        </Text>
      </ScrollView>
    </View>
  );
}

function formatPrice(value: number, currencyCode = 'USD', symbol = '$', language: string) {
  try {
    return new Intl.NumberFormat(language === 'zh' ? 'zh-CN' : 'en-US', { style: 'currency', currency: currencyCode }).format(
      value
    );
  } catch {
    return `${symbol}${value.toFixed(2)}`;
  }
}
