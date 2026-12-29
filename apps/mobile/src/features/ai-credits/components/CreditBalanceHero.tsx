import { StyleSheet, View } from 'react-native';
import AnimatedPressable from '@/components/AnimatedPressable';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoHero } from '@/components/ui/MemoHero';
import { Momo } from '@/components/ui/Momo';
import { ChevronRight } from '@/core/icons/lucide';
import { useTranslation } from '@/core/i18n/useTranslation';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appIconSizes, appSpacing, appTextStyles } from '@/theme/designSystem';
import type { AiCreditBalance } from '../api/aiCredits.api';
import { AiCreditToken } from './AiCreditToken';

export function CreditBalanceHero({ balance, onDetails, confirming }: { confirming?: boolean; balance: AiCreditBalance; onDetails: () => void }) {
  const { t, language } = useTranslation('numberPeg');
  const { styles, theme } = useStyles();
  const locale = language === 'zh' ? 'zh-CN' : 'en-MY';
  const expiry = balance.nextExpiry && new Date(balance.nextExpiry);
  const soon = expiry && expiry.getTime() - Date.now() < 7 * 86_400_000;
  const hero = <MemoHero colors={[theme.heroHalo, theme.sunTint]} style={styles.hero}>
    <View style={styles.row}>
      <View style={styles.copy}>
        <Text accessibilityLiveRegion="polite" style={styles.label}>
          {confirming ? (language === 'zh' ? '正在确认付款…' : 'Confirming payment…') : t('aiCreditsAvailable')}
        </Text>
        <View style={styles.value}>
          <AiCreditToken size={appIconSizes.hero} />
          <Text style={styles.total} numberOfLines={1} adjustsFontSizeToFit>{balance.available.toLocaleString(locale)}</Text>
        </View>
        <View style={styles.link}>
          <Text style={styles.action}>{t('walletDetails')}</Text>
          <ChevronRight size={appIconSizes.medium} color={theme.violetDeep} />
        </View>
      </View>
      <Momo size={100} mood="happy" />
    </View>
    {soon && <Text style={styles.note}>{t('aiCreditsExpiryNotice', { date: expiry.toLocaleDateString(locale) })}</Text>}
  </MemoHero>;
  return <AnimatedPressable accessibilityRole="button" onPress={onDetails}>{hero}</AnimatedPressable>;
}

export function CreditDetails({ balance }: { balance: AiCreditBalance }) {
  const { t, language } = useTranslation('numberPeg');
  const { styles } = useStyles();
  const locale = language === 'zh' ? 'zh-CN' : 'en-MY';
  const cost = balance.courseWordCost ?? balance.textCost;
  const items = [
    { label: t('walletRewards'), amount: balance.rewards ?? 0 },
    { label: t('aiCreditsSubscription'), amount: balance.subscription },
    { label: t('walletPurchased'), amount: balance.purchased },
  ];
  return <>
    {items.map(item => <View key={item.label} style={styles.row}>
      <Text style={styles.caption}>{item.label}</Text>
      <Text style={styles.label}>{item.amount.toLocaleString(locale)}</Text>
    </View>)}
    {balance.nextExpiry && <Text style={styles.note}>{t('aiCreditsExpiryNotice', {
      date: new Date(balance.nextExpiry).toLocaleDateString(locale),
    })}</Text>}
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
  link: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.xs },
  action: { ...appTextStyles.menuTitle, color: theme.violetDeep, flexShrink: 1 },
}));
