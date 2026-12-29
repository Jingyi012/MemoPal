import { StripeManagementButton } from './StripeManagementButton';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import AnimatedPressable from '@/components/AnimatedPressable';
import { AppText as Text } from '@/components/ui/AppText';
import { Crown, ChevronRight } from '@/core/icons/lucide';
import { useTranslation } from '@/core/i18n/useTranslation';
import type { usePlanOverview } from '../hooks/usePlanOverview';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { planSummary } from '../utils/planSummary';

export function PlanSummaryRow({ overview }: { overview: ReturnType<typeof usePlanOverview> }) {
  const { t, language } = useTranslation('numberPeg');
  const { plan: { data: plan }, balance: { data: balance }, refresh, syncing } = overview;
  const { styles, theme } = useStyles();
  const router = useRouter();
  const locale = language === 'zh' ? 'zh-CN' : 'en-MY';
  if (syncing) return <View style={[styles.row, styles.free]}>
    <Text accessibilityLiveRegion="polite" style={styles.title}>{t('planSyncing')}</Text>
  </View>;
  const state = planSummary(plan, balance?.premiumActive);
  const free = state === 'free';
  const title = {
    active: t('planActive'), ending: t('planEnding'), trial: t('planTrial'), payment: t('planDue'),
    free: t('planFree'), unknown: 'Premium',
  }[state];
  const action = free ? t('planUpgrade') : state === 'unknown' ? t('planDetails') : t('planManage');
  const date = plan?.expiresAt && new Date(plan.expiresAt).toLocaleDateString(locale);
  const detail = free && balance?.monthlyCredits
    ? t('planMonthly', { count: balance.monthlyCredits.toLocaleString(locale) })
    : date && (state === 'active' || state === 'trial' || state === 'ending')
      ? t(plan?.autoRenew ? 'planRenews' : 'planEnds', { date })
      : undefined;

  const directManage = plan?.provider === 'stripe' && (plan.isPremium || state === 'payment');
  const openPlan = () => router.push('/premium');
  const info = <>
    <View style={styles.icon}><Crown size={appIconSizes.xlarge} color={theme.violetDeep} /></View>
    <View style={styles.copy}>
      <Text style={styles.title}>{title}</Text>
      {detail && <Text style={styles.detail}>{detail}</Text>}
    </View>
  </>;
  if (directManage) return <View style={[styles.row, styles.premium]}>
    <AnimatedPressable accessibilityRole="button" style={styles.info} onPress={openPlan}>
      {info}
      <ChevronRight size={appIconSizes.medium} color={theme.violetDeep} />
    </AnimatedPressable>
    <View style={styles.manage}>
      <StripeManagementButton compact onReturn={refresh} />
    </View>
  </View>;
  return <AnimatedPressable accessibilityRole="button" onPress={openPlan}
    style={[styles.row, free ? styles.free : styles.premium]}>
    {info}
    <View style={[styles.action, free && styles.upgrade]}>
      <Text style={[styles.actionLabel, free && styles.upgradeLabel]}>{action}</Text>
      {!free && <ChevronRight size={appIconSizes.medium} color={theme.violetDeep} />}
    </View>
  </AnimatedPressable>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm, padding: appSpacing.md,
    minHeight: 72, borderRadius: appRadii.card },
  info: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm, minHeight: 44 },
  manage: { maxWidth: '42%' },
  free: { backgroundColor: theme.mintTint },
  premium: { backgroundColor: theme.sunTint },
  icon: { width: 38, height: 38, borderRadius: appRadii.pill, backgroundColor: theme.paper, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, gap: appSpacing.xs },
  title: { ...appTextStyles.figmaLabel, color: theme.ink },
  detail: { ...appTextStyles.figmaCaption, color: theme.inkSoft },
  action: { flexDirection: 'row', alignItems: 'center', maxWidth: '44%', minHeight: 44 },
  upgrade: { paddingHorizontal: appSpacing.md, backgroundColor: theme.violetDeep, borderRadius: appRadii.control },
  actionLabel: { ...appTextStyles.figmaLabel, flexShrink: 1, color: theme.violetDeep, textAlign: 'center' },
  upgradeLabel: { color: theme.paper },
}));
