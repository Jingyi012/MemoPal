import { AppText as Text } from '@/components/ui/AppText';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { ChevronRight, Image as ImageIcon, Sparkles } from '@/core/icons';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import AnimatedPressable from '@/components/AnimatedPressable';
import { useAiCredits } from '../hooks/useAiCredits';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { typography } from '@/theme/typography';
import { AiCreditToken } from './AiCreditToken';
import { useTranslation } from '@/core/i18n/useTranslation';

export function AiCreditBalanceLink({ compact = false }: { compact?: boolean }) {
  const balance = useAiCredits();
  const router = useRouter();
  const { styles, theme } = useStyles();
  const data = balance.data;
  const { t } = useTranslation('numberPeg');
  return (
    <AnimatedPressable accessibilityRole="button" accessibilityLabel={t('aiCreditsOpenWallet')}
      onPress={() => router.push('/ai-credits')} style={[styles.card, compact && styles.compactCard]}>
      <AiCreditToken size={compact ? 36 : 46} />
      <View style={styles.copy}>
        <View style={styles.titleRow}><Text style={styles.title}>{t('aiCreditsTitle')}</Text>
          {data?.nextExpiry && <View style={styles.expiringPill}><Text style={styles.expiringText}>{t('aiCreditsExpiring')}</Text></View>}
        </View>
        <Text style={styles.balance}>{balance.isPending ? '…' : data?.available ?? '—'} <Text style={styles.unit}>{t('aiCreditsAvailableShort')}</Text></Text>
        {!compact && <View style={styles.metaRow}>
          <View style={styles.meta}><Sparkles size={appIconSizes.tiny} color={theme.inkSoft} /><Text style={styles.metaText}>{data?.textCost ?? '—'} / {t('aiCreditsStory')}</Text></View>
          <View style={styles.meta}><ImageIcon size={appIconSizes.tiny} color={theme.inkSoft} /><Text style={styles.metaText}>{data?.imageCost ?? '—'} / {t('aiCreditsImage')}</Text></View>
        </View>}
      </View>
      <ChevronRight size={appIconSizes.xlarge} color={theme.inkSoft} />
    </AnimatedPressable>
  );
}

/** Small, persistent wallet affordance for page headers. */
export function AiCreditCoinButton() {
  const balance = useAiCredits();
  const router = useRouter();
  const { styles, theme } = useStyles();
  const { t } = useTranslation('numberPeg');
  const available = balance.data?.available;
  const displayBalance = balance.isPending ? '…' : available == null ? '—' : formatCompactCredits(available);

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={t('aiCreditsWalletAccessibility', { available: available ?? '…' })}
      onPress={() => router.push('/ai-credits')}
      pressedStyle={{ backgroundColor: theme.controlPressed }} style={styles.coinButton}>
      <AiCreditToken size={26} />
      <Text style={styles.coinType}>AI</Text>
      <Text style={styles.coinBalance}>{displayBalance}</Text>
    </AnimatedPressable>
  );
}

function formatCompactCredits(value: number) {
  if (value >= 1_000_000) return `${Math.floor(value / 100_000) / 10}m`;
  if (value >= 10_000) return `${Math.floor(value / 1_000)}k`;
  if (value >= 1_000) return `${Math.floor(value / 100) / 10}k`;
  return String(value);
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  coinButton: { minWidth: 78, height: 44, paddingHorizontal: appSpacing.sm, borderRadius: appRadii.control, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: appSpacing.xs, backgroundColor: 'transparent' },
  coinType: { color: theme.violetDeep, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  coinBalance: { color: theme.inkSoft, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaLabel.fontSize },
  card: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.md, minHeight: 76, padding: appSpacing.comfortable, borderRadius: appRadii.card, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.paper },
  compactCard: { minHeight: 58, paddingVertical: appSpacing.compact },
  copy: { flex: 1, minWidth: 0 }, titleRow: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.smTight },
  title: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.small.fontSize },
  balance: { color: theme.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.prompt.fontSize, lineHeight: appTextStyles.prompt.lineHeight, marginTop: appSpacing.microTight },
  unit: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize }, metaRow: { flexDirection: 'row', gap: appSpacing.md, marginTop: appSpacing.fine },
  meta: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.xs }, metaText: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize },
  expiringPill: { borderRadius: appRadii.pill, paddingHorizontal: appSpacing.tight, paddingVertical: appSpacing.microPlus, backgroundColor: theme.sunTint }, expiringText: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, letterSpacing: 0.4 },
}));
