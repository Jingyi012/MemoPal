import { useRouter } from 'expo-router';
import { MemoShortcutGroup } from '@/components/ui/MemoShortcut';
import { StyleSheet, View } from 'react-native';
import AnimatedPressable from '@/components/AnimatedPressable';
import { AppText as Text } from '@/components/ui/AppText';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { QueryNotice } from '@/components/ui/QueryNotice';
import { useTranslation } from '@/core/i18n/useTranslation';
import { ChevronRight } from '@/core/icons/lucide';
import { AiCreditToken } from '@/features/ai-credits/components/AiCreditToken';
import { usePlanOverview } from '@/features/subscription/hooks/usePlanOverview';
import { PlanSummaryRow } from '@/features/subscription/components/PlanSummaryRow';

export function ProfilePlan() {
  const overview = usePlanOverview();
  const { plan, balance, syncing } = overview;
  const { theme, styles } = useStyles();
  const { t, language } = useTranslation('numberPeg');
  const router = useRouter();
  const amount = balance.data?.available.toLocaleString(language === 'zh' ? 'zh-CN' : 'en-MY');
  return <>
    {(balance.isError || plan.isError) && <QueryNotice sources={[balance, plan]} />}
    <MemoShortcutGroup>
      <PlanSummaryRow overview={overview} />
      <View style={styles.row}>
        <AnimatedPressable accessibilityRole="button" style={styles.wallet} onPress={() => router.push('/ai-credits')}>
          <AiCreditToken size={34} />
          <View style={styles.copy}>
            <Text style={styles.label}>{t('aiCreditsTitle')}</Text>
            <Text style={styles.amount}>{syncing ? '…' : amount ?? '—'}</Text>
          </View>
          <ChevronRight size={appIconSizes.medium} color={theme.inkSoft} />
        </AnimatedPressable>
        {balance.data?.purchasesEnabled && <AnimatedPressable accessibilityRole="button" disabled={syncing} style={styles.buy}
          onPress={() => router.push('/buy-ai-credits')}>
          <Text style={styles.link}>{t('planBuy')}</Text>
        </AnimatedPressable>}
      </View>
    </MemoShortcutGroup>
  </>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: appSpacing.md, gap: appSpacing.md },
  wallet: { flex: 1, minHeight: 68, flexDirection: 'row', gap: appSpacing.sm, alignItems: 'center' },
  copy: { flexShrink: 1 },
  label: { ...appTextStyles.figmaCaption, color: theme.inkSoft },
  amount: { ...appTextStyles.figmaLabel, color: theme.ink },
  buy: { minHeight: 44, maxWidth: '42%', justifyContent: 'center', paddingHorizontal: appSpacing.md, borderRadius: appRadii.control, backgroundColor: theme.mintTint },
  link: { ...appTextStyles.figmaLabel, color: theme.violetDeep },
}));
