import { View } from 'react-native';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoHero } from '@/components/ui/MemoHero';
import { useGamificationRules } from '@/features/gamification/shared/hooks/useGamificationRules';
import { Crown, Star } from '@/core/icons/lucide';
import { useTranslation } from '@/core/i18n/useTranslation';
import { MemoAchievementBadge } from '@/features/gamification/achievements/components/MemoAchievementBadge';
import { useMilestones } from '@/features/gamification/shared/hooks/useMilestones';
import { getMilestoneCopy, newlyEarned } from '@/features/gamification/shared/utils/milestoneDisplay';
import { appSpacing, appTextStyles } from '@/theme/designSystem';
import type { RecallReward } from '../services/submitRoomRecall';
import { LearningArrival, useLearningStyles } from './LearningUi';

export function LearningRewards({ reward }: { reward: RecallReward }) {
  const { theme } = useLearningStyles();
  const { language, t } = useTranslation('achievements');
  const { query, milestones } = useMilestones();
  const zh = language === 'zh';
  const earned = query.isSuccess ? newlyEarned(milestones, reward.lockedBefore ?? []) : [];
  const { progress } = useGamificationRules(reward.totalXp);
  const promoted = reward.currentLevel > reward.previousLevel;
  const Icon = promoted ? Crown : Star;
  const source = reward.xpSourceType;
  const reason = source === 'memory_learned' ? (zh ? '首次回想' : 'First recall')
    : source === 'due_review_completed' ? (zh ? '按时复习' : 'Scheduled review') : (zh ? '额外练习' : 'Extra practice');
  if (!promoted && reward.xpEarned <= 0 && !earned.length) return null;
  return <MemoHero colors={[theme.sunTint, theme.mintTint]} style={{ padding: appSpacing.md, gap: appSpacing.sm }}>
    {(promoted || reward.xpEarned > 0) && <View accessible accessibilityLiveRegion="polite"
      style={{ flexDirection: 'row', gap: appSpacing.sm, alignItems: 'center' }}>
      <Icon size={promoted ? 40 : 24} color={theme.violetDeep} />
      <View style={{ flex: 1 }}>
        {promoted && <Text style={[appTextStyles.sectionTitle, { color: theme.ink }]}>
          {zh ? '升级啦！' : 'Level up! '}{reward.previousLevel} → {reward.currentLevel}
        </Text>}
        {reward.xpEarned > 0 && <Text style={[appTextStyles.figmaLabel, { color: theme.violetDeep }]}>{reason} · +{reward.xpEarned} XP</Text>}
      </View>
    </View>}
    {progress && progress.currentLevel === reward.currentLevel && !promoted && reward.xpEarned > 0 &&
      <Text style={[appTextStyles.figmaCaption, { color: theme.inkSoft }]}>
        {zh ? '再获 ' + progress.remaining + ' XP 升至 ' + (reward.currentLevel + 1) + ' 级'
          : progress.remaining + ' XP to level ' + (reward.currentLevel + 1)}
      </Text>}
    {earned.map(item => <LearningArrival key={item.id}>
      <View accessible accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: appSpacing.md }}>
        <MemoAchievementBadge size={64} earned milestone={item} />
        <View style={{ flex: 1 }}>
          <Text style={[appTextStyles.eyebrow, { color: theme.violetDeep }]}>{zh ? '新徽章解锁' : 'BADGE UNLOCKED'}</Text>
          <Text style={[appTextStyles.figmaHeading, { color: theme.ink }]}>{getMilestoneCopy(item, t).title}</Text>
        </View>
      </View>
    </LearningArrival>)}
  </MemoHero>;
}
