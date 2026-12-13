import { MemoTabs } from '@/components/ui/MemoTabs';
import { AppText as Text } from '@/components/ui/AppText';
import { CalendarDays } from '@/core/icons/lucide';
import { MemoMenuRow, MemoPage, MemoStat, MemoStatus } from '@/components/ui/MemoPage';
import { useAuth } from '@/contexts/AuthProvider';
import { usePracticeActivity, usePracticeStats } from '@/features/practice-attempts';
import {appRadii, appShadows, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { useTranslation } from '@/core/i18n/useTranslation';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { activityCountsByDay, localDayKey } from '../utils/learningCalendar';

export default function MemoStatisticsScreen() {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  if (!user) return <Redirect href="/login" />;
  return <Statistics key={user.id} />;
}

function Statistics() {
  const { styles, theme } = useStyles();
  const { language, t } = useTranslation('achievements');
  const router = useRouter();
  const [today] = useState(() => new Date());
  const dateAt = (offset: number) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
  const stats = usePracticeStats();
  const activity = usePracticeActivity(dateAt(-6).toISOString(), dateAt(1).toISOString());
  const counts = activityCountsByDay(activity.data ?? []);
  const [kind, setKind] = useState<'lesson' | 'review' | 'practice'>('lesson');
  const labels = { lesson: t('calendarLessons'), review: t('calendarReviews'), practice: t('calendarPractice') };
  const week = Array.from({ length: 7 }, (_, index) => {
    const date = dateAt(index - 6);
    return { date, total: counts.get(localDayKey(date))?.[kind] ?? 0 };
  });
  const maxTotal = Math.max(1, ...week.map(day => day.total));
  const accuracy = stats.data?.firstAttemptRecallPercent;

  return <MemoPage title={t('statisticsTitle')} eyebrow={t('statisticsEyebrow')}
    onBack={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/achievements')}>
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>{t('statisticsPracticeResults')}</Text>
      {stats.isError ? <MemoStatus message={t('statisticsLoadError')} retry={() => void stats.refetch()} />
        : stats.isPending ? <MemoStatus loading={!stats.isPaused} message={stats.isPaused ? t('statisticsConnect') : t('statisticsLoading')} />
          : stats.data ? <>
            <View style={styles.totals}>
              <MemoStat label={t('statisticsSessionsCompleted')} value={stats.data.sessionsCompleted} />
              <MemoStat label={t('statisticsMemoriesPracticed')} value={stats.data.wordsLearned} tone={theme.sunTint} />
            </View>
            {accuracy !== undefined && stats.data.sessionsCompleted > 0 ? <>
              <View style={styles.metric}><Text style={styles.label}>{t('statisticsFirstAttemptRecall')}</Text><Text style={styles.label}>{accuracy}%</Text></View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${accuracy}%` }]} />
              </View>
            </> : <Text style={styles.body}>{t('statisticsPracticePrompt')}</Text>}
          </> : null}
    </View>
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>{t('lastWeek')}</Text>
      <MemoTabs selected={kind} onChange={setKind} labels={labels} />
      {activity.isError ? <MemoStatus message={t('statisticsReviewLoadError')} retry={() => void activity.refetch()} />
        : activity.isPending ? <MemoStatus loading={!activity.isPaused} message={activity.isPaused ? t('statisticsReviewConnect') : t('statisticsReviewLoading')} /> : <>
          <Text style={styles.label}>{labels[kind]} · {week.reduce((sum, day) => sum + day.total, 0)}   /   {t('activeDays')} · {week.filter(day => day.total).length}</Text>
          <View style={styles.chart}>
            {week.map(({ date, total }) => <View key={localDayKey(date)} accessible accessibilityRole="image"
              accessibilityLabel={`${date.toLocaleDateString(language)}, ${labels[kind]} ${total}`}
              style={styles.day}>
              <Text style={styles.caption}>{total}</Text>
              <View style={styles.column}>
                {total > 0 ? <LinearGradient colors={[theme.violet, theme.violetDeep]} style={[styles.bar, { height: `${total / maxTotal * 100}%` }]} /> : <View style={styles.zero} />}
              </View>
              <Text style={styles.caption}>{language === 'zh' ? '日一二三四五六'[date.getDay()] : date.toLocaleDateString(language, { weekday: 'narrow' })}</Text>
            </View>)}
          </View>
        </>}
    </View>
    <MemoMenuRow title={t('calendarTitle')} icon={CalendarDays} tone={theme.skyTint} onPress={() => router.push('/learning-calendar')} />
  </MemoPage>;
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  card: { ...appShadows.panel, padding: appSpacing.lg, gap: appSpacing.compact, borderRadius: appRadii.r22, backgroundColor: theme.paper },
  heading: { ...appTextStyles.sectionTitle, color: theme.ink },
  label: { ...appTextStyles.figmaLabel, color: theme.ink },
  caption: { ...appTextStyles.figmaCaption, color: theme.inkSoft },
  body: { ...appTextStyles.figmaBody, color: theme.inkSoft },
  totals: { flexDirection: 'row', gap: appSpacing.sm },
  metric: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: appSpacing.xs },
  track: { height: 8, borderRadius: appRadii.small, backgroundColor: theme.line, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: appRadii.small, backgroundColor: theme.violet },
  chart: { flexDirection: 'row', gap: appSpacing.tight },
  day: { flex: 1, minWidth: 0, alignItems: 'center', gap: appSpacing.xs },
  column: { height: 100, width: '100%', justifyContent: 'flex-end' },
  bar: { minHeight: 4, borderTopLeftRadius: appRadii.r7, borderTopRightRadius: appRadii.r7, borderBottomLeftRadius: appRadii.r3, borderBottomRightRadius: appRadii.r3 },
  zero: { height: 2, backgroundColor: theme.line },
}));
