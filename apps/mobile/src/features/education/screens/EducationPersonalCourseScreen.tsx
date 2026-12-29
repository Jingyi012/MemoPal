import LoadingView from '@/components/LoadingView';
import { QueryNotice, useOnline } from '@/components/ui/QueryNotice';
import { courseProgressPercent, resumeWordStep, showScheduledWords } from '../utils/courseLessonProgress';
import { personalLessonGroups } from '../utils/personalLessonGroups';
import { useIsFocused } from '@react-navigation/native';
import { useCourseLaunch } from '../hooks/useCourseLaunch';
import { courseStudyTarget } from '../utils/courseStudyTarget';
import { PersonalCourseActions } from '../components/PersonalCourseActions';
import { AppText as Text } from '@/components/ui/AppText';
import { appSpacing } from '@/theme/designSystem';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Href, Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthProvider';
import { useMemoryModuleAccess } from '@/core/memory';
import { MemoCourseSummary } from '../components/MemoCourseSummary';
import { MemoCourseMap } from '../components/MemoCourseMap';
import { CourseMemories } from '../components/MemoImportedMemory';
import { MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { CourseLessonRow } from '../components/CourseLessonRow';
import { CommonHeader } from '@/components/CommonHeader';
import { LearningButton, LearningThemeContext, learningThemeFor, useLearningCopy, useLearningStyles } from '../components/LearningUi';
import type { LearningReadingPosition } from '../components/LearningStudySession';
import { MemoLessonDiscovery } from '../components/MemoLessonDiscovery';
import { MemoPersonalWordLesson } from '../components/MemoPersonalWordLesson';
import { vocabularyArtwork } from '../components/MemoVocabularyArt';
import { useLearningActivity } from '../hooks/useLearningActivity';
import { usePersonalStudyCourse, usePreparePersonalWordPractice, useSetPersonalCourseLanguage } from '../hooks/usePersonalStudy';
import { usePersonalWordCursor } from '../hooks/usePersonalWordCursor';
import { useStartOrResumeEducationGuidedSession, useEducationGuidedCourseProgress } from '../hooks/useEducationPracticeItems';
import { integratesAllPersonalQuestions, personalWordGameRevision, personalWordPractice, supportsPersonalWordPractice } from '../utils/personalWordPractice';
import { personalCourseRoomId, reconcilePersonalWordCursor } from '../utils/learningActivity';
import { useEducationCopy } from '../i18n';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EducationGuidedLearningPlayer } from '../components/EducationGuidedLearningPlayer';
import type { EducationGuidedLearningSession } from '../types/educationPractice.types';
import { PracticeRulesBoundary } from '../components/PracticeRulesBoundary';
import type { PracticeRules } from '../../../../../../shared/learning/practiceRules.ts';

export default function EducationPersonalCourseScreen() {
  const { courseId = '' } = useLocalSearchParams<{ courseId: string }>();
  const course = usePersonalStudyCourse(courseId);
  return <PracticeRulesBoundary courseLoading={course.isLoading}>
    {rules => <Course rules={rules} course={course} />}
  </PracticeRulesBoundary>;
}

