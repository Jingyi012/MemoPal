export type AchievementShare =
  | { kind: 'guest'; words: number; recalled: number; total: number }
  | { kind: 'recall' | 'review'; recalled: number; total: number; xp: number }
  | { kind: 'lesson'; solved: number; total: number };

export type AchievementShareTextKey =
  | 'achievementShareGuestHeading'
  | 'achievementShareLessonHeading'
  | 'achievementShareReviewHeading'
  | 'achievementShareRecallHeading'
  | 'achievementShareMetricSolved'
  | 'achievementShareMetricRecalled'
  | 'achievementShareMetricFirstTry'
  | 'achievementShareSummary'
  | 'achievementShareXpSentence'
  | 'achievementShareMadeWith';
export type AchievementShareText = (key: AchievementShareTextKey, values?: Record<string, string | number>) => string;

export function achievementShareCopy(result: AchievementShare, t: AchievementShareText) {
  const ratio = `${'recalled' in result ? result.recalled : result.solved}/${result.total}`;
  const heading = result.kind === 'guest'
    ? t('achievementShareGuestHeading', { words: result.words })
    : result.kind === 'lesson'
      ? t('achievementShareLessonHeading')
      : result.kind === 'review'
        ? t('achievementShareReviewHeading')
        : t('achievementShareRecallHeading');
  const metricLabel = result.kind === 'lesson'
    ? t('achievementShareMetricSolved')
    : result.kind === 'guest' ? t('achievementShareMetricRecalled') : t('achievementShareMetricFirstTry');
  const xp = 'xp' in result ? result.xp : undefined;
  const xpSentence = xp === undefined ? '' : t('achievementShareXpSentence', { xp });
  const summary = t('achievementShareSummary', { heading, metricLabel, ratio, xpSentence });
  return { heading, metricLabel, ratio, xp, summary, madeWith: t('achievementShareMadeWith') };
}
