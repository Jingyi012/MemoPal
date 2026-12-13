import { AppText as Text } from '@/components/ui/AppText';
import { MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { usePracticeActivity } from '@/features/practice-attempts';
import { useAuth } from '@/contexts/AuthProvider';
import {appIconSizes, appRadii, appTextStyles, appSpacing} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { Redirect, useRouter } from 'expo-router';
import { ChevronLeft, ChevronRight } from '@/core/icons/lucide';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { activityCountsByDay, activityKinds, calendarWeeks, emptyActivityCounts, localDayKey } from '../utils/learningCalendar';
import { useTranslation } from '@/core/i18n/useTranslation';

export default function MemoCalendarScreen() {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  if (!user) return <Redirect href="/login" />;
  return <Calendar key={user.id} />;
}

function Calendar() {
  const { styles, theme } = useStyles();
  const { language, t } = useTranslation('achievements');
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const now = new Date();
  const currentMonth = now.getMonth() === month.getMonth() && now.getFullYear() === month.getFullYear();
  const [picked, setSelected] = useState<number | null>(null);
  const end = new Date(month.getFullYear(), month.getMonth() + 1, 1);
  const activity = usePracticeActivity(month.toISOString(), end.toISOString());
  const counts = activityCountsByDay(activity.data ?? []);
  const date = (day: number) => new Date(month.getFullYear(), month.getMonth(), day);
  const selected = picked ?? (currentMonth ? now.getDate() : calendarWeeks(month).flat().reverse()
    .find(day => day && counts.has(localDayKey(date(day)))) ?? 1);
  const move = (delta: number) => {
    setSelected(null);
    setMonth((previous) => new Date(previous.getFullYear(), previous.getMonth() + delta, 1));
  };
  const label = language === 'zh' ? `${month.getFullYear()}年${month.getMonth()+1}月` : month.toLocaleDateString(language, { month: 'long', year: 'numeric' });
  const dayLabel = (day: number) => language === 'zh' ? `${month.getMonth()+1}月${day}日` : date(day).toLocaleDateString(language, { month: 'long', day: 'numeric', year: 'numeric' });
  const weekdays = Array.from({ length: 7 }, (_, index) =>
    new Date(2024, 0, 1 + index),
  ).map(day => ({
    short: language === 'zh' ? '日一二三四五六'[day.getDay()] : day.toLocaleDateString(language, { weekday: 'narrow' }),
    full: language === 'zh' ? '星期' + '日一二三四五六'[day.getDay()] : day.toLocaleDateString(language, { weekday: 'long' }),
  }));
  const activityLabel = (kind: typeof activityKinds[number], count: number) => {
    const key = kind === 'lesson'
      ? count === 1 ? 'calendarLessonCountOne' : 'calendarLessonCountMany'
      : kind === 'review'
        ? count === 1 ? 'calendarReviewCountOne' : 'calendarReviewCountMany'
        : count === 1 ? 'calendarPracticeCountOne' : 'calendarPracticeCountMany';
    return t(key, { count });
  };
  const selectedCounts = counts.get(localDayKey(date(selected))) ?? emptyActivityCounts;
  const legend = {
    lesson: { color: theme.violetDeep, label: t('calendarLessons') },
    review: { color: theme.sunDeep, label: t('calendarReviews') },
    practice: { color: theme.skyDeep, label: t('calendarPractice') },
  } as const;
  const grid = <View style={styles.grid}>
    <View style={styles.week}>{weekdays.map(day => <View key={day.full} style={styles.cell}>
      <Text style={styles.caption} accessibilityLabel={day.full}>{day.short}</Text>
    </View>)}</View>
    {calendarWeeks(month).map((week, index) => <View key={index} style={styles.week}>
      {week.map((day, column) => {
        if (day === null) return <View key={column} style={styles.cell} />;
        const daily = counts.get(localDayKey(date(day))) ?? emptyActivityCounts;
        const kinds = activityKinds.filter(kind => daily[kind] > 0);
        return <Pressable key={column} accessibilityRole="button" accessibilityLabel={dayLabel(day)}
          accessibilityHint={kinds.length ? kinds.map(kind => activityLabel(kind, daily[kind])).join(language === 'zh' ? '，' : ', ') : undefined}
          accessibilityState={{ selected: day === selected }} onPress={() => setSelected(day)} style={styles.cell}>
          <View style={[styles.date, kinds.length > 0 && styles.active, day === selected && styles.selected]}>
            <Text style={styles.caption}>{day}</Text>
            {kinds.length ? <View style={styles.markers}>{kinds.map(kind => <View key={kind} style={[styles.dot, { backgroundColor: legend[kind].color }]} />)}</View> : null}
          </View>
        </Pressable>;
      })}
    </View>)}
  </View>;

  return <MemoPage title={t('calendarTitle')}
    onBack={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/achievements')}>
    <View style={styles.navigation}>
      <Text style={styles.label}>{t('activeDays')} · {activity.isSuccess ? counts.size : '—'}</Text>
      <Pressable accessibilityRole="button" style={styles.today} onPress={() => {
        setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
        setSelected(null);
      }}><Text style={styles.label}>{t('todayButton')}</Text></Pressable>
    </View>
    <View style={[styles.calendar, width < 370 && styles.compact]}>
      <View style={styles.navigation}>
        <Pressable style={styles.arrow} accessibilityRole="button" accessibilityLabel={t('calendarPreviousMonth')} onPress={() => move(-1)}><ChevronLeft size={appIconSizes.xlargePlus} color={theme.ink} /></Pressable>
        <Text style={styles.label}>{label}</Text>
        <Pressable disabled={currentMonth} style={styles.arrow} accessibilityRole="button" accessibilityLabel={t('calendarNextMonth')} onPress={() => move(1)}><ChevronRight size={appIconSizes.xlargePlus} color={currentMonth ? theme.line : theme.ink} /></Pressable>
      </View>
      {width < 320 ? <ScrollView horizontal keyboardShouldPersistTaps="handled">{grid}</ScrollView> : grid}
    </View>
    {activity.isError ? <MemoStatus message={t('calendarLoadError')} retry={() => void activity.refetch()} />
      : activity.isPending ? <MemoStatus loading={!activity.isPaused} message={activity.isPaused ? t('calendarConnect') : t('calendarLoading')} /> : <>
        <View style={styles.legend}>{activityKinds.map(kind => <View key={kind} style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: legend[kind].color }]} /><Text style={styles.caption}>{legend[kind].label}</Text>
        </View>)}</View>
        <View accessibilityLiveRegion="polite" style={styles.detail}>
          <Text accessibilityRole="header" style={styles.label}>{dayLabel(selected)}</Text>
          <Text style={styles.body}>{activityKinds.some(kind => selectedCounts[kind]) ? activityKinds
            .filter(kind => selectedCounts[kind])
            .map(kind => activityLabel(kind, selectedCounts[kind])).join(' · ') : t('calendarNoActivity')}</Text>
        </View>
      </>}
  </MemoPage>;
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  today: { minHeight: 44, justifyContent: 'center', paddingHorizontal: appSpacing.lg, borderRadius: appRadii.control, backgroundColor: theme.mintTint },
  calendar: { padding: appSpacing.sm, borderRadius: appRadii.hero, backgroundColor: theme.paper },
  compact: { marginHorizontal: -appSpacing.xl, paddingHorizontal: appSpacing.tight },
  caption: { ...appTextStyles.figmaCaption, color: theme.inkSoft },
  label: { ...appTextStyles.figmaLabel, color: theme.ink },
  body: { ...appTextStyles.figmaBody, color: theme.inkSoft },
  navigation: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  grid: { minWidth: 308 },
  week: { flexDirection: 'row' },
  cell: { flex: 1, minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  date: { width: '92%', minHeight: 39, paddingVertical: appSpacing.micro, alignItems: 'center', justifyContent: 'center', borderRadius: appRadii.compact, borderWidth: 2, borderColor: 'transparent' },
  active: { backgroundColor: theme.violetTint },
  selected: { backgroundColor: theme.sunTint, borderColor: theme.violetDeep },
  markers: { flexDirection: 'row', gap: appSpacing.microPlus },
  dot: { width: 5, height: 5, borderRadius: appRadii.r3 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: appSpacing.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.fine },
  legendDot: { width: 8, height: 8, borderRadius: appRadii.r4 },
  detail: { padding: appSpacing.mdPlus, gap: appSpacing.xs, borderRadius: appRadii.largeControl, backgroundColor: theme.paper },
}));
