import { PracticeWeek } from '../components/PracticeWeek';
import { MemoHero } from '@/components/ui/MemoHero';
import { QueryNotice, useOnline } from '@/components/ui/QueryNotice';
import { XpProgressCard } from '@/features/gamification/shared/components/XpProgressCard';
import { useDailyGoalProgress } from '../hooks/useDailyGoalProgress';
import { formatReviewTime } from '@/features/practice-attempts/utils/reviewDate';
import { useDueMemoryReviews, useUpcomingMemoryReviews } from '@/features/practice-attempts/hooks/usePracticeAttempts';
import { groupMemoryReviews } from '@/features/practice-attempts/utils/reviewGrouping';
import { reviewLearningRoute } from '@/features/practice-attempts/utils/reviewLearningRoute';
import { CourseCover } from '../components/CourseCover';
import { useLearningActivity } from '../hooks/useLearningActivity';
import { SceneChoice } from '../components/SceneChoice';
import { AppText as Text } from '@/components/ui/AppText';
import { Momo } from '@/components/ui/Momo';
import { MemoShortcut, MemoShortcutGroup } from '@/components/ui/MemoShortcut';
import { useWeeklyRace } from '@/features/leaderboard/hooks/useCommunityLeaderboard';
import { useAuth } from '@/contexts/AuthProvider';
import { useGamificationRules } from '@/features/gamification/shared/hooks/useGamificationRules';
import { useCurrentUser } from '@/features/profile/hooks/useCurrentUser';
import { createThemedStyles } from '@/theme/createThemedStyles';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { useIsFocused } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect, useRouter } from 'expo-router';
import { ChevronRight, Trophy, Library } from '@/core/icons/lucide';
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColorScheme } from 'nativewind';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useEducationGuidedCourseProgress, useEducationGuidedHomeProgress, useEducationPublicCourses } from '../hooks/useEducationPracticeItems';
import { useEducationLearningPreferences } from '../hooks/useEducationLearningPreferences';
import { usePersonalStudyCourses } from '../hooks/usePersonalStudy';
import { getEducationHomeLesson } from '../utils/educationHomeCourse';
import { isCurrentLearningCourse, recommendFirstCourse } from '../utils/educationLearningPreferences';
import EducationAssignmentsScreen from './EducationAssignmentsScreen';

export default function MemoLearnScreen() {
  const { user } = useAuth();
  return user?.accountMode === 'RestrictedLearner' ? <EducationAssignmentsScreen /> : <LearnDashboard />;
}

