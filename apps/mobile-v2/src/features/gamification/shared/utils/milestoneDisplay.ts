import type { Milestone } from '../types/milestone';
import type { User } from '@/features/profile/types/users';

export type MilestoneTranslate = (key:
  | 'firstRecallTitle' | 'firstRecallBody' | 'levelFiveTitle' | 'levelFiveBody'
  | 'practiceFiveTitle' | 'practiceFiveBody' | 'streakThreeTitle' | 'streakThreeBody'
  | 'wordsTwentyTitle' | 'wordsTwentyBody') => string;

// Only localize the built-in copy while it still matches the administrator's definition.
const defaults: Record<string, [string, string, string, number]> = {
  first_recall: ['First recall', 'Complete your first recall session.', 'lessons_completed', 1],
  practice_5: ['Finding a rhythm', 'Complete five practice sessions.', 'lessons_completed', 5],
  words_20: ['Twenty memories stronger', 'Practice twenty different memory items.', 'words_learned', 20],
  streak_3: ['Three-day spark', 'Practice on three days in a row.', 'streak_days', 3],
  level_5: ['Memory explorer', 'Reach Level 5.', 'level', 5],
};

export function getMilestoneCopy(milestone: Milestone, t: MilestoneTranslate) {
  const original = defaults[milestone.key];
  if (original && milestone.title && (milestone.title !== original[0] || milestone.description !== original[1]
    || milestone.conditionType !== original[2] || milestone.conditionValue !== original[3])) {
    return { title: milestone.title, description: milestone.description };
  }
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

export function lockedMilestoneIds(list: readonly Milestone[]) {
  return list.filter(item => !item.isDeleted && !item.achievedAt).map(item => item.id);
}

export function newlyEarned(list: readonly Milestone[], lockedBefore: readonly string[]) {
  const locked = new Set(lockedBefore);
  return list.filter(item => locked.has(item.id) && !item.isDeleted && !!item.achievedAt);
}
