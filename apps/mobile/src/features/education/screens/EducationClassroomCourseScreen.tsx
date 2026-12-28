import { QueryNotice, useOnline } from '@/components/ui/QueryNotice';
import { MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { MemoSectionHeading } from '@/components/ui/MemoSectionHeading';
import { MemoCourseSummary } from '../components/MemoCourseSummary';
import { CourseLessonRow } from '../components/CourseLessonRow';
import { MemoLessonPreviewContent } from '../components/MemoCourseContent';
import { courseProgressPercent } from '../utils/courseLessonProgress';
import { useMemoReducedMotion } from '@/contexts/UserStateContext';
import { LearningCoursePath } from '../components/LearningCoursePath';
import { LearningThemeContext, learningThemeFor, useLearningStyles } from '../components/LearningUi';
import { useEducationClassroomLearningContent, useEducationGuidedCourseProgress, useStartOrResumeEducationGuidedSession } from '@/features/education/hooks/useEducationPracticeItems';
import { useEducationCopy } from '@/features/education/i18n';
import { useAuth } from '@/contexts/AuthProvider';
import { Stack, Href, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useRef } from 'react';

export default function EducationClassroomCourseScreen() {
  const { classroomId = '', courseId = '', lesson } = useLocalSearchParams<{ classroomId: string; courseId: string; lesson?: string }>();
  const copy = useEducationCopy();
  const reduceMotion = useMemoReducedMotion();
  const { theme } = useLearningStyles();
  const { user } = useAuth();
  const router = useRouter();
  const online = useOnline();
  const progress = useEducationGuidedCourseProgress(courseId, classroomId);
  const start = useStartOrResumeEducationGuidedSession();
  const startGateRef = useRef(false);
  const focusedRef = useRef(false);
  const epochRef = useRef(0);
  const identity = `${user?.id ?? ''}:${classroomId}:${courseId}`;
  const identityRef = useRef(identity);
  identityRef.current = identity;
  const lessons = progress.data?.lessons ?? [];
  const selected = lessons.find(item => item.assessmentId === lesson);
  const intro = useEducationClassroomLearningContent(classroomId, courseId,
    online && progress.isSuccess && progress.isFetchedAfterMount ? selected?.assessmentId ?? null : null);
  const { refetch } = progress;
  const visited = useRef<string | null>(null);
  useFocusEffect(useCallback(() => {
    focusedRef.current = true;
    startGateRef.current = false;
    if (visited.current === identity && online) void refetch();
    visited.current = identity;
    return () => { focusedRef.current = false; epochRef.current++; };
  }, [identity, online, refetch]));

  const ready = online && progress.isSuccess && !progress.isFetching &&
    intro.isSuccess && !intro.isFetching && intro.data.assessmentId === selected?.assessmentId;
  const openLesson = async () => {
    if (!ready || !selected || !user?.id || !focusedRef.current || startGateRef.current) return;
    startGateRef.current = true;
    const epoch = epochRef.current;
    const requestIdentity = identity;
    try {
      const session = await start.mutateAsync({ classroomId, courseId, assessmentId: selected.assessmentId });
      if (!focusedRef.current || epoch !== epochRef.current || identityRef.current !== requestIdentity || !user?.id) return;
      router.push(`/education/classrooms/${encodeURIComponent(classroomId)}/guided/${encodeURIComponent(session.sessionId)}` as Href);
    } catch {
      if (epoch === epochRef.current && focusedRef.current) startGateRef.current = false;
    }
  };

  const base = `/education/classrooms/${encodeURIComponent(classroomId)}/courses/${encodeURIComponent(courseId)}`;
  const course = online && progress.isSuccess && progress.isFetchedAfterMount ? progress.data : undefined;
  const cards = intro.data?.objectives.flatMap(objective => objective.studyItems.map(item => ({
    key: item.id, primary: item.primary, imagePath: item.imagePath, languageCode: item.languageCode ?? objective.languageCode,
  }))) ?? [];
  return <LearningThemeContext.Provider value={learningThemeFor(course?.courseTitle ?? '', theme)}>
    <Stack.Screen options={{ animation: reduceMotion ? 'none' : 'fade_from_bottom' }} />
    <MemoPage title={course && selected ? selected.assessmentTitle : course?.courseTitle ?? copy.classroomLearning}
      eyebrow={lesson ? copy.publicCoursePreviewEyebrow : copy.classroomLearning}
      onBack={() => router.canGoBack() ? router.back() : router.replace(lesson ? base as Href : '/education/assignments')}>
      <QueryNotice sources={[progress]} requireFresh error={copy.classroomLearningLoadError} />
      {!course ? null : !lesson ? <>
        <MemoCourseSummary title={course.courseTitle} eyebrow={copy.classroomLearning} stats={[
          { label: copy.classroomLessonCount, value: lessons.length },
          { label: copy.classroomCompleted, value: lessons.filter(item => item.isComplete).length },
          { label: copy.courseProgressStat, value: courseProgressPercent(lessons.map(item => item.assessmentId), lessons) },
        ]} />
        {lessons.length ? <MemoSectionHeading title={copy.classroomLearningLessons} eyebrow={copy.courseMapEyebrow} />
          : <MemoStatus message={copy.classroomLearningNoLessons} />}
        {lessons.map((item, index) => <CourseLessonRow key={item.assessmentId} number={index + 1}
          title={item.assessmentTitle} started={item.isStarted} complete={item.isComplete}
          actionLabel={item.isComplete ? copy.guidedLessonReview : item.isStarted ? copy.lessonResume : copy.classroomLearningIntroduction}
          onPress={() => router.push(`${base}?lesson=${encodeURIComponent(item.assessmentId)}` as Href)} />)}
      </> : !selected ? <MemoStatus message={copy.publicCourseLessonUnavailable} /> : <>
        <QueryNotice sources={[intro]} requireFresh error={copy.classroomLearningIntroError} />
        {intro.isFetchedAfterMount && intro.isSuccess && intro.data.assessmentId === selected.assessmentId ? <>
          <MemoLessonPreviewContent courseTitle={course.courseTitle} cards={cards}
            title={cards.length ? copy.lessonDiscoverPractice : copy.lessonGetReady}
            description={selected.isComplete ? copy.classroomLearningRecordNote : cards.length ? copy.lessonExploreCards : copy.lessonWorkAtPace}
            integratedGames={false} started={selected.isStarted} complete={selected.isComplete}
            questionCount={selected.questionCount} solved={selected.questionsSolved}
            actionLabel={selected.isComplete ? copy.guidedLessonReview : undefined}
            ready={ready} pending={start.isPending} onStart={() => void openLesson()} />
          {start.isError ? <MemoStatus message={copy.guidedLessonSessionError} /> : null}
          {intro.data.objectives.length > 0 && <LearningCoursePath
            objectives={intro.data.objectives.map(objective => ({ id: objective.objectiveId, title: objective.title,
              studyItems: objective.studyItems, recommendedMemorySet: null }))}
            progress={course} onMemory={() => undefined} showItemPreview />}
        </> : null}
      </>}
    </MemoPage>
  </LearningThemeContext.Provider>;
}