function LearnDashboard() {
  const { styles: themeStyles } = useLearnStyles();
  const { styles, theme, text } = themeStyles;
  const { colorScheme } = useColorScheme();
  const { t, language } = useTranslation('home');
  const zh = language === 'zh';
  const daily = useDailyGoalProgress();
  const online = useOnline();
  const due = useDueMemoryReviews();
  const upcoming = useUpcomingMemoryReviews();
  const nextReview = due.isSuccess && !due.data.length && upcoming.isSuccess
    ? groupMemoryReviews(upcoming.data)[0]?.review : undefined;
  const refreshDue = due.refetch;
  const refreshPlan = upcoming.refetch;
  const router = useRouter();
  const { top } = useSafeAreaInsets();
  const focused = useIsFocused();
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < 340;
  const { user } = useAuth();
  const profile = useCurrentUser();
  const learner = profile.user?.id === user?.id ? profile.user ?? user : user;
  const race = useWeeklyRace();
  const { t: library } = useTranslation('library');
  const level = useGamificationRules(learner?.totalXp ?? 0);
  const home = useEducationGuidedHomeProgress();
  const catalog = useEducationPublicCourses('');
  const preferences = useEducationLearningPreferences(user?.id ?? '');
  const lists = usePersonalStudyCourses();
  const activity = useLearningActivity();
  const firstVisit = home.isSuccess && !home.data && activity.isSuccess && !activity.data?.length &&
    lists.isSuccess && !lists.data.some(item => item.readyToLearn) && learner?.totalXp === 0;
  const round = online && due.isSuccess && !firstVisit ? groupMemoryReviews(due.data)[0] : undefined;
  const review = round?.review;
  const latest = activity.data?.[0];
  const personal = latest?.source === 'personal'
    ? lists.data?.find(list => list.id === latest.courseId && list.readyToLearn && list.studyItemCount > 0)
    : undefined;

  const activeCourse = home.data && isCurrentLearningCourse(home.data.courseId) ? home.data : null;
  const firstCourse = home.isSuccess && !activeCourse && preferences.query.isSuccess
    ? recommendFirstCourse((catalog.data ?? []).filter(course => isCurrentLearningCourse(course.id)), preferences.query.data ?? null).course : undefined;
  const firstProgress = useEducationGuidedCourseProgress(firstCourse?.id ?? '');
  const courseId = activeCourse?.courseId ?? firstCourse?.id;
  const courseTitle = activeCourse?.courseTitle ?? firstCourse?.title;
  const heroCourse = personal || catalog.data?.find(item => item.id === courseId);
  const recommended = getEducationHomeLesson(activeCourse ?? firstProgress.data);
  const refreshHome = home.refetch;
  const refreshUser = profile.refetch;
  useFocusEffect(useCallback(() => {
    if (user?.id) void Promise.allSettled([refreshDue({ cancelRefetch: false }), refreshPlan({ cancelRefetch: false }), refreshHome({ cancelRefetch: false }), refreshUser({ cancelRefetch: false })]);
  }, [refreshHome, refreshDue, refreshPlan, refreshUser, user?.id]));
  const [refreshing, setRefreshing] = useState(false);
  const refresh = () => {
    setRefreshing(true);
    void Promise.allSettled([
      activity.refetch(), home.refetch(), catalog.refetch(), preferences.query.refetch(), profile.refetch(), level.refetch(),
      due.refetch(), upcoming.refetch(), daily.stats.refetch(), lists.refetch(), race.catalog.refetch(),
      ...(firstCourse ? [firstProgress.refetch()] : []),
    ]).finally(() => setRefreshing(false));
  };
  const openCourse = () => {
    if (personal) return router.push({ pathname: '/education/my-courses/[courseId]', params: { courseId: personal.id, start: '1' } });
    if (!courseId) return router.push('/discover');
    router.push({ pathname: '/community/education/[courseId]', params: {
      courseId, resume: '1', ...(recommended ? { lesson: recommended.lesson.assessmentId } : {}),
    } });
  };
  const courseSources = [home, catalog, lists, activity, ...(firstCourse ? [firstProgress] : [])];
  const ready = personal || activeCourse || (home.data !== undefined && catalog.data && preferences.query.isSuccess && (!firstCourse || firstProgress.data !== undefined));
  const localReading = latest?.source === 'public' && latest.courseId === courseId &&
    latest.lessonId === recommended?.lesson.assessmentId && (latest.position || latest.finished || latest.gameStep != null);
  const continuing = recommended ? recommended.lesson.isStarted || localReading : !!activeCourse;
  const action = recommended?.lesson.isComplete && !personal ? t('homePracticeAgain')
    : personal ? t('homeStudyCourse') : continuing ? t('homeContinue') : t('homeStartLesson');
  const lessonNumber = recommended ? t('dashboardLessonNumber', { number: recommended.number }) : undefined;
  const continueStatus = recommended?.lesson.isComplete ? t('dashboardReviewLearning')
    : continuing ? t('dashboardContinueLearning') : t('dashboardNextLesson');
  const continueEyebrow = recommended && lessonNumber
    ? `${continueStatus} · ${lessonNumber.toUpperCase()}`
    : continueStatus;
  const continueTitle = recommended?.lesson.assessmentTitle ?? courseTitle ?? t('dashboardFindCourse');

  const reviewCourse = review && (review.courseIsPublic ? catalog.data : lists.data)?.find(course => course.id === review.courseId);
  const featured = review ? reviewCourse : heroCourse;
  const heading = reviewCourse?.title || review?.memorySetTitle || (personal ? personal.title : continueTitle);
  const detail = review ? review.memorySetTitle : !personal && recommended ? courseTitle : undefined;
  const kicker = round ? t(daily.done ? 'homeOptional' : 'homeDue') + ' · ' + t(round.itemCount === 1 ? 'homeWord' : 'homeWords', { count: round.itemCount })
    : firstVisit ? t('dashboardFirstLesson') : personal ? t('personalCourses') : continueEyebrow;
  const dailyTitle = daily.done ? t('homeGoalDone') : daily.count ? t('homeKeepGoing') : t('dashboardWelcomeBack');
  const goalLabel = daily.ready && !firstVisit
    ? daily.done && daily.count > daily.goal ? t('homeSessions', { count: daily.count })
      : t('homeGoal', { count: daily.count, goal: daily.goal })
    : t('dashboardWelcomeBackEyebrow');
  const mainAction = review ? t('startReview') : action;
  return (
    <ScrollView style={styles.page} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
      {focused ? <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} /> : null}
      <LinearGradient colors={[theme.violetTint, theme.sand]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={[styles.header, { paddingTop: top + appSpacing.sm }]}>
        <View pointerEvents="none" style={styles.headerDecoration}><View style={styles.headerRing} /></View>
        <View style={styles.titleRow}>
          <View style={styles.copy}>
            <Text style={text.eyebrow}>{goalLabel}</Text>
            <Text accessibilityRole="header" style={text.title}>{firstVisit ? t('dashboardWelcomeFirst') : dailyTitle}</Text>
          </View>
          <Momo size={68} mood={firstVisit ? 'hello' : daily.done ? 'excited' : 'happy'} />
        </View>
        {!firstVisit && daily.stats.data && <PracticeWeek days={daily.stats.data.weeklyActivity} />}
      </LinearGradient>
      <View style={styles.content}>
        <QueryNotice sources={[...courseSources, profile.query, level.query, daily.stats, due, ...(due.isSuccess && !due.data.length && !firstVisit ? [upcoming] : []), ...(preferences.query.isError ? [preferences.query] : [])]} loading={t('dashboardLoadingLesson')} />
        {(review || (ready && (courseId || personal))) && (
          <Pressable accessibilityRole="button" accessibilityLabel={[kicker, heading, mainAction].join(' · ')}
            onPress={review ? () => router.push(reviewLearningRoute(review)) : openCourse}>
            <MemoHero colors={[theme.mintTint, theme.sunTint]} style={styles.lesson}>
              {featured && !stacked ? <CourseCover title={featured.title} path={featured.coverImagePath} size={96} /> : null}
              <View style={styles.copy}>
                <Text style={text.eyebrow}>{kicker}</Text>
                <Text numberOfLines={2} style={text.lessonTitle}>{heading}</Text>
                {detail && detail !== heading ? <Text numberOfLines={1} style={text.caption}>{detail}</Text> : null}
                {firstVisit && <Text style={text.caption}>{t('dashboardFirstHint')}</Text>}
                <View style={styles.lessonAction}>
                  <Text style={[text.link, { flexShrink: 1 }]}>{mainAction}</Text>
                  <ChevronRight size={appIconSizes.large} color={theme.onAccent} />
                </View>
              </View>
            </MemoHero>
          </Pressable>
        )}
        {nextReview && !firstVisit && <Pressable accessibilityRole="button" style={styles.plan} onPress={() => router.push('/(tabs)/review')}>
          <Text style={[text.label, { flex: 1 }]}>{t('dashboardNextReviewDate', { date: formatReviewTime(nextReview.dueAt, zh) })}</Text>
          <ChevronRight color={theme.violetDeep} size={appIconSizes.large} />
        </Pressable>}
        {learner && !firstVisit && <XpProgressCard xp={learner.totalXp} model={level} />}
        <View style={[styles.row, stacked && styles.stacked]}>
          <SceneChoice scene="classroom" title={t('dashboardExploreCourses')} detail={t('dashboardGuidedLessons')} stacked={stacked} onPress={() => router.push('/discover')} />
          <SceneChoice scene="garden" title={t('dashboardMyWords')} detail={t('dashboardImportWords')} stacked={stacked} gold onPress={() => router.push('/education/word-list-import')} />
        </View>
        <MemoShortcutGroup>
          <MemoShortcut icon={Library} title={t('personalCourses')} tone={theme.skyTint} onPress={() => router.push('/education/word-lists')} />
          {race.enabled && <MemoShortcut icon={Trophy} title={library('leaderboardTitle')} tone={theme.sunTint}
            onPress={() => router.push('/community/leaderboard')} />}
        </MemoShortcutGroup>
      </View>
    </ScrollView>
  );
}

