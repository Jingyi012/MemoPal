import { RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from '@/core/i18n/useTranslation';
import { History } from '@/core/icons/lucide';
import AnimatedPressable from '@/components/AnimatedPressable';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoButton, MemoPage } from '@/components/ui/MemoPage';
import { QueryNotice, useOnline } from '@/components/ui/QueryNotice';
import { PlanSummaryRow } from '@/features/subscription/components/PlanSummaryRow';
import { usePlanOverview } from '@/features/subscription/hooks/usePlanOverview';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { CreditGoals } from '../components/CreditGoals';
import { CreditBalanceHero, CreditCosts } from '../components/CreditBalanceHero';

export default function AiCreditsScreen() {
  const { t } = useTranslation('numberPeg');
  const overview = usePlanOverview();
  const { balance, plan, syncing, confirming } = overview;
  const router = useRouter();
  const online = useOnline();
  const { theme, styles } = useStyles();
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    try { await overview.refresh(); }
    finally { setRefreshing(false); }
  };
  const data = balance.data;

  return <MemoPage title={t('aiCreditsTitle')} onBack={() => router.back()}
    actions={<AnimatedPressable accessibilityRole="button" style={styles.history}
      onPress={() => router.push('/ai-credit-activity' as Href)}>
      <History color={theme.violetDeep} size={appIconSizes.large} />
      <Text style={styles.link}>{t('planHistory')}</Text>
    </AnimatedPressable>}
    refreshControl={<RefreshControl enabled={online} refreshing={refreshing} onRefresh={onRefresh} />}>
    <QueryNotice sources={[balance, plan]} />
    {data && <>
      <CreditBalanceHero confirming={confirming} syncing={syncing} balance={data} />
      {data.purchasesEnabled && <MemoButton label={[t('planBuy'), t('planOnce')].join(' · ')}
        disabled={!online || syncing} onPress={() => router.push('/buy-ai-credits')} />}
      <PlanSummaryRow overview={overview} />
      <View style={styles.panel}>
        <Text accessibilityRole="header" style={styles.title}>{t('walletEarn')}</Text>
        <CreditGoals goals={data.goals ?? []} />
        <CreditCosts balance={data} />
      </View>
    </>}
  </MemoPage>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  history: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: appSpacing.xs },
  link: { ...appTextStyles.figmaLabel, color: theme.violetDeep },
  panel: { backgroundColor: theme.paper, padding: appSpacing.lgTight, borderRadius: appRadii.card, gap: appSpacing.sm },
  title: { ...appTextStyles.figmaHeading, color: theme.ink },
}));
