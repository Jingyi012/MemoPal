import { MemoHero } from '@/components/ui/MemoHero';
import { QueryNotice } from '@/components/ui/QueryNotice';
import { XpProgressCard } from '@/features/gamification/shared/components/XpProgressCard';
import { MemoSectionHeading } from '@/components/ui/MemoSectionHeading';
import { CourseCover } from '../components/CourseCover';
import { useLearningActivity } from '../hooks/useLearningActivity';
import { SceneChoice } from '../components/SceneChoice';
import { AppText as Text } from '@/components/ui/AppText';
import { Momo } from '@/components/ui/Momo';
import { MemoMenuRow } from '@/components/ui/MemoPage';
import { useAuth } from '@/contexts/AuthProvider';
import { useGamificationRules } from '@/features/gamification/shared/hooks/useGamificationRules';
import { useCurrentUser } from '@/features/profile/hooks/useCurrentUser';
import { createThemedStyles } from '@/theme/createThemedStyles';
import {appIconSizes, appRadii, appShadows, appSpacing, appTextStyles} from '@/theme/designSystem';
import { useIsFocused } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect, useRouter } from 'expo-router';
import { ChevronRight, ClipboardList } from '@/core/icons/lucide';
import { useCallback } from 'react';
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
  const { t } = useTranslation('home');
  const router = useRouter();
  const { top } = useSafeAreaInsets();
  const focused = useIsFocused();
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < 280;
  const { user } = useAuth();
  const profile = useCurrentUser();
  const learner = profile.user?.id === user?.id ? profile.user ?? user : user;
  const level = useGamificationRules(learner?.totalXp ?? 0);
  const home = useEducationGuidedHomeProgress();
  const catalog = useEducationPublicCourses('');
  const preferences = useEducationLearningPreferences(user?.id ?? '');
  const lists = usePersonalStudyCourses();
  const activity = useLearningActivity();
  const latest = activity.data?.[0];
  const personal = latest?.source === 'personal'
    ? lists.data?.find(list => list.id === latest.courseId && list.readyToLearn && list.studyItemCount > 0)
    : undefined;
  const recentList = !personal && lists.data?.find(list => list.readyToLearn && list.studyItemCount > 0);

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
    if (user?.id) void Promise.allSettled([refreshHome({ cancelRefetch: false }), refreshUser({ cancelRefetch: false })]);
  }, [refreshHome, refreshUser, user?.id]));
  const refresh = () => void Promise.allSettled([
    home.refetch(), catalog.refetch(), preferences.query.refetch(), profile.refetch(), level.refetch(),
    lists.refetch(),
    ...(firstCourse ? [firstProgress.refetch()] : []),
  ]);
  const isFirstVisit = home.isSuccess && !home.data && !latest && activity.isSuccess &&
    lists.isSuccess && !lists.data.some(item => item.readyToLearn) && learner?.totalXp === 0;
  const previewFirst = isFirstVisit && courseId && recommended;
  const openCourse = () => {
    if (previewFirst && courseId) return router.push({
      pathname: '/community/education/[courseId]/preview/[assessmentId]',
      params: { courseId, assessmentId: previewFirst.lesson.assessmentId },
    });
    if (personal) return router.push({ pathname: '/education/my-courses/[courseId]', params: { courseId: personal.id } });
    if (!courseId) router.push('/discover');
    else router.push({ pathname: '/community/education/[courseId]', params: { courseId } });
  };
  const courseSources = [home, catalog, lists, ...(firstCourse ? [firstProgress] : [])];
  const ready = personal || activeCourse || (home.data !== undefined && catalog.data && preferences.query.isSuccess && (!firstCourse || firstProgress.data !== undefined));
  const action = previewFirst ? t('dashboardPreviewFirst') : t('dashboardOpenCourse');
  const lessonNumber = recommended ? t('dashboardLessonNumber', { number: recommended.number }) : undefined;
  const continueStatus = recommended?.lesson.isComplete ? t('dashboardReviewLearning')
    : activeCourse ? t('dashboardContinueLearning') : t('dashboardNextLesson');
  const continueEyebrow = recommended && lessonNumber
    ? `${continueStatus} · ${lessonNumber.toUpperCase()}`
    : continueStatus;
  const continueTitle = recommended?.lesson.assessmentTitle ?? courseTitle ?? t('dashboardFindCourse');

  return (
    <ScrollView style={styles.page} refreshControl={<RefreshControl refreshing={home.isRefetching || catalog.isRefetching} onRefresh={refresh} />}>
      {focused ? <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} /> : null}
      <LinearGradient colors={[theme.violetTint, theme.sand]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={[styles.header, stacked && styles.stackedHeader, { paddingTop: Math.max(top, 38) }]}>
        <View pointerEvents="none" style={styles.headerDecoration}><View style={styles.headerRing} /></View>
        <View style={styles.copy}>
          <Text style={text.eyebrow}>{t('dashboardWelcomeBackEyebrow')}</Text>
          <Text accessibilityRole="header" style={text.title}>{t(isFirstVisit ? 'dashboardWelcomeFirst' : 'dashboardWelcomeBack')}</Text>
        </View>
        <Momo size={70} />
      </LinearGradient>
      {learner && !isFirstVisit ? <View style={styles.xpStrip}>
        <XpProgressCard xp={learner.totalXp} model={level} />
      </View> : null}
      <View style={styles.content}>
        <QueryNotice sources={[...courseSources, profile.query, level.query, ...(preferences.query.isError ? [preferences.query] : [])]} loading={t('dashboardLoadingLesson')} />
        {ready && (courseId || personal) && (
          <Pressable accessibilityRole="button" accessibilityLabel={`${action} · ${personal ? personal.title : continueTitle}`}
            onPress={openCourse}>
            <MemoHero colors={[theme.mintTint, theme.sunTint]} style={styles.lesson}>
            {heroCourse && !stacked ? <CourseCover title={heroCourse.title} path={heroCourse.coverImagePath} size={96} /> : null}
            <View style={styles.copy}>
              <Text style={text.eyebrow}>{isFirstVisit ? t('dashboardFirstLesson') : personal ? t('personalCourses') : continueEyebrow}</Text>
              <Text numberOfLines={2} style={text.lessonTitle}>{personal ? personal.title : continueTitle}</Text>
              {!personal && recommended && courseTitle && courseTitle !== continueTitle ? <Text numberOfLines={1} style={text.caption}>{courseTitle}</Text> : null}
              {isFirstVisit && <Text style={text.caption}>{t('dashboardFirstHint')}</Text>}
              <View style={styles.lessonAction}>
                <Text style={text.link}>{action}</Text>
                <ChevronRight size={appIconSizes.large} color={theme.violetDeep} />
              </View>
            </View>
            </MemoHero>
          </Pressable>
        )}
        <MemoSectionHeading eyebrow={t('dashboardChooseMethods')} title={t('dashboardChooseHow')} />
        <View style={[styles.row, stacked && styles.stacked]}>
          <SceneChoice scene="classroom" title={t('dashboardExploreCourses')} detail={t('dashboardGuidedLessons')} stacked={stacked} onPress={() => router.push('/discover')} />
          <SceneChoice scene="garden" title={t('dashboardMyWords')} detail={t('dashboardImportWords')} stacked={stacked} gold onPress={() => router.push('/education/word-list-import')} />
        </View>
        <MemoMenuRow icon={ClipboardList} title={t('personalCourses')} subtitle={t('openLists')}
          onPress={() => router.push('/education/word-lists')} />
        {recentList ? <Pressable accessibilityRole="button" style={styles.list}
          onPress={() => router.push({ pathname: '/education/my-courses/[courseId]', params: { courseId: recentList.id } })}>
          <CourseCover title={recentList.title} path={recentList.coverImagePath} size={56} />
          <View style={styles.copy}><Text style={text.eyebrow}>{t('dashboardRecentWordList')}</Text>
            <Text style={text.label}>{recentList.title}</Text>
            <Text style={text.caption}>{t('dashboardWordCount', { count: recentList.studyItemCount, unit: recentList.studyItemCount === 1 ? t('dashboardWord') : t('dashboardWords') })}</Text></View>
          <ChevronRight size={appIconSizes.xlarge} color={theme.inkSoft} />
        </Pressable> : null}
      </View>
    </ScrollView>
  );
}

