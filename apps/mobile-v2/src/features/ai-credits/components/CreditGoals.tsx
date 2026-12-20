import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppText as Text } from '@/components/ui/AppText';
import { UsersRound } from '@/core/icons/lucide';
import { MemoMenuRow } from '@/components/ui/MemoPage';
import { useTranslation } from '@/core/i18n/useTranslation';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appIconSizes, appSpacing, appTextStyles } from '@/theme/designSystem';

import type { CreditGoal } from '../api/aiCredits.api';
import { AiCreditToken } from './AiCreditToken';

export function useRewardLabels(): Record<string, string> {
  const { t } = useTranslation('numberPeg');
  return {
    welcome: t('walletWelcome'), onboarding: t('walletOnboarding'), firstRecall: t('walletFirstRecall'),
    firstCourse: t('walletFirstCourse'), firstReview: t('walletFirstReview'), achievement: t('walletAchievement'),
    sevenDays: t('walletSevenDays'), thirtyDays: t('walletThirtyDays'), subscription: t('walletSubscription'),
    purchase: t('walletPurchase'),
  };
}

export function CreditGoals({ goals, onClose }: { goals: CreditGoal[]; onClose: () => void }) {
  const { t } = useTranslation('numberPeg');
  const labels = useRewardLabels();
  const { styles } = useStyles();
  const router = useRouter();
  const available = goals.filter(goal => !goal.earned && labels[goal.key]);
  return <>
    {available.map(goal => <View key={goal.key} style={styles.row}>
      <Text style={styles.name}>{labels[goal.key]}</Text>
      {goal.target > 1 && <Text style={styles.progress}>{goal.progress}/{goal.target}</Text>}
      <Text style={styles.value}>+{goal.amount}</Text>
      <AiCreditToken size={appIconSizes.xlargePlus} />
    </View>)}
    <MemoMenuRow embedded icon={UsersRound} title={t('walletInvite')} onPress={() => {
      onClose();
      router.push('/referral');
    }} />
  </>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: appSpacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth, borderColor: theme.line },
  name: { flex: 1, ...appTextStyles.menuTitle, color: theme.ink },
  value: { ...appTextStyles.figmaLabel, color: theme.violetDeep },
  progress: { ...appTextStyles.figmaBody, color: theme.inkSoft },
}));
