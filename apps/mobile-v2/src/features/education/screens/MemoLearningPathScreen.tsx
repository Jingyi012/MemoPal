import { QueryNotice } from '@/components/ui/QueryNotice';
import { CourseCover } from '../components/CourseCover';
import { usePersonalStudyCourses } from '../hooks/usePersonalStudy';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoButton, MemoMenuRow, MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { useAuth } from '@/contexts/AuthProvider';
import { createThemedStyles } from '@/theme/createThemedStyles';
import {appIconSizes, appRadii, appShadows, appSpacing, appTextStyles} from '@/theme/designSystem';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { BookOpen, Check, ChevronRight } from '@/core/icons/lucide';
import { Pressable, StyleSheet, View } from 'react-native';
import { useEducationCopy } from '../i18n';
import { useEducationGuidedCourseProgress, useEducationGuidedHomeProgress } from '../hooks/useEducationPracticeItems';

export default function MemoLearningPathScreen() {
  const { user } = useAuth();
  return user?.accountMode === 'RestrictedLearner' ? <Redirect href="/education/assignments" /> : <LearningPath />;
}

function LearningPath() {
  const { styles, theme } = useStyles();
  const router = useRouter();
  const copy = useEducationCopy();
  const { courseId = '' } = useLocalSearchParams<{ courseId?: string }>();
  const course = useEducationGuidedCourseProgress(courseId);
  const home = useEducationGuidedHomeProgress(!courseId);
  const zh = copy.locale.startsWith('zh');
  const personal = usePersonalStudyCourses();
  const progress = courseId ? course : home;
  const activeCourseId = progress.data?.courseId ?? courseId;
  const lessons = progress.data?.lessons ?? [];
  const done = lessons.filter(lesson => lesson.isComplete).length;
  const back = () => router.canGoBack() ? router.back() : router.replace('/(tabs)/achievements');

  return <MemoPage title={copy.learningPathTitle} eyebrow={copy.learningPathContinue} onBack={back}>
    <QueryNotice sources={courseId ? [progress] : [progress, personal]} loading={copy.learningPathLoading} error={copy.learningPathLoadError} />
    {progress.data === undefined ? null : !progress.data || !lessons.length ? <>
          <MemoStatus message={progress.data ? copy.courseNoPublishedLessons : copy.learningPathChooseCourse} />
          <MemoButton label={copy.learningPathExploreCourses} onPress={() => router.push('/discover')} />
        </> : <>
          <View style={styles.summary}>
            <Text style={[appTextStyles.eyebrow, { color: theme.violetDeep }]}>{zh ? '公开课程 · 课节进度' : 'PUBLIC COURSE · LESSON PROGRESS'}</Text>
            <Text style={[appTextStyles.sectionTitle, { color: theme.ink }]}>{progress.data.courseTitle}</Text>
            <Text style={[appTextStyles.figmaLabel, { color: theme.violetDeep }]}>{copy.pathCount(done, lessons.length)}</Text>
            {lessons.some(item => item.assessmentId === progress.data?.nextRecommendedAssessmentId) &&
              <Text style={[appTextStyles.figmaCaption, { color: theme.inkSoft }]}>{zh ? '带光圈的课节是下一步建议，点任意课节可预览。' : 'The highlighted lesson is your next step. Tap any lesson to preview it.'}</Text>}
            <View style={styles.track}><View style={[styles.fill, { width: `${done / lessons.length * 100}%` }]} /></View>
          </View>
          <View style={styles.path}>{lessons.map((lesson, index) => {
          const next = lesson.assessmentId === progress.data?.nextRecommendedAssessmentId;
          const status = lesson.isComplete ? (next ? copy.learningPathRecommendedReview : copy.pathDone)
            : lesson.isStarted ? copy.pathStarted : next ? copy.learningPathReady : copy.pathNew;
          return <View key={lesson.assessmentId} style={styles.step}>
            {index < lessons.length - 1 ? <View pointerEvents="none" style={styles.connector} /> : null}
            <Pressable accessibilityRole="button" accessibilityState={{ selected: next }} onPress={() => router.push({ pathname: '/community/education/[courseId]/preview/[assessmentId]', params: { courseId: activeCourseId, assessmentId: lesson.assessmentId, fromPath: '1' } })} style={[styles.node, next && styles.recommended]}>
              <View style={[styles.number, lesson.isComplete && styles.complete, next && styles.next]}>
                {lesson.isComplete ? <Check size={appIconSizes.xlarge} color={next ? theme.onSun : theme.onAccent} /> : <Text style={[appTextStyles.figmaHeading, { color: theme.ink }]}>{index + 1}</Text>}
              </View>
              <View style={styles.copy}>
                <Text style={[appTextStyles.eyebrow, { color: theme.violetDeep }]}>{copy.learningPathLessonNumber(index + 1)}</Text>
                <Text style={[appTextStyles.figmaLabel, { color: theme.ink }]}>{lesson.assessmentTitle}</Text>
                <Text style={[appTextStyles.figmaCaption, { color: theme.inkSoft }]}>{status}</Text>
              </View>
              <ChevronRight size={appIconSizes.large} color={theme.inkMuted} />
            </Pressable>
          </View>;
        })}</View></>}
    {!courseId ? <PersonalPaths courses={personal.data?.filter(item => item.readyToLearn) ?? []} /> : null}
  </MemoPage>;
}

function PersonalPaths({ courses }: { courses: NonNullable<ReturnType<typeof usePersonalStudyCourses>['data']> }) {
  const { theme } = useStyles();
  const copy = useEducationCopy();
  const router = useRouter();
  if (!courses.length) return null;
  return <>
    <Text style={[appTextStyles.sectionTitle, { color: theme.ink }]}>{copy.pathPersonal}</Text>
    {courses.slice(0, 3).map(item => <MemoMenuRow key={item.id} icon={BookOpen} title={item.title}
      leading={<CourseCover title={item.title} path={item.coverImagePath} size={52} />}
      onPress={() => router.push({ pathname: '/education/my-courses/[courseId]', params: { courseId: item.id } })} />)}
    {courses.length > 3 ? <MemoButton secondary label={copy.myCoursesLibraryTitle} onPress={() => router.push('/education/word-lists')} /> : null}
  </>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  summary: { backgroundColor: theme.mintTint, padding: appSpacing.lg, borderRadius: appRadii.card, gap: appSpacing.sm },
  track: { height: 8, borderRadius: appRadii.pill, backgroundColor: theme.paper, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: theme.violetDeep },
  path: { gap: appSpacing.lg },
  step: { minHeight: 100 },
  node: { ...appShadows.panel, flexDirection: 'row', alignItems: 'center', gap: appSpacing.md, padding: appSpacing.md,
    backgroundColor: theme.paper, borderRadius: appRadii.card, borderWidth: 2, borderColor: theme.paper },
  recommended: { borderColor: theme.sun },
  connector: { position: 'absolute', width: 4, start: 46, top: '50%', bottom: -appSpacing.lg, backgroundColor: theme.line },
  number: { width: 62, height: 62, borderRadius: appRadii.r22, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.paper, boxShadow: '0px 6px 16px rgba(38,60,69,0.08)' },
  complete: { backgroundColor: theme.violet },
  next: { backgroundColor: theme.sun, boxShadow: `0px 0px 0px 7px ${theme.sunTint}` },
  copy: { flex: 1, gap: appSpacing.microPlus },
}));