const useLearnStyles = createThemedStyles((theme) => ({
  theme,
  text: {
    eyebrow: [{ ...appTextStyles.eyebrow, color: theme.violetDeep }],
    title: [{ ...appTextStyles.title, color: theme.ink }],
    link: [{ ...appTextStyles.figmaLabel, color: theme.violetDeep }],
    label: [{ ...appTextStyles.figmaLabel, color: theme.ink }],
    caption: [{ ...appTextStyles.figmaCaption, color: theme.inkSoft }],
    lessonTitle: [{ ...appTextStyles.lessonTitle, color: theme.ink }],
  },
  styles: StyleSheet.create({
    page: { flex: 1, backgroundColor: theme.canvas },
    header: { minHeight: 164, paddingHorizontal: 23, paddingBottom: appSpacing.comfortable, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    stackedHeader: { alignItems: 'flex-start', paddingBottom: 34 },
    headerDecoration: { ...StyleSheet.absoluteFillObject, overflow: 'hidden' },
    headerRing: { position: 'absolute', width: 180, height: 180, borderRadius: appRadii.pill, right: -65, top: -60, borderWidth: 25, borderColor: 'rgba(255,255,255,0.4)' },
    row: { flexDirection: 'row', gap: appSpacing.compact },
    stacked: { flexDirection: 'column' },
    copy: { flex: 1, minWidth: 0, gap: appSpacing.micro },
    xpStrip: { marginHorizontal: appSpacing.xlPlus, marginTop: -25 },
    content: { paddingHorizontal: appSpacing.xlPlus, paddingTop: appSpacing.lgPlus, paddingBottom: appSpacing.xl, gap: appSpacing.lg },
    lesson: { flexDirection: 'row', alignItems: 'center',
      borderRadius: appRadii.hero, padding: appSpacing.comfortable, gap: appSpacing.lg },
    lessonAction: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.xs, marginTop: appSpacing.sm },
    list: { ...appShadows.menu, minHeight: 76, padding: appSpacing.md, gap: appSpacing.compact, borderRadius: appRadii.card, flexDirection: 'row', alignItems: 'center', backgroundColor: theme.paper },
  }),
}));
