import { LevelUpModal } from '@/components/LevelUpModal';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoButton, MemoStat } from '@/components/ui/MemoPage';
import { Momo } from '@/components/ui/Momo';
import { useTranslation } from '@/core/i18n/useTranslation';
import { MemoAchievementShareButton } from '@/features/gamification/shared/components/MemoAchievementShareButton';
import { useMemoryReviewProgress, type PracticeAttempt } from '@/features/practice-attempts';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { CalendarDays, Check } from '@/core/icons/lucide';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

export function MemoRecallResult({ daily, title, result, firstTry, total, saving, failed, failureMessage, onRetrySave, onPrimary, primaryLabel, onHome, onWalk, walkLabel, onRoom, roomLabel, statLabels, children }: {
  daily: boolean; title: string; result?: PracticeAttempt;
  firstTry: number; total: number; saving: boolean; failed: boolean;
  onRetrySave: () => void; onPrimary: () => void; primaryLabel: string; onHome: () => void; onWalk?: () => void;
  failureMessage?: string; walkLabel?: string; children?: ReactNode;
  onRoom?: () => void; roomLabel?: string;
  statLabels?: { firstTry: string; needsPractice: string };
}) {
  const { styles, theme } = useStyles();
  const { t, language } = useTranslation('palace');
  const { t: review } = useTranslation('review');
  const { t: achievement } = useTranslation('achievements');
  const zh = language === 'zh';
  const [levelDismissed, setLevelDismissed] = useState(false);
  const progress = useMemoryReviewProgress(daily ? result?.memorySetId ?? '' : '');
  const level = result && result.currentLevel > result.previousLevel ? result.currentLevel : undefined;
  const recalled = result?.firstAttemptCorrectCount ?? firstTry;
  const attempted = result?.totalCount ?? total;
  const nextDate = result?.nextReviewAt ? new Date(result.nextReviewAt) : undefined;
  const dateLabel = nextDate && Number.isFinite(nextDate.getTime())
    ? nextDate.toLocaleDateString(zh ? 'zh' : undefined, { weekday: 'short', month: 'short', day: 'numeric' }) : undefined;
  const heading = daily ? review('reviewResultTitle') : t('recallResultTitle');
  const reviewedIds = new Set(result?.responses.map(response => response.memoryItemId));
  const reviewed = progress.data?.items.filter(item => reviewedIds.has(item.memoryItemId)) ?? [];
  const stageCount = reviewed.length === reviewedIds.size && reviewed.length
    ? Math.min(...reviewed.map(item => item.completedStages))
    : 0;

  return <View style={styles.result}>
    {level ? <LevelUpModal level={level} visible={!levelDismissed} onClose={() => setLevelDismissed(true)} /> : null}
    <View style={styles.hero}>
      <View style={styles.ring} />
      <Momo size={135} mood="excited" />
      <View style={styles.medal}><Check size={appIconSizes.display} color={theme.onSun} /></View>
    </View>
    <View style={styles.heading}>
      <Text style={styles.kicker}>{daily ? review('reviewResultEyebrow') : t('recallComplete').toUpperCase()}</Text>
      <Text accessibilityRole="header" style={styles.title}>{heading}</Text>
      <Text style={styles.body}>{title}</Text>
      <Text style={styles.body}>{recalled === attempted ? t('recallPerfectBody') : review('needsPracticeBody')}</Text>
    </View>
    <View style={styles.stats}>
      <MemoStat value={`${recalled}/${attempted}`} label={statLabels?.firstTry ?? t('recalledFirstTry')} />
      <MemoStat value={Math.max(0, attempted - recalled)} label={statLabels?.needsPractice ?? t('needsPractice')} tone={theme.goldStatTint} />
      {result ? <MemoStat value={`+${result.xpEarned}`} label="XP" tone={theme.skyTint} /> : null}
    </View>
    {daily && progress.data?.stageIntervalsDays.length ? <View style={styles.stats} accessibilityLabel={review('reviewIntervals')}>
      {progress.data.stageIntervalsDays.map((days, index) => <View key={days} style={[styles.interval, stageCount > index && styles.intervalDone]}
        accessible accessibilityLabel={review(days === 1 ? 'reviewIntervalAccessibilitySingular' : 'reviewIntervalAccessibilityPlural', { days })} accessibilityState={{ selected: stageCount > index }}>
        <Text style={styles.label}>{days}</Text>
        <Text style={styles.caption}>{review(days === 1 ? 'reviewIntervalDayUnitSingular' : 'reviewIntervalDayUnitPlural')}</Text>
      </View>)}
    </View> : null}
    {saving ? <Text accessibilityLiveRegion="polite" style={styles.body}>{t('savingProgress')}</Text> : null}
    {failed ? <View style={styles.error}>
      <Text accessibilityRole="alert" style={styles.label}>{failureMessage ?? t('progressNotSaved')}</Text>
      <MemoButton label={t('retrySave')} onPress={onRetrySave} />
    </View> : null}
    {dateLabel ? <View style={styles.schedule}>
      <CalendarDays size={23} color={theme.violetDeep} />
      <View style={styles.scheduleCopy}>
        <Text style={styles.label}>{t('nextReview')}</Text>
        <Text style={styles.body}>{dateLabel}</Text>
      </View>
    </View> : result ? <Text accessibilityLiveRegion="polite" style={styles.body}>{t('saved')}</Text> : null}
    {children}
    <View style={styles.actions}>
      <MemoButton label={primaryLabel} disabled={saving} onPress={onPrimary} />
      {onRoom && roomLabel ? <MemoButton secondary label={roomLabel} disabled={saving} onPress={onRoom} /> : null}
      {onWalk ? <MemoButton secondary label={walkLabel ?? t('walkAgain')} disabled={saving} onPress={onWalk} /> : null}
      {result ? <MemoAchievementShareButton label={achievement('achievementShareResultAction')}
        result={{ kind: daily ? 'review' : 'recall', recalled, total: attempted, xp: result.xpEarned }} /> : null}
      <MemoButton secondary label={t('backToHome')} disabled={saving} onPress={onHome} />
    </View>
  </View>;
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  result: { gap: appSpacing.md },
  hero: { alignItems: 'center', justifyContent: 'center', minHeight: 182 },
  ring: { position: 'absolute', width: 171, height: 171, borderRadius: appRadii.pill, backgroundColor: theme.heroHalo },
  medal: { position: 'absolute', top: 14, transform: [{ translateX: 68 }, { rotate: '7deg' }], width: 43, height: 43, borderRadius: appRadii.control, backgroundColor: theme.sun, alignItems: 'center', justifyContent: 'center' },
  heading: { alignItems: 'center', gap: appSpacing.fine },
  kicker: { color: theme.violetDeep, ...appTextStyles.eyebrow, textAlign: 'center' },
  title: { color: theme.ink, ...appTextStyles.title, textAlign: 'center' },
  label: { color: theme.ink, ...appTextStyles.figmaLabel },
  body: { color: theme.inkSoft, ...appTextStyles.figmaBody, textAlign: 'center' },
  caption: { color: theme.inkSoft, ...appTextStyles.figmaCaption },
  stats: { flexDirection: 'row', gap: appSpacing.smTight },
  interval: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', paddingVertical: appSpacing.smTight, borderRadius: appRadii.control, backgroundColor: theme.paper },
  intervalDone: { backgroundColor: theme.mintTint },
  schedule: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.compact, padding: appSpacing.mdPlus, borderRadius: appRadii.largeControl, backgroundColor: theme.mintTint },
  scheduleCopy: { flex: 1, gap: appSpacing.microPlus },
  error: { backgroundColor: theme.berryTint, padding: appSpacing.md, gap: appSpacing.sm, borderRadius: appRadii.largeControl },
  actions: { gap: appSpacing.xs },
}));
