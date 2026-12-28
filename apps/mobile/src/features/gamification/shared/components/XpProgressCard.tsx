import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText as Text } from '@/components/ui/AppText';
import { Star, ChevronDown, ChevronUp } from '@/core/icons/lucide';
import { useTranslation } from '@/core/i18n/useTranslation';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appIconSizes, appRadii, appSpacing, appTextStyles, appShadows } from '@/theme/designSystem';
import type { useGamificationRules } from '../hooks/useGamificationRules';

export function XpProgressCard({ xp, model }: { xp: number; model: ReturnType<typeof useGamificationRules> }) {
  const { styles, theme } = useStyles();
  const { t, language } = useTranslation('home');
  const [open, setOpen] = useState(false);
  const { progress, rules } = model;
  const zh = language === 'zh';
  const Arrow = open ? ChevronUp : ChevronDown;
  const { memoryLearnedXp, dueReviewXp, extraPracticeXp, extraPracticeDailyLimit, perfectRecallBonus } = rules ?? {};
  const rows = [
    [zh ? '每组词首次完成回想' : 'First recall of each set', memoryLearnedXp],
    [zh ? '首次或到期回想全对奖励' : 'Perfect first or due recall bonus', perfectRecallBonus ?? 0],
    [zh ? '完成到期复习' : 'Complete a due review', dueReviewXp],
    [zh ? '提前练习 · 每组每天 ' + extraPracticeDailyLimit + ' 次' : 'Early practice · ' + extraPracticeDailyLimit + ' per set daily', extraPracticeDailyLimit ? extraPracticeXp : 0],
  ];
  return <View style={styles.panel}>
    <Pressable accessibilityRole="button" disabled={!progress} accessibilityState={{ expanded: open, disabled: !progress }}
      style={styles.header} onPress={() => setOpen(value => !value)}>
      <View style={styles.star}><Star size={appIconSizes.xlarge} color="#D79E1C" fill="#D79E1C" /></View>
      <View style={styles.copy}>
        <Text style={styles.label}>{xp} XP</Text>
        <Text style={styles.detail}>{progress ? t('dashboardNextLevel', { level: progress.currentLevel, xp: progress.remaining }) : t('dashboardXpEncouragement')}</Text>
        {progress && <View style={styles.track} accessibilityRole="progressbar" accessibilityLabel={t('dashboardLevelProgress')}
          accessibilityValue={{ min: 0, max: 100, now: progress.progress }}>
          <View style={[styles.fill, { width: `${progress.progress}%` }]} />
        </View>}
      </View>
      {progress && <Arrow size={appIconSizes.large} color={theme.violetDeep} />}
    </Pressable>
    {open && progress && <View style={styles.details}>
      <View style={styles.line}><Text style={styles.detail}>{zh ? '本级进度' : 'Level progress'}</Text>
        <Text style={styles.amount}>{progress.earned} / {progress.levelWindowXp} XP</Text></View>
      {rows.filter(([, value]) => value).map(([name, value]) => <View key={name} style={styles.line}>
        <Text style={[styles.detail, styles.flex]}>{name}</Text><Text style={styles.amount}>+{value} XP</Text>
      </View>)}
    </View>}
  </View>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  panel: { ...appShadows.panel, backgroundColor: theme.paper, borderRadius: appRadii.r19, paddingHorizontal: appSpacing.comfortable },
  header: { minHeight: 75, flexDirection: 'row', alignItems: 'center', paddingVertical: appSpacing.mdTight, gap: appSpacing.smTight },
  star: { width: 37, height: 37, alignItems: 'center', justifyContent: 'center', borderRadius: appRadii.filterChip, backgroundColor: theme.sunTint },
  copy: { flex: 1, gap: appSpacing.micro },
  flex: { flex: 1 },
  label: { ...appTextStyles.figmaLabel, color: theme.ink },
  detail: { ...appTextStyles.menuSubtitle, color: theme.inkSoft },
  amount: { ...appTextStyles.menuTitle, color: theme.violetDeep },
  details: { gap: appSpacing.sm, paddingVertical: appSpacing.md, borderTopWidth: 1, borderColor: theme.line },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: appSpacing.sm },
  track: { height: 6, marginTop: appSpacing.fine, borderRadius: appRadii.r5, backgroundColor: theme.line, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: appRadii.r5, backgroundColor: theme.sun },
}));