function Course({ rules, course }: {
  rules: PracticeRules;
  course: ReturnType<typeof usePersonalStudyCourse>;
}) {
  const { courseId = '', start, reviewObjectiveId, reviewMemoryId, roomId: startRoomId } = useLocalSearchParams<{ courseId: string; start?: string; reviewObjectiveId?: string; reviewMemoryId?: string; roomId?: string }>();
  const { user } = useAuth(); const router = useRouter(); const copy = useEducationCopy(); const { styles: s, theme: palette } = useLearningStyles();
  const { zh } = useLearningCopy();
  const insets = useSafeAreaInsets();
  const online = useOnline();
  const prepare = usePreparePersonalWordPractice(courseId);
  const setLanguage = useSetPersonalCourseLanguage(courseId);
  const { mutate: preparePractice } = prepare;
  const preparationStarted = useRef('');
  const reviewing = !!(reviewMemoryId || reviewObjectiveId);
  const activity = useLearningActivity({ reviewing });
  const palace = useMemoryModuleAccess('palace');
  const roomId = personalCourseRoomId(startRoomId, activity.data?.find(item => item.source === 'personal' && item.courseId === courseId));
  const openingPractice = useRef(false);
  const { touch } = activity;
  const isWordCourse = !!course.data?.units.length && course.data.units.every(unit => supportsPersonalWordPractice(unit.studyItems, course.data?.languageCode ?? null));
  const needsCourseLanguage = !!course.data?.readyToLearn && !course.data.languageCode && course.data.units.some(unit => unit.studyItems.some(item => !item.languageCode));
  const hasAssessments = !!course.data?.units.some(unit => unit.assessmentId);
  const needsPreparation = !!course.data?.readyToLearn && course.data.units.some(unit => !unit.assessmentId &&
    supportsPersonalWordPractice(unit.studyItems, course.data?.languageCode ?? null));
  const preparationIdentity = `${user?.id ?? ''}:${courseId}`;
  const preparationReady = preparationStarted.current === preparationIdentity && !prepare.isIdle && !prepare.isPending;
  const preparingPractice = (needsPreparation || isWordCourse) && !preparationReady;
  useEffect(() => {
    const identity = `${user?.id ?? ''}:${courseId}`;
    if (!online || !user?.id || !course.data?.readyToLearn || needsCourseLanguage || (!isWordCourse && !needsPreparation) || preparationStarted.current === identity) return;
    preparationStarted.current = identity;
    preparePractice();
  }, [online, user?.id, courseId, course.data?.readyToLearn, needsCourseLanguage, isWordCourse, needsPreparation, preparePractice]);
  const sync = usePersonalWordCursor(courseId, isWordCourse && !!course.data?.readyToLearn && preparationReady,
    () => activity.touch({ source: 'personal', courseId, syncPending: false }));
  const progress = useEducationGuidedCourseProgress(course.data?.readyToLearn && (!isWordCourse || hasAssessments) ? courseId : ''); const practice = useStartOrResumeEducationGuidedSession();
  const focused = useIsFocused();
  const leavingForRoom = useRef(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [integratedSession, setIntegratedSession] = useState<{ identity: string; session: EducationGuidedLearningSession } | null>(null);
  const [replaying, setReplaying] = useState(false);
  useEffect(() => {
    // Keep the last activity visible while the room route mounts.
    if (focused || !leavingForRoom.current) return;
    leavingForRoom.current = false;
    setSelected(null);
    setReplaying(false);
  }, [focused]);
  const learningIdentity = `${user?.id ?? ''}:${courseId}:${selected ?? ''}`;
  const learningIdentityRef = useRef(learningIdentity);
  learningIdentityRef.current = learningIdentity;
  const [expandedUnit, setExpandedUnit] = useState<string>();
  const [resumeIndex, setResumeIndex] = useState(0);
  const [reading, setReading] = useState<LearningReadingPosition>({ position: 0, finished: false });
  const [gameStep, setGameStep] = useState<number | null>(null);
  const [savedGameRevision, setSavedGameRevision] = useState<string | null>(null);
  const [choice, setChoice] = useState<{ identity: string; value: 'device' | 'server' } | null>(null);
  const [reconciliation, setReconciliation] = useState<{ identity: string; conflict: boolean } | null>(null);
  const positionRef = useRef<{ objectiveId: string; readingPosition: number; readingFinished: boolean; gameStep: number | null } | null>(null);
  const lastActivity = activity.data?.find(item => item.source === 'personal' && item.courseId === courseId);
  const reconciliationIdentity = `${user?.id ?? ''}:${courseId}`;
  const positionChoice = choice?.identity === reconciliationIdentity ? choice.value : null;
  const reconciliationReady = !isWordCourse || (preparationReady && reconciliation?.identity === reconciliationIdentity);
  const needsChoice = isWordCourse && reconciliationReady && reconciliation?.conflict === true && positionChoice === null;
  useEffect(() => { positionRef.current = null; setChoice(null); setSelected(null); setIntegratedSession(null); setReplaying(false); setExpandedUnit(undefined); setResumeIndex(0); setReading({ position: 0, finished: false }); setGameStep(null); setSavedGameRevision(null); }, [courseId, start, reviewObjectiveId, user?.id]);
  useEffect(() => {
    if (!isWordCourse || !preparationReady || !sync.ready || activity.isPending || reconciliation?.identity === reconciliationIdentity) return;
    const result = reconcilePersonalWordCursor(reconciliation, reconciliationIdentity, lastActivity, sync.cursor, course.data?.units ?? []);
    setReconciliation(result);
    if (lastActivity?.syncPending && sync.cursor && !result.conflict) touch({ source: 'personal', courseId, syncPending: false });
  }, [activity.isPending, course.data?.units, courseId, isWordCourse, lastActivity, preparationReady, reconciliation, reconciliationIdentity, sync.cursor, sync.ready, touch]);
  const units = course.data?.units ?? [];
  const groups = personalLessonGroups(units);
  const cardCount = units.reduce((sum, item) => sum + item.studyItems.length, 0);
  const guidedProgress = progress.data;
  const assessmentIds = new Set(units.flatMap(item => item.assessmentId ? [item.assessmentId] : []));
  const currentLessons = guidedProgress?.lessons.filter(lesson => assessmentIds.has(lesson.assessmentId)) ?? [];
  const scheduledWords = new Set(course.data?.memorySources?.flatMap(source =>
    source.reviews.filter(review => review.dueAt).map(review => review.studyItemId))).size;
  const completedAssessments = currentLessons.filter(lesson => lesson.isComplete).length;
  const courseProgress = assessmentIds.size === units.length
    ? courseProgressPercent([...assessmentIds], guidedProgress?.lessons) : '—';
  const savedBeforePractice = showScheduledWords(scheduledWords, currentLessons);
  const subjectTheme = learningThemeFor('', palette, course.data?.languageCode?.startsWith('en') ? 'english' : 'chinese');
  function practiceFor(target: typeof units[number]) {
    return personalWordPractice(
      target.studyItems,
      course.data?.languageCode ?? null,
      (word, language) => !!vocabularyArtwork(word, language),
      target.wordQuestions?.map(link => link.studyItemId),
      rules,
    );
  }

  const savePosition = (value: NonNullable<typeof positionRef.current>) => {
    if (reviewing) return;
    positionRef.current = value;
    const target = units.find(item => item.objectiveId === value.objectiveId);
    if (isWordCourse && target) {
      const games = practiceFor(target);
      activity.touch({ source: 'personal', courseId, sectionId: target.id, position: value.readingPosition, finished: value.readingFinished,
        gameStep: value.gameStep, gameRevision: games ? personalWordGameRevision(target.studyItems, games.activities) : null, syncPending: true });
      if (!needsChoice) sync.update({ ...value, gameVersion: 1,
        items: [...target.studyItems].sort((a, b) => a.position - b.position || a.id.localeCompare(b.id))
          .map(({ id, position, contentVersion }) => ({ id, position, contentVersion })) });
    }
  };
  const openStudy = (index: number, resume = false) => {
    if (preparingPractice || (isWordCourse && (!sync.ready || !reconciliationReady || needsChoice))) return;
    const target = units[index];
    if (!target) return;
    const last = activity.data?.find(item => item.source === 'personal' && item.courseId === courseId && item.sectionId === units[index]?.id);
    const current = resume && positionRef.current?.objectiveId === target.objectiveId ? positionRef.current : undefined;
    const remote = !current && positionChoice !== 'device' && resume && sync.cursor?.contentCurrent && sync.cursor.gameVersion === 1 && sync.cursor.objectiveId === target.objectiveId ? sync.cursor : undefined;
    const targetGames = practiceFor(target);
    const targetRevision = targetGames ? personalWordGameRevision(target.studyItems, targetGames.activities) : null;
    const resumeReading = resume && !current && (!sync.cursor || positionChoice === 'device') && !!last && (!last.syncPending || last.gameRevision === targetRevision);
    const nextReading = current ? { position: current.readingPosition, finished: current.readingFinished }
      : remote ? { position: Math.min(remote.readingPosition, Math.max(0, target.studyItems.length - 1)), finished: remote.readingFinished }
      : resumeReading ? { position: last.position ?? 0, finished: last.finished ?? false } : { position: 0, finished: false };
    // Keep reading progress, but never use a step index from a different activity sequence.
    const planChanged = !!last?.gameRevision && last.gameRevision !== targetRevision;
    const savedStep = current ? current.gameStep : planChanged ? null
      : remote ? remote.gameStep : resumeReading ? last.gameStep ?? null : null;
    const nextStep = resumeWordStep(savedStep, targetGames?.activities ?? [],
      !!targetGames && !reviewObjectiveId && !!target.assessmentId && !completed(index));
    setReading(nextReading);
    setGameStep(nextStep);
    setSavedGameRevision(current || remote ? targetRevision : resumeReading ? last.gameRevision ?? null : null);
    savePosition({ objectiveId: target.objectiveId, readingPosition: nextReading.position, readingFinished: nextReading.finished, gameStep: nextStep });
    setSelected(index); setResumeIndex(index);
    if (!isWordCourse && units[index]) activity.touch({ source: 'personal', courseId, sectionId: units[index].id,
      ...(resumeReading ? {} : { position: 0, finished: false, gameStep: null, gameRevision: null }) });
  };
  const openPractice = (assessmentId: string) => {
    if (openingPractice.current) return;
    openingPractice.current = true;
    const identity = learningIdentity;
    practice.mutate({ courseId, assessmentId }, {
      onSuccess: session => {
        if (identity !== learningIdentityRef.current) return;
        setIntegratedSession({ identity, session });
      },
      onSettled: () => { openingPractice.current = false; },
    });
  };
  const recommendedIndex = units.findIndex(item => item.assessmentId === guidedProgress?.nextRecommendedAssessmentId);
  const lastActivityIndex = units.findIndex(item => item.id === lastActivity?.sectionId);
  const remoteIndex = positionChoice !== 'device' && sync.cursor?.contentCurrent && sync.cursor.gameVersion === 1 ? units.findIndex(item => item.objectiveId === sync.cursor?.objectiveId) : -1;
  const currentIndex = positionRef.current ? units.findIndex(item => item.objectiveId === positionRef.current?.objectiveId) : -1;
  const completed = (index: number) => !!units[index]?.assessmentId &&
    currentLessons.some(lesson => lesson.assessmentId === units[index].assessmentId && lesson.isComplete);
  const continueIndex = courseStudyTarget(units, currentLessons, [
    currentIndex, remoteIndex, !sync.cursor || positionChoice === 'device' ? lastActivityIndex : -1, recommendedIndex, resumeIndex,
  ]);
  const launchKey = JSON.stringify([user?.id, courseId, start, reviewObjectiveId]);
  const launchIndex = reviewObjectiveId ? courseStudyTarget(units, currentLessons, [], reviewObjectiveId) : continueIndex;
  const progressPending = hasAssessments && progress.isPending;
  const studyReady = online && !preparingPractice && !progressPending && !activity.isPending && (!isWordCourse || (sync.ready && reconciliationReady && !needsChoice));
  const shouldStart = online && start === '1' && course.data?.readyToLearn && !course.isError && !needsCourseLanguage &&
    !progress.isPaused && !prepare.isPaused && !sync.paused && !progress.isError && !prepare.isError && user?.accountMode !== 'RestrictedLearner';
  const autoLaunch = useCourseLaunch(shouldStart ? launchKey : null, studyReady && focused, () => {
    if (launchIndex < 0) return;
    setReplaying(completed(launchIndex));
    openStudy(launchIndex, !reviewObjectiveId && !completed(launchIndex));
  });
  if (user?.accountMode === 'RestrictedLearner') return <Redirect href="/education/assignments" />;
  const unit = selected === null ? undefined : course.data?.units[selected];
  const advanceToNext = !replaying && !reviewObjectiveId && selected !== null && selected < units.length - 1;
  const next = () => {
    if (unit?.assessmentId) openPractice(unit.assessmentId);
    else if (advanceToNext) openStudy(selected + 1);
    else setSelected(null);
  };
  const nextStudyLabel = advanceToNext && unit?.parentUnitId && unit.parentUnitId === units[selected + 1]?.parentUnitId
    ? copy.personalCourseNextLesson : copy.personalCourseNextUnit;
  const nextLabel = unit?.assessmentId ? copy.personalCourseStartPractice : advanceToNext
    ? nextStudyLabel : copy.personalCourseBackToContent;
  const unitRooms = course.data?.memorySources?.filter(source => source.objectiveId === unit?.objectiveId && source.palaceSceneId);
  const savedScene = (unitRooms?.find(source => source.memorySetId === reviewMemoryId) ?? unitRooms?.[0])?.palaceSceneId;
  const destinationRoom = savedScene ?? roomId;
  const roomAction = palace.enabled && unit?.studyItems.length ? {
    sceneId: destinationRoom ?? undefined,
    reviewing: !!savedScene,
    label: savedScene ? (zh ? '开始回想' : 'Start recall') : destinationRoom ? copy.personalCoursePlaceWords : (zh ? '选择记忆房间' : 'Choose a memory room'),
    onPress: (skippedWriting?: boolean) => {
      if (leavingForRoom.current) return;
      const roomParams = { courseId, unitId: unit.id, ...(skippedWriting === true ? { skippedWriting: '1' } : {}) };
      leavingForRoom.current = true;
      if (savedScene && reviewObjectiveId) {
        router.replace({ pathname: '/education/word-list-palace', params: { ...roomParams, sceneId: savedScene, fromReview: '1', reviewMemoryId } });
      } else if (destinationRoom) {
        router.push({ pathname: '/education/word-list-palace', params: { ...roomParams, sceneId: destinationRoom } });
      } else {
        router.push({ pathname: '/education/word-list-room', params: roomParams });
      }
    },
  } : undefined;
  const objective = unit ? { id: unit.objectiveId, title: unit.title, studyItems: unit.studyItems, recommendedMemorySet: null } : undefined;
  const wordGames = unit ? practiceFor(unit) : undefined;
  const currentGameRevision = unit && wordGames ? personalWordGameRevision(unit.studyItems, wordGames.activities) : null;
  const integratedQuestions = !!unit && integratesAllPersonalQuestions(
    guidedProgress?.lessons.find(lesson => lesson.assessmentId === unit.assessmentId)?.questionCount, unit.wordQuestions ?? [], wordGames?.activities ?? []);
  const finishUnit = () => {
    setIntegratedSession(null);
    setReplaying(false);
    if (advanceToNext) openStudy(selected + 1);
    else setSelected(null);
  };
  const finishWordGames = () => {
    if (unit?.assessmentId && !integratedQuestions) openPractice(unit.assessmentId);
    else finishUnit();
  };
  const finishWordGamesLabel = unit?.assessmentId && !integratedQuestions ? copy.practiceContinue : advanceToNext
    ? nextStudyLabel : copy.personalCourseBackToContent;
  const closeStudy = () => {
    if (selected === null || (reviewObjectiveId && router.canGoBack())) router.back();
    else setSelected(null);
  };
  const changeReading = (value: LearningReadingPosition) => {
    if (!unit) return;
    setReading(value);
    activity.touch({ source: 'personal', courseId, sectionId: unit.id, position: value.position, finished: value.finished });
    if (positionRef.current?.objectiveId === unit.objectiveId) savePosition({ ...positionRef.current, readingPosition: value.position, readingFinished: value.finished });
  };
  const studyStatus = <>
    {online && prepare.isError ? <View><Text accessibilityRole="alert" style={s.small}>{zh ? '无法准备服务器练习，可以重试。' : 'Could not prepare server practice. Try again.'}</Text><LearningButton secondary label={zh ? '重试' : 'Retry'} onPress={() => prepare.mutate()} /></View> : null}
    {online && practice.isPending ? <MemoStatus loading message={copy.personalCoursePreparingPractice} /> : practice.isError ? <MemoStatus message={copy.personalCoursePracticeLoadError} /> : null}
    {activity.saveError ? <Text accessibilityRole="alert" style={s.small}>{copy.personalCourseReadingSaveError}</Text> : null}
    {sync.loadError ? <Text accessibilityRole="alert" style={s.small}>{zh ? '无法同步学习位置，本次保存在此设备。重新连接后可比较并选择要继续的位置。' : 'Your position is saved on this device. Reopen when connected to compare and choose where to continue.'}</Text> : null}
    {sync.status === 'conflict' ? <Text accessibilityRole="alert" style={s.small}>{zh ? '词表或学习位置已在另一台设备更新。为避免覆盖，请重新打开词表。' : 'This list or its position changed on another device. Reopen it to avoid overwriting changes.'}</Text> : null}
    {sync.status === 'error' ? <View><Text accessibilityRole="alert" style={s.small}>{zh ? '学习位置尚未同步。' : 'Your learning position has not synced.'}</Text>
      <LearningButton secondary label={zh ? '重试同步' : 'Retry sync'} onPress={sync.retry} /></View> : null}
  </>;
  if (course.data?.readyToLearn && needsCourseLanguage) return <LearningThemeContext.Provider value={subjectTheme}>
    <MemoPage title={course.data.title} eyebrow={copy.publicCourseOverviewEyebrow} onBack={() => router.back()}>
      <Text style={s.body}>{zh ? '为未标注语言的内容选择语言，已有的词语语言会保留。' : 'Choose a language for items without one. Existing item languages are kept.'}</Text>
      {([['en', 'English'], ['zh-Hans', '简体中文'], ['zh-Hant', '繁體中文'], ['ms', 'Bahasa Melayu']] as const).map(([code, label]) =>
        <LearningButton key={code} secondary label={label} disabled={!online || setLanguage.isPending} onPress={() => setLanguage.mutate(code)} />)}
      {setLanguage.isError ? <Text accessibilityRole="alert" style={s.small}>{zh ? '无法设置语言，请确认课程内容使用相同语言后重试。' : 'Could not set the language. Check that the course content uses the same language and try again.'}</Text> : null}
    </MemoPage>
  </LearningThemeContext.Provider>;
  if (needsChoice) return <View style={s.page}>
    <CommonHeader variant="hero" title={copy.personalCourseTitle} showAiCredits={false} backAction={() => router.back()} />
    <View style={[s.card, { margin: appSpacing.lg, gap: appSpacing.md }]}>
      <Text accessibilityRole="header" style={s.title}>{zh ? '选择继续的位置' : 'Choose where to continue'}</Text>
      <Text style={s.body}>{zh ? '此设备有尚未同步的位置，服务器也有不同的记录。选择后才会更新服务器；如果词表已修改，学习会从头开始。' : 'This device has an unsynced position and the server has a different one. The server changes only after you choose. If the list changed, learning starts over.'}</Text>
      <LearningButton label={zh ? '使用此设备的位置' : 'Use this device’s position'} onPress={() => { setChoice({ identity: reconciliationIdentity, value: 'device' }); setReconciliation({ identity: reconciliationIdentity, conflict: false }); }} />
      <LearningButton secondary label={sync.cursor?.contentCurrent && sync.cursor.gameVersion === 1 && units.some(item => item.objectiveId === sync.cursor?.objectiveId) ? (zh ? '使用服务器位置' : 'Use server position') : (zh ? '从头开始' : 'Start over')}
        onPress={() => { activity.touch({ source: 'personal', courseId, syncPending: false }); setChoice({ identity: reconciliationIdentity, value: 'server' }); setReconciliation({ identity: reconciliationIdentity, conflict: false }); }} />
    </View>
  </View>;
  const openingOverview = selected === null && online && !!user?.id && !course.isError &&
    !progress.isError && !prepare.isError && !progress.isPaused && !prepare.isPaused && !sync.paused &&
    course.data?.readyToLearn && !studyReady;
  if (openingOverview || (autoLaunch && !!user?.id)) {
    return <LoadingView description={copy.publicCourseLoading} />;
  }
  if (integratedSession?.identity === learningIdentity && user?.id && unit) return <LearningThemeContext.Provider value={subjectTheme}>
    <EducationGuidedLearningPlayer key={`${user.id}:${integratedSession.session.sessionId}`} session={integratedSession.session} userId={user.id}
      personalCourse integrated replay={replaying} audioWords={(unit.wordQuestions ?? []).flatMap(link => {
        const word = wordGames?.words.find(item => item.id === link.studyItemId);
        return word && wordGames ? [{ questionId: link.questionId, text: word.name, language: word.languageCode ?? wordGames.language }] : [];
      })} onExit={() => { setIntegratedSession(null); closeStudy(); }} onComplete={finishUnit} onUnavailable={() => setIntegratedSession(null)} />
  </LearningThemeContext.Provider>;
  if (unit && objective && wordGames && course.data?.readyToLearn && !course.isError) return <View style={s.page}>
    <MemoPersonalWordLesson key={`${user?.id}:${courseId}:${unit.id}:${unit.assessmentId ?? ''}:${currentGameRevision}`} objective={objective} games={wordGames}
      grading={{ courseId, assessmentId: unit.assessmentId, links: unit.wordQuestions ?? [] }}
      reading={reading} onReadingChange={changeReading} onClose={closeStudy} roomAction={roomAction} finishAction={{ label: finishWordGamesLabel, onPress: finishWordGames }}
      initialGameStep={currentGameRevision === savedGameRevision ? gameStep : null} onGameStepChange={step => {
        setGameStep(step); setSavedGameRevision(currentGameRevision);
        activity.touch({ source: 'personal', courseId, sectionId: unit.id, gameStep: step, gameRevision: currentGameRevision });
        if (positionRef.current?.objectiveId === unit.objectiveId) savePosition({ ...positionRef.current, gameStep: step });
      }} />
    {studyStatus}
  </View>;
  if (unit && objective && course.data?.readyToLearn && !course.isError) return <View style={[s.page, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
    <MemoLessonDiscovery objective={objective} reading={reading} onReadingChange={changeReading}
      finishLabel={nextLabel} onFinish={next} onClose={closeStudy} alternateAction={roomAction} />
    {studyStatus}
  </View>;
  if (selected === null && course.data?.readyToLearn) return <LearningThemeContext.Provider value={subjectTheme}>
    <MemoPage title={course.data.title} eyebrow={copy.publicCourseOverviewEyebrow} onBack={() => router.back()}
      actions={<PersonalCourseActions key={courseId} course={course.data} />}
      footer={groups.length > 1 && !expandedUnit && continueIndex >= 0 && !progressPending && !progress.isError ? <LearningButton disabled={!studyReady}
        label={sync.cursor?.contentCurrent || lastActivity?.sectionId || currentLessons.some(lesson => lesson.isStarted) ? copy.personalCourseContinueLearning : copy.personalCourseStartLearning}
        onPress={() => { setReplaying(false); openStudy(continueIndex, true); }} /> : undefined}>
      <MemoCourseSummary title={course.data.title} coverImagePath={course.data.coverImagePath} eyebrow={copy.personalCourseHeroSubtitle}
        description={savedBeforePractice
          ? (zh ? '词语已保存。开始完整课节，练习听说读写。' : 'Words saved. Start the full lesson to practise your words.')
          : scheduledWords && !completedAssessments
          ? (zh ? `已有 ${scheduledWords} 个词加入复习计划` : `${scheduledWords} ${scheduledWords === 1 ? 'word' : 'words'} scheduled for review`)
          : courseProgress === '—' ? copy.personalCourseStudyIntro : copy.pathCount(completedAssessments, units.length)}
        stats={[{ value: groups.length, label: groups.length === 1 ? copy.courseUnitStat : copy.courseUnitsStat }, { value: cardCount, label: cardCount === 1 ? copy.courseStudyCardStat : copy.courseStudyCardsStat }, savedBeforePractice
          ? { value: scheduledWords, label: zh ? '已安排复习' : 'In review' }
          : { value: courseProgress, label: copy.courseProgressStat }]} />
      <QueryNotice sources={[course, ...(!isWordCourse || hasAssessments ? [progress] : [])]} error={copy.personalCourseProgressLoadError} />
      {reviewObjectiveId && launchIndex < 0 ? <Text accessibilityRole="alert" style={s.small}>{copy.publicCourseLessonUnavailable}</Text> : null}
      <MemoCourseMap expandedUnit={expandedUnit}
        onToggleUnit={groups.length === 1 ? undefined : id => setExpandedUnit(id === expandedUnit ? undefined : id)}
        units={groups.map(({ id, title, lessons }) => {
          const complete = lessons.every(({ index }) => completed(index));
          const cards = lessons.reduce((sum, { item }) => sum + item.studyItems.length, 0);
          return {
            id, title, complete,
            nextStep: studyReady && !progress.isError ? lessons.findIndex(({ index }) => index === continueIndex && !completed(index)) + 1 || undefined : undefined,
            steps: lessons.map(({ index }) => completed(index)), words: lessons.flatMap(({ item }) => item.studyItems),
            summary: copy.courseUnitSummary(complete, lessons.length, cards),
            content: <>
              {lessons.map(({ item, index }, position) => {
                const done = completed(index);
                const lessonName = position === 0 && /^(unit|单元)\s*\d+$/i.test(item.title) ? copy.draftLessonNumber(1) : item.title;
                return <CourseLessonRow key={item.id} embedded words={item.studyItems} title={lessonName} number={position + 1}
                  complete={done} actionLabel={savedBeforePractice ? (zh ? '开始完整课节' : 'Start full lesson') : undefined} disabled={!studyReady || progress.isError}
                  started={index === currentIndex || index === remoteIndex || index === lastActivityIndex ||
                    currentLessons.some(lesson => lesson.assessmentId === item.assessmentId && lesson.isStarted)}
                  onPress={() => { setReplaying(done); openStudy(index, !done); }} />;
              })}
              <CourseMemories embedded sources={course.data?.memorySources?.filter(source => lessons.some(({ item }) => item.objectiveId === source.objectiveId))} />
            </>,
          };
        })} />
      <CourseMemories sources={course.data.memorySources?.filter(source => !units.some(item => item.objectiveId === source.objectiveId))} />
      {studyStatus}
    </MemoPage>
  </LearningThemeContext.Provider>;
  return <LearningThemeContext.Provider value={subjectTheme}><View style={s.page}>
    <CommonHeader variant="hero" title={selected !== null ? (course.data?.title ?? copy.personalCourseStudyContent) : copy.personalCourseTitle} showAiCredits={false} backAction={closeStudy} />
    {course.isPending || course.isError || !course.data ? <QueryNotice inset sources={[course]} error={copy.personalCourseLoadError} />
      : !course.data.readyToLearn ? <View style={s.card}><Text style={s.body}>{copy.personalCourseDraft}</Text><LearningButton label={copy.personalCourseContinueEditing} onPress={() => router.replace(`/education/create-course?draftId=${courseId}` as Href)} /></View>
        : null}
    {studyStatus}
  </View></LearningThemeContext.Provider>;
}
