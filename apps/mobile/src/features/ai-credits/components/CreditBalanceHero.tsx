import { StyleSheet, View } from 'react-native';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoHero } from '@/components/ui/MemoHero';
import { Momo } from '@/components/ui/Momo';
import { useTranslation } from '@/core/i18n/useTranslation';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appIconSizes, appSpacing, appTextStyles } from '@/theme/designSystem';
import type { AiCreditBalance } from '../api/aiCredits.api';
import { AiCreditToken } from './AiCreditToken';

export function CreditBalanceHero({ balance, confirming, syncing }: { confirming: boolean; syncing: boolean; balance: AiCreditBalance }) {
  const { t, language } = useTranslation('numberPeg');
  const { styles, theme } = useStyles();
  const locale = language === 'zh' ? 'zh-CN' : 'en-MY';
  const expiry = balance.nextExpiry && new Date(balance.nextExpiry);
  const parts = [
    { label: t('planEarned'), value: balance.rewards ?? 0 },
    { label: t('aiCreditsSubscription'), value: balance.subscription },
    { label: t('walletPurchased'), value: balance.purchased },
  ];
  return <MemoHero colors={[theme.heroHalo, theme.sunTint]} style={styles.hero}>
    <View style={styles.row}>
      <View style={styles.copy}>
        <Text accessibilityLiveRegion="polite" style={styles.label}>
          {confirming ? (language === 'zh' ? '正在确认付款…' : 'Confirming payment…') : syncing ? t('planSyncing') : t('aiCreditsAvailable')}
        </Text>
        <View style={styles.value}>
          <AiCreditToken size={appIconSizes.hero} />
          <Text style={styles.total} numberOfLines={1} adjustsFontSizeToFit>{syncing ? '…' : balance.available.toLocaleString(locale)}</Text>
        </View>
      </View>
      <Momo size={80} mood="happy" />
    </View>
    <View style={styles.breakdown}>
      {parts.map(({ label, value }) => <View key={label} style={styles.part}>
        <Text style={styles.label} numberOfLines={1} adjustsFontSizeToFit>{syncing ? '…' : value.toLocaleString(locale)}</Text>
        <Text style={styles.small}>{label}</Text>
      </View>)}
    </View>
    {!syncing && expiry && <Text style={styles.note}>{t('aiCreditsExpiryNotice', { date: expiry.toLocaleDateString(locale) })}</Text>}
  </MemoHero>;
}

export function CreditCosts({ balance }: { balance: AiCreditBalance }) {
  const { t } = useTranslation('numberPeg');
  const { styles } = useStyles();
  const cost = balance.courseWordCost ?? balance.textCost;
  return <>
    <Text style={styles.section}>{t('aiCreditsHowTitle')}</Text>
    <View style={styles.row}>
      <Text style={styles.caption}>{t('walletCost')}</Text>
      <Text style={styles.label}>{cost || t('walletFree')}</Text>
    </View>
    {balance.imagesEnabled && <View style={styles.row}>
      <Text style={styles.caption}>{t('aiCreditsImage')}</Text>
      <Text style={styles.label}>{balance.imageCost}</Text>
    </View>}
    <Text style={styles.note}>{t('aiCreditsHowBody')}</Text>
  </>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  hero: { padding: appSpacing.lg, gap: appSpacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.md },
  copy: { flex: 1, gap: appSpacing.xs },
  value: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm },
  total: { flexShrink: 1, ...appTextStyles.progressNumber, color: theme.ink },
  label: { ...appTextStyles.figmaLabel, color: theme.ink },
  caption: { ...appTextStyles.figmaBody, color: theme.ink, flex: 1 },
  note: { ...appTextStyles.figmaBody, color: theme.inkSoft },
  section: { ...appTextStyles.figmaLabel, color: theme.ink, paddingTop: appSpacing.md, borderTopWidth: 1, borderColor: theme.line },
  breakdown: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.line, paddingTop: appSpacing.md },
  part: { flex: 1, alignItems: 'center', gap: appSpacing.xs },
  small: { ...appTextStyles.figmaCaption, color: theme.inkSoft, textAlign: 'center' },
}));