const useLearnStyles = createThemedStyles((theme) => ({
  theme,
  text: {
    eyebrow: [{ ...appTextStyles.eyebrow, color: theme.violetDeep }],
    title: [{ ...appTextStyles.pageTitle, color: theme.ink }],
    label: [{ ...appTextStyles.figmaLabel, color: theme.violetDeep }],
    link: [{ ...appTextStyles.figmaLabel, color: theme.onAccent }],
    caption: [{ ...appTextStyles.figmaCaption, color: theme.inkSoft }],
    lessonTitle: [{ ...appTextStyles.lessonTitle, color: theme.ink }],
  },
  styles: StyleSheet.create({
    page: { flex: 1, backgroundColor: theme.canvas },
    header: { paddingHorizontal: appSpacing.xlPlus, paddingBottom: appSpacing.sm },
    titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    headerDecoration: { ...StyleSheet.absoluteFillObject, overflow: 'hidden' },
    headerRing: { position: 'absolute', width: 180, height: 180, borderRadius: appRadii.pill, right: -65, top: -60, borderWidth: 25, borderColor: 'rgba(255,255,255,0.4)' },
    row: { flexDirection: 'row', gap: appSpacing.compact },
    stacked: { flexDirection: 'column' },
    copy: { flex: 1, minWidth: 0, gap: appSpacing.micro },
    content: { paddingHorizontal: appSpacing.xlPlus, paddingTop: appSpacing.lgPlus, paddingBottom: appSpacing.xl, gap: appSpacing.lg },
    plan: { flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: appSpacing.md, borderRadius: appRadii.control, backgroundColor: theme.mintTint },
    lesson: { flexDirection: 'row', alignItems: 'center',
      borderRadius: appRadii.hero, padding: appSpacing.comfortable, gap: appSpacing.lg },
    lessonAction: { alignSelf: 'flex-start', backgroundColor: theme.violetDeep, paddingHorizontal: appSpacing.md, paddingVertical: appSpacing.sm, borderRadius: appRadii.control, flexDirection: 'row', alignItems: 'center', gap: appSpacing.xs, marginTop: appSpacing.sm },
  }),
}));
