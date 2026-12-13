import type { Milestone } from '../types/milestone';
import type { User } from '@/features/profile/types/users';

export type MilestoneTranslate = (key:
  | 'firstRecallTitle' | 'firstRecallBody' | 'levelFiveTitle' | 'levelFiveBody'
  | 'practiceFiveTitle' | 'practiceFiveBody' | 'streakThreeTitle' | 'streakThreeBody'
  | 'wordsTwentyTitle' | 'wordsTwentyBody') => string;

export function getMilestoneCopy(milestone: Milestone, t: MilestoneTranslate) {
  switch (milestone.key) {
    case 'first_recall': return { title: t('firstRecallTitle'), description: t('firstRecallBody') };
    case 'practice_5': return { title: t('practiceFiveTitle'), description: t('practiceFiveBody') };
    case 'words_20': return { title: t('wordsTwentyTitle'), description: t('wordsTwentyBody') };
    case 'streak_3': return { title: t('streakThreeTitle'), description: t('streakThreeBody') };
    case 'level_5': return { title: t('levelFiveTitle'), description: t('levelFiveBody') };
    default: return { title: milestone.title, description: milestone.description };
  }
}

export function milestoneAccountProgress(milestone: Pick<Milestone, 'conditionType' | 'conditionValue'>,
  user: Pick<User, 'level' | 'totalXp' | 'stats'> | null | undefined) {
  const { conditionType, conditionValue } = milestone;
  const values: Record<Milestone['conditionType'], number | undefined> = {
    level: user?.level,
    lessons_completed: user?.stats?.lessonsCompleted,
    words_learned: user?.stats?.wordsLearned,
    streak_days: user?.stats?.currentStreak,
    longest_streak: user?.stats?.longestStreak,
    xp_earned: user?.totalXp,
    total_xp: user?.totalXp,
  };
  const current = values[conditionType];
  if (current === undefined || !Number.isFinite(current)) return null;
  const target = Math.max(1, conditionValue);
  return { current: Math.max(0, Math.min(target, current)), target };
}
