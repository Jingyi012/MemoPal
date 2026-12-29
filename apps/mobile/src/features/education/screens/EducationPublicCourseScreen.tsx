import LoadingView from '@/components/LoadingView';
import { QueryNotice, useOnline } from '@/components/ui/QueryNotice';
import { recallPlaces } from '../utils/recallPlaces';
import { RoomRecallComplete, type RecallSummary } from '../components/RoomRecallComplete';
import { mapCourseAssessments } from '../utils/educationCourseUnits';
import { useMemorySet } from '@/features/memory-sets/hooks/useMemorySets';
import { usePalaceScene } from '@/features/palace-scenes/hooks/usePalaceScenes';
import { useLessonExit } from '../hooks/useLessonExit';
import { useCourseLaunch } from '../hooks/useCourseLaunch';
import { publicStudyTarget } from '../utils/courseStudyTarget';
import { RoomPlacementChangedError, wordRoomSaveError } from '../utils/wordRoomSaveError';
import { configuredPublicPractice } from '../utils/configuredPublicPractice';
import { AppText as Text } from '@/components/ui/AppText';
import { AppTextInput as TextInput } from '@/components/ui/AppTextInput';
import {appSpacing, appRadii, appTextStyles} from '@/theme/designSystem';
import { ActionMenuSheet } from '@/components/ActionMenuSheet';
import { useLearningActivity } from '../hooks/useLearningActivity';
import { createLearningStyles as createThemedStyles, learningTypography as typography } from '@/features/education/theme/learningTheme';
import { MemoButton, MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { MemoCourseOverview, MemoLessonPreview } from '../components/MemoCourseContent';
import AnimatedPressable from '@/components/AnimatedPressable';
import { ConfirmModal } from '@/components/ConfirmModal';
import { useEducationCopy } from '@/features/education/i18n';
import type { LearningReadingPosition } from '../components/LearningStudySession';
import { MemoLessonStages } from '../components/MemoLessonStages';
import { vocabularyArtwork } from '../components/MemoVocabularyArt';
import { personalWordGameRevision, personalWordPractice } from '../utils/personalWordPractice';
import { bindStarterGameQuestions, nextStarterGameStep, reconcileSavedStarterGameStep, starterGameAnswer } from '../utils/starterGameQuestions';
import { educationPracticeApi } from '../api/educationPractice.api';
import { publicRoomSaveIdentity } from '../services/publicRoomSaveIdentity';
import { matchesRoomPlacement, savedPublicPlacement, savePublicRoomWithIdentity } from '../utils/publicRoomSave';
import { linkCourseMemory } from '../api/personalStudy.api';
import type { EducationAttemptAnswerDto } from '../types/question.types';
import { PRACTICE_KEYS } from '@/features/practice-attempts/queryKeys';
import { nextPublicStudyStep, restorePublicGameStep, shouldShowPublicStudyPrelude } from '../utils/publicWordStudyFlow';
import starterRooms from '@/features/onboarding/assets/starter-rooms.json';
import { StarterRoomPractice } from '@/features/onboarding/components/StarterRoomPractice';
import { buildGuestMemoryRequest, type GuestRecallResult, type GuestStarterSave } from '@/features/onboarding/utils/guestStarterSave';
import { palaceSceneApi } from '@/features/palace-scenes/api/palaceScene.api';
import { memorySetApi } from '@/features/memory-sets/api/memorySet.api';
import { MEMORY_SET_KEYS } from '@/features/memory-sets/queryKeys';
import { useMilestones } from '@/features/gamification/shared/hooks/useMilestones';
import { lockedMilestoneIds } from '@/features/gamification/shared/utils/milestoneDisplay';
import { refreshRoomRecall, submitRoomRecall } from '../services/submitRoomRecall';
import { useIsFocused } from '@react-navigation/native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import { studyObjectivesForLesson } from '../utils/educationObjectiveLesson';
import type { EducationGuidedLearningSession, GuidedStarterRoomResult } from '../types/educationPractice.types';
import { LearningButton, LearningThemeContext, useLearningStyles, learningThemeFor, useLearningCopy } from '../components/LearningUi';
import Ionicons from '@/core/icons/ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EDUCATION_PRACTICE_KEYS, useEducationGuidedCourseProgress, useEducationPublicCourse, useEducationPublicCourseSave, useReportEducationCourse, useStartOrResumeEducationGuidedSession } from '@/features/education/hooks/useEducationPracticeItems';
import * as Linking from 'expo-linking';
import { Stack, Redirect, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Bookmark, Share2, Flag } from '@/core/icons';
import { BackHandler, Platform, Share, StyleSheet, View } from 'react-native';
import Toast from 'react-native-toast-message';
import { useMemoReducedMotion } from '@/contexts/UserStateContext';
import { useCallback, useRef, useState } from 'react';
import { useAuth } from '@/contexts/AuthProvider';
import { tryCoursePreviewBrowserBack } from '../utils/educationPreviewHistory';
import { PracticeRulesBoundary } from '../components/PracticeRulesBoundary';
import type { PracticeRules } from '../../../../../../shared/learning/practiceRules.ts';

export default function EducationPublicCourseScreen() {
  const { courseId = '' } = useLocalSearchParams<{ courseId: string }>();
  const course = useEducationPublicCourse(courseId);
  const guidedProgress = useEducationGuidedCourseProgress(courseId);
  const loading = !course.isError && !guidedProgress.isError && (course.isLoading || guidedProgress.isLoading);
  return <PracticeRulesBoundary courseLoading={loading}>
    {rules => <Course rules={rules} course={course} guidedProgress={guidedProgress} />}
  </PracticeRulesBoundary>;
}

function Course({ rules, course, guidedProgress }: {
  rules: PracticeRules;
  course: ReturnType<typeof useEducationPublicCourse>;
  guidedProgress: ReturnType<typeof useEducationGuidedCourseProgress>;
}) {
  const { courseId = '', resume, lesson, reviewMemoryId, assessmentId, preview: legacyPreview, fromLearn, unit } = useLocalSearchParams<{
    courseId: string; resume?: string; lesson?: string; reviewMemoryId?: string; assessmentId?: string; preview?: string; fromLearn?: string; unit?: string;
  }>();
  const preview = assessmentId ?? legacyPreview;
  const { styles: ls } = useLearningStyles();
  const copy = useEducationCopy();
  const ui = useLearningCopy();
  const reduceMotion = useMemoReducedMotion();
  const insets = useSafeAreaInsets();
  const [menuOpen, setMenuOpen] = useState(false);
  const [studyPrelude, setStudyPrelude] = useState<{ assessmentId: string; objectiveIds: string[]; index: number; replay?: boolean } | null>(null);
  const [gameStep, setGameStep] = useState<number | null>(null);
  const skippedWriting = useRef<number | null>(null);
  const [gameComplete, setGameComplete] = useState(false);
  const [resumingGame, setResumingGame] = useState(false);
  const [roomRound, setRoomRound] = useState<{ visible: boolean; clientCreateId: string; stories?: Record<string, string>; placements: Record<string, string> }>();
  const [reading, setReading] = useState<LearningReadingPosition>({ position: 0, finished: false });
  const focused = useIsFocused();
  const { styles, theme } = useStyles();
  const router = useRouter();
  const [summary, setSummary] = useState<RecallSummary>();
  const objectiveId = studyPrelude?.objectiveIds[studyPrelude.index];
  const reviewSource = course.data?.memorySources?.find(source => reviewMemoryId
    ? source.memorySetId === reviewMemoryId : studyPrelude?.replay && source.objectiveId === objectiveId);
  const reviewMemory = useMemorySet(reviewSource?.memorySetId ?? '');
  const reviewScene = usePalaceScene(reviewSource?.palaceSceneId ?? '');
  const saveCourse = useEducationPublicCourseSave(courseId);
  const reportCourse = useReportEducationCourse();
  const online = useOnline();
  const startGuided = useStartOrResumeEducationGuidedSession();
  const { user, isLoading: authLoading } = useAuth();
  const activity = useLearningActivity({ reviewing: !!reviewMemoryId });
  const shouldStart = online && resume === '1' && !preview && !course.isError && !course.isPaused && !guidedProgress.isError &&
    !guidedProgress.isPaused && user?.accountMode !== 'RestrictedLearner';
  const autoLaunch = useCourseLaunch(shouldStart ? JSON.stringify([user?.id, courseId, lesson]) : null,
    !!user?.id && !!course.data && guidedProgress.isSuccess && !activity.isPending && focused, () => {
      const id = lesson ?? guidedProgress.data?.nextRecommendedAssessmentId ?? course.data?.assessments[0]?.id;
      if (!id || !course.data?.assessments.some(entry => entry.id === id)) return;
      const selected = guidedProgress.data?.lessons.find(entry => entry.assessmentId === id);
      void openGuidedLesson(id, false, undefined, !!selected?.isComplete);
    });
  const userIdRef = useRef(user?.id);
  const courseRefreshRef = useRef(course.refetch);
  const progressRefreshRef = useRef(guidedProgress.refetch);
  courseRefreshRef.current = course.refetch;
  progressRefreshRef.current = guidedProgress.refetch;
  const activeRef = useRef(false);
  const screenEpochRef = useRef(0);
  const startInFlightRef = useRef(false);
  const gameCheckInFlightRef = useRef(false);
  const gameSessionRef = useRef<{ identity: string; session: EducationGuidedLearningSession } | null>(null);
  const gameCheckRef = useRef<{ identity: string; step: number; response: string; questionId: string; requestId: string; answer: EducationAttemptAnswerDto } | null>(null);
  const roomSaveInFlight = useRef(false);
  const roomBackRef = useRef<(() => void) | undefined>(undefined);
  const registerRoomBack = useCallback((back: () => void) => { roomBackRef.current = back; }, []);
  const queryClient = useQueryClient();
  const { milestones } = useMilestones();
  const screenIdentity = `${courseId}:${user?.id ?? ''}:${user?.accountMode ?? ''}`;
  const screenIdentityRef = useRef(screenIdentity);
  screenIdentityRef.current = screenIdentity;
  userIdRef.current = user?.id;
  const roomSave = useMutation({
    mutationFn: async ({ input, recall, accountId, epoch, assessmentId, objectiveId, studyItems, selectedMemoryId }: { selectedMemoryId?: string; input: GuestStarterSave; recall: GuestRecallResult; accountId: string; epoch: number; assessmentId: string;
      objectiveId: string; studyItems: readonly { id: string; position: number; primary: string; secondary: string | null; contentVersion: number }[] }) => {
      const scene = await palaceSceneApi.getById(input.starter.room.palaceSceneId);
      if (userIdRef.current !== accountId || screenEpochRef.current !== epoch || !activeRef.current) {
        throw new Error('Reopen the lesson to save your memory.');
      }
      const candidates = course.data?.memorySources?.filter(source =>
        source.objectiveId === objectiveId && source.palaceSceneId === scene.id &&
        (!selectedMemoryId || source.memorySetId === selectedMemoryId)) ?? [];
      let target;
      for (const source of candidates) {
        const memory = await memorySetApi.getById(source.memorySetId);
        if (matchesRoomPlacement(memory, scene, input)) { target = memory; break; }
      }
      if (selectedMemoryId && !target) throw new RoomPlacementChangedError();
      if (!target) {
        const { clientCreateId: _unused, ...request } = buildGuestMemoryRequest(input, scene);
        const fingerprint = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, JSON.stringify(request));
        const created = await savePublicRoomWithIdentity(fingerprint, () => Crypto.randomUUID(),
          publicRoomSaveIdentity(accountId, courseId, assessmentId),
          () => userIdRef.current === accountId && screenEpochRef.current === epoch && activeRef.current,
          identity => memorySetApi.create({ ...request, clientCreateId: identity.clientCreateId }));
        if (userIdRef.current !== accountId || screenEpochRef.current !== epoch || !activeRef.current) throw new Error('Reopen the lesson to save your memory.');
        const ordered = [...studyItems].sort((a, b) => a.position - b.position);
        if (ordered.length !== input.starter.lesson.words.length) throw new Error('The lesson changed. Reopen it to save your room.');
        const items = ordered.map((study, index) => {
          const word = input.starter.lesson.words[index];
          const memoryItem = created.items.find(item => item.position === index + 1);
          if (!memoryItem || study.primary !== word.name || (study.secondary?.trim() ?? '') !== word.meaning) throw new Error('The lesson changed. Reopen it to save your room.');
          return { studyItemId: study.id, memoryItemId: memoryItem.id, contentVersion: study.contentVersion };
        });
        await linkCourseMemory(courseId, { memorySetId: created.id, objectiveId, assessmentId, items });
        target = created;
      }
      if (userIdRef.current !== accountId || screenEpochRef.current !== epoch || !activeRef.current) throw new Error('Reopen the lesson to save your memory.');
      const receipt = await submitRoomRecall(input.starter, recall, target, lockedMilestoneIds(milestones));
      return { sceneId: scene.id, memorySetId: target.id, name: scene.name, ...receipt };
    },
    onSuccess: (receipt, { accountId }) => {
      if (userIdRef.current !== accountId) return;
      refreshRoomRecall(queryClient, receipt.memorySetId);
      void queryClient.invalidateQueries({ queryKey: MEMORY_SET_KEYS.lists() });
      void queryClient.invalidateQueries({ queryKey: EDUCATION_PRACTICE_KEYS.publicCourse(accountId, courseId) });
    },
    retry: false,
  });
  useFocusEffect(useCallback(() => {
    screenIdentityRef.current = screenIdentity;
    activeRef.current = true;
    screenEpochRef.current++;
    startInFlightRef.current = false;
    setResumingGame(false);
    if (user?.id && user.accountMode !== 'RestrictedLearner')
      void Promise.allSettled([courseRefreshRef.current(), progressRefreshRef.current()]);
    return () => { activeRef.current = false; screenEpochRef.current++; startInFlightRef.current = false; };
  }, [screenIdentity, user?.id, user?.accountMode]));
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('inappropriate');
  const [reportDetails, setReportDetails] = useState('');

  const leave = useLessonExit(() => exitLesson(), roomSave.isPending || startGuided.isPending, false);
  const preludeObjective = course.data?.objectives.find(objective => objective.id === studyPrelude?.objectiveIds[studyPrelude.index]);
  const requestLeave = leave.request;
  const backPrelude = useCallback(() => {
    if (roomSaveInFlight.current || startInFlightRef.current || gameCheckInFlightRef.current) return;
    if (roomRound?.visible) {
      roomBackRef.current?.();
      return;
    }
    requestLeave();
  }, [requestLeave, roomRound?.visible]);
  useFocusEffect(useCallback(() => {
    if (!preludeObjective) return;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => { backPrelude(); return true; });
    return () => listener.remove();
  }, [backPrelude, preludeObjective]));
  if (!authLoading && !user?.id) return <Redirect href="/login" />;
  if (user?.accountMode === 'RestrictedLearner') return <Redirect href="/education/assignments" />;

  const subjectTheme = learningThemeFor(course.data?.title ?? '', theme, course.data?.subjectCode);
  const lessons = guidedProgress.data?.lessons ?? [];
  const preludeLesson = lessons.find(lesson => lesson.assessmentId === studyPrelude?.assessmentId);
  const integratedPractice = preludeLesson && preludeObjective && studyPrelude?.objectiveIds.length === 1
    ? integratedPracticeFor(preludeLesson, preludeObjective.id) : undefined;
  const starterPractice = preludeLesson && preludeObjective
    ? integratedPractice ?? wordPracticeFor(preludeObjective)
    : undefined;
  const playingStarterGame = starterPractice && gameStep !== null;
  const configuredRoom = starterPractice?.starterRoom;
  const restored = configuredRoom && reviewSource && reviewSource.objectiveId === preludeObjective?.id &&
    reviewMemory.data && reviewScene.data ? savedPublicPlacement(configuredRoom, reviewScene.data, reviewMemory.data) : undefined;
  const starterRoom = restored?.starter ?? (configuredRoom && roomRound?.stories ? {
    ...configuredRoom, room: { ...configuredRoom.room, spots: configuredRoom.room.spots.map(spot =>
      ({ ...spot, story: roomRound.stories?.[spot.id] ?? spot.story })) },
  } : configuredRoom);
  const closePrelude = () => {
    if (roomSaveInFlight.current) return;
    leave.reset();
    roomBackRef.current = undefined;
    setGameStep(null);
    setRoomRound(undefined);
    skippedWriting.current = null;
    setStudyPrelude(null);
    roomSave.reset();
  };
  const exitLesson = () => {
    if (roomSaveInFlight.current) return;
    closePrelude();
    if (resume === '1' && lesson && router.canGoBack()) router.back();
  };
  const startAssessment = (assessmentId: string, starterResult?: GuidedStarterRoomResult) => {
    if (roomSaveInFlight.current) return;
    // A skipped answer remains unsolved. Resume there on the next visit instead of
    // immediately opening the assessment player on the same question.
    if (skippedWriting.current !== null && !gameComplete && integratedPractice) {
      changeGameStep(skippedWriting.current);
      closePrelude();
      void guidedProgress.refetch();
      Toast.show({ type: 'info', text1: ui.zh ? '已保留进度，下次可以补练跳过的词' : 'Progress saved. Pick up the skipped word next time.' });
      return;
    }
    if (!starterResult) closePrelude();
    void openGuidedLesson(assessmentId, true, starterResult, !!studyPrelude?.replay && !starterResult);
  };
  const openRoomPractice = () => {
    roomBackRef.current = undefined;
    const clientCreateId = Crypto.randomUUID();
    setRoomRound(current => ({ visible: true, clientCreateId: current?.clientCreateId ?? clientCreateId,
      stories: current?.stories, placements: current?.placements ?? {} }));
  };
  const saveRoom = async (recall: GuestRecallResult, score: number, feedbackDone?: Promise<void>) => {
    if (!starterRoom || !roomRound || !studyPrelude || !preludeObjective || !user?.id || roomSaveInFlight.current || startInFlightRef.current) return;
    roomSaveInFlight.current = true;
    const epoch = screenEpochRef.current;
    const savedRoom = await roomSave.mutateAsync({
      input: { starter: starterRoom, placements: restored?.placements ?? roomRound.placements, clientCreateId: roomRound.clientCreateId },
      selectedMemoryId: restored ? reviewSource?.memorySetId : undefined,
      recall, accountId: user.id, epoch, assessmentId: studyPrelude.assessmentId,
      objectiveId: preludeObjective.id, studyItems: preludeObjective.studyItems,
    }).catch(() => undefined);
    await feedbackDone;
    roomSaveInFlight.current = false;
    if (savedRoom && activeRef.current && epoch === screenEpochRef.current && userIdRef.current === user.id) {
      const places = recallPlaces(starterRoom, restored?.placements ?? roomRound.placements, recall, ui.zh ? 'zh' : 'en');
      const skipped = skippedWriting.current;
      if (studyPrelude.replay || preludeLesson?.isComplete || skipped !== null) {
        if (skipped !== null && !preludeLesson?.isComplete) {
          changeGameStep(skipped);
          void guidedProgress.refetch();
        } else {
          activity.touch({ source: 'public', courseId, lessonId: studyPrelude.assessmentId,
            repeatInProgress: false, gameStep: null, gameRevision: null });
        }
        setSummary({ ...savedRoom, skippedWriting: skipped !== null, places, title: starterRoom.lesson.title, correct: score, total: recall.responses.length });
        closePrelude();
        return;
      }
      startAssessment(studyPrelude.assessmentId, {
        wordCount: starterRoom.lesson.words.length, recallCorrect: score, recallCount: starterRoom.recallCount, savedRoom, places,
      });
    }
  };
  const assessment = course.data?.assessments.find(({ id }) => id === preview);
  const readingActivity = activity.data?.find(item => item.source === 'public' && item.courseId === courseId && item.sectionId);
  const { assessment: recommendedAssessment, started } = publicStudyTarget(
    course.data?.assessments ?? [], lessons, readingActivity?.lessonId, guidedProgress.data?.nextRecommendedAssessmentId,
  );
  const lessonIndex = lessons.findIndex(({ assessmentId }) => assessmentId === assessment?.id);
  const previewLesson = lessons[lessonIndex];
  const previewObjectiveIds = studyObjectivesForLesson(course.data?.objectives ?? [], previewLesson);
  const previewObjective = previewObjectiveIds.length === 1 ? course.data?.objectives.find(item => item.id === previewObjectiveIds[0]) : undefined;
  const previewIntegratedPractice = previewLesson && previewObjective ? integratedPracticeFor(previewLesson, previewObjective.id) : undefined;
  const previewPractice = previewIntegratedPractice ?? (previewObjective ? wordPracticeFor(previewObjective) : undefined);
  const openMemory = (id: string) => router.push({ pathname: '/community/education/[courseId]/memory', params: { courseId, memorySetId: id } });
  const multipleUnits = course.data && mapCourseAssessments(course.data, lessons).units.length > 1;
  const back = () => {
    const source = fromLearn === '1' ? 'learn' : 'course';
    if (preview && Platform.OS === 'web' && tryCoursePreviewBrowserBack(courseId, source)) return;
    if (router.canGoBack()) router.back();
    else if (preview && source === 'learn') router.replace('/(tabs)');
    else if (preview) router.replace({ pathname: '/community/education/[courseId]', params: { courseId, unit } });
    else router.replace('/discover');
  };
  const shareCourse = () => {
    setMenuOpen(false);
    const url = Linking.createURL(`community/education/${encodeURIComponent(courseId)}`);
    void Share.share({ message: `${course.data?.title}\n${copy.sharePublicCourseOpenLink}: ${url}`, title: copy.sharePublicCourseTitle }).catch(() => Toast.show({ type: 'error', text1: copy.sharePublicCourseError }));
  };
  if (summary) return <RoomRecallComplete result={summary} publicCourseId={courseId} fromReview={!!reviewMemoryId}
    onDone={() => { setSummary(undefined); exitLesson(); }} />;
  if (studyPrelude && preludeObjective) return <LearningThemeContext.Provider value={subjectTheme}>
    <Stack.Screen options={{ gestureEnabled: false }} />
      <View style={{ flex: 1, backgroundColor: theme.canvas, paddingTop: playingStarterGame ? 0 : insets.top, paddingBottom: playingStarterGame || roomRound?.visible ? 0 : insets.bottom }}>
        {leave.dialog}
        {studyPrelude && starterRoom && roomRound?.visible ? <StarterRoomPractice
          courseWords={course.data?.objectives.flatMap(objective => objective.studyItems.map(item => item.primary))}
          starter={starterRoom} onProgress={leave.markProgress} placements={restored?.placements ?? roomRound.placements} choiceCount={rules.matchingChoices}
          recallOnly={!!restored} onAutoSave={starterRoom.room.palaceSceneId ? saveRoom : undefined}
          onStories={restored || roomSave.isSuccess ? undefined : stories => setRoomRound(current =>
            current?.clientCreateId === roomRound.clientCreateId ? { ...current, stories: { ...current.stories, ...stories } } : current)}
          onPlacementsChange={placements => setRoomRound(current => current ? { ...current, placements } : current)}
          onBackToGames={() => setRoomRound({ ...roomRound, visible: false })} onExit={leave.request}
          registerBack={registerRoomBack}
          resultPending={roomSave.isPending || startGuided.isPending} resultActions={(score, _total, recall) => <>
            {roomSave.isError ? <MemoStatus message={wordRoomSaveError(roomSave.error, ui.zh)} /> : null}
            {startGuided.isError ? <MemoStatus message={copy.guidedLessonSessionError} /> : null}
            {roomSave.data ? <Text accessibilityLiveRegion="polite" style={ls.body}>{restored ? (ui.zh ? '本次回想已保存' : 'Recall saved') : copy.publicCourseRoomSaved}</Text> : null}
            {starterRoom.room.palaceSceneId && !roomSave.isSuccess ? <MemoButton
              label={roomSave.isPending ? copy.publicCourseSaving : copy.publicCourseRetrySave}
              disabled={!online || roomSave.isPending || startGuided.isPending} onPress={() => void saveRoom(recall, score)} /> : null}
            <MemoButton secondary={!!starterRoom.room.palaceSceneId && !roomSave.isSuccess}
              label={startGuided.isPending ? copy.publicCourseOpening : starterRoom.room.palaceSceneId && !roomSave.isSuccess
                ? restored ? (ui.zh ? '不保存本次回想' : 'Skip saving this recall') : (ui.zh ? '跳过保存房间' : 'Skip saving this room')
                : gameComplete ? (ui.zh ? '查看学习结果' : 'See learning results') : copy.publicCourseStartPractice}
              disabled={!online || roomSave.isPending || startGuided.isPending}
              onPress={() => startAssessment(studyPrelude.assessmentId, {
                wordCount: starterRoom.lesson.words.length, recallCorrect: score, recallCount: starterRoom.recallCount,
                savedRoom: roomSave.data,
              })} />
        </>} /> : studyPrelude && preludeObjective ? <MemoLessonStages key={preludeObjective.id}
          discovery={{ objective: preludeObjective, reading,
            onReadingChange: value => { leave.markProgress(); setReading(value); activity.touch({ source: 'public', courseId, sectionId: preludeObjective.id, lessonId: studyPrelude.assessmentId, position: value.position, finished: value.finished }); },
            onClose: backPrelude, starterLesson: !!starterPractice,
            finishLabel: starterPractice ? copy.publicCourseStartGame : studyPrelude.index < studyPrelude.objectiveIds.length - 1 ? copy.publicCourseNextStudyPoint : undefined,
            onFinish: () => {
              const next = nextPublicStudyStep('discovery', !!starterPractice, !!starterRoom, studyPrelude.index < studyPrelude.objectiveIds.length - 1);
              if (next === 'games') changeGameStep(0);
              else if (next === 'nextObjective') advanceStudyPoint();
              else startAssessment(studyPrelude.assessmentId);
            }, onMemory: openMemory }}
          game={starterPractice && gameStep !== null ? { ...starterPractice, step: gameStep, onProgress: leave.markProgress,
            onRestart: () => {
              if (gameCheckInFlightRef.current || gameCheckRef.current) return;
              skippedWriting.current = null;
              setReading({ position: 0, finished: false });
              setGameStep(null);
              activity.touch({ source: 'public', courseId, lessonId: studyPrelude.assessmentId,
                sectionId: preludeObjective.id, position: 0, finished: false, gameStep: null, gameRevision: null });
            },
            onSkipWriting: () => { if (integratedPractice) skippedWriting.current ??= gameStep; },
            checkAnswer: integratedPractice ? checkStarterAnswer : undefined,
            canCheckAnswer: integratedPractice ? index =>
              ['spell', 'write'].includes(starterPractice.activities[index].kind) : undefined,
            finishLabel: restored ? (ui.zh ? '开始回想' : 'Start recall') : starterRoom ? copy.publicCourseMeetRoom : studyPrelude.index < studyPrelude.objectiveIds.length - 1
              ? copy.publicCourseNextStudyPoint : gameComplete ? (ui.zh ? '查看学习结果' : 'See learning results') : copy.publicCourseStartPractice,
            onBack: backPrelude,
            onNext: () => {
              if (gameStep + 1 < starterPractice.activities.length) changeGameStep(gameStep + 1);
              else {
                const next = nextPublicStudyStep('games', true, !!starterRoom, studyPrelude.index < studyPrelude.objectiveIds.length - 1);
                if (next === 'room') openRoomPractice();
                else if (next === 'nextObjective') advanceStudyPoint();
                else startAssessment(studyPrelude.assessmentId);
              }
            } } : undefined} /> : null}
        {studyPrelude && preludeObjective && (activity.saveError || activity.isError) ? <View style={styles.progressWarning}>
          <MemoStatus message={copy.publicCourseDeviceProgressError} retry={() => {
            if (activity.isError) { void activity.refetch(); return; }
            activity.touch({ source: 'public', courseId, lessonId: studyPrelude.assessmentId, sectionId: preludeObjective.id,
              position: reading.position, finished: reading.finished,
              ...(preludeLesson && starterPractice ? { gameStep, gameRevision: gameRevision(preludeLesson, preludeObjective, starterPractice) } : {}) });
          }} />
        </View> : null}
      </View>
  </LearningThemeContext.Provider>;
  const openingOverview = authLoading || (online && !course.isError && !guidedProgress.isError &&
    activity.isPending);
  return <LearningThemeContext.Provider value={subjectTheme}><View style={ls.page}>
    <Stack.Screen options={{ gestureEnabled: true, animation: reduceMotion ? 'none' : 'fade_from_bottom' }} />
    {openingOverview || autoLaunch || (resume === '1' && (resumingGame || startGuided.isPending)) ? <LoadingView description={copy.publicCourseLoading} /> :
    <MemoPage key={assessment?.id ?? 'overview'} title={assessment?.title ?? course.data?.title ?? copy.publicCourseFallbackTitle}
      eyebrow={preview && !assessment ? copy.publicCoursePreviewEyebrow : assessment ? (lessonIndex < 0 ? copy.publicCoursePreviewEyebrow : copy.publicCourseLessonEyebrow(lessonIndex + 1))
        : copy.publicCourseOverviewEyebrow} onBack={back}
      footer={multipleUnits && !preview && !unit && guidedProgress.isSuccess && recommendedAssessment ? <LearningButton
        label={started ? copy.courseContinueLearning : copy.personalCourseStartLearning}
        disabled={!online || activity.isPending || startGuided.isPending || resumingGame}
        onPress={() => void openGuidedLesson(recommendedAssessment.id)}
      /> : undefined}
      actions={!preview && course.data ? <View style={styles.headerActions}>
        <AnimatedPressable accessibilityLabel={ui.more} onPress={() => setMenuOpen(true)} style={styles.headerButton}>
          <Ionicons name="ellipsis-horizontal" size={23} color={theme.ink} />
        </AnimatedPressable>
      </View> : undefined}>
      <QueryNotice sources={[course, ...(user?.id && courseId ? [guidedProgress] : [])]} loading={copy.publicCourseLoading} error={copy.publicCoursesError} />
      {course.data && <>
          {lesson && !course.data.assessments.some(entry => entry.id === lesson) ? <MemoStatus message={copy.publicCourseLessonUnavailable} /> : null}
          {saveCourse.isError ? <Text accessibilityRole="alert" style={styles.saveError}>{copy.savePublicCourseError}</Text> : null}
          {startGuided.isError ? <Text accessibilityRole="alert" style={styles.saveError}>{copy.guidedLessonSessionError}</Text> : null}
          {assessment ? <MemoLessonPreview course={course.data} assessment={assessment} lesson={previewLesson}
            starterPractice={previewPractice} integratedGames={!!previewIntegratedPractice}
            ready={online && course.isSuccess && guidedProgress.isSuccess && !activity.isPending} pending={startGuided.isPending || resumingGame} onStart={() => void openGuidedLesson(assessment.id, false, undefined, !!previewLesson?.isComplete)} onMemory={openMemory} />
            : preview ? <MemoStatus message={copy.publicCourseLessonUnavailable} />
            : <>
              <MemoCourseOverview course={course.data} progress={guidedProgress.data} recommendedId={guidedProgress.isSuccess ? recommendedAssessment?.id : undefined} expandedUnit={unit}
                readingLessonId={readingActivity?.lessonId} opening={!online || activity.isPending || startGuided.isPending || resumingGame}
                onToggleUnit={(id) => router.setParams({ unit: unit === id ? undefined : id })}
                onLesson={id => {
                  if (lessons.some(entry => entry.assessmentId === id && entry.isComplete)) void openGuidedLesson(id, false, undefined, true);
                  else void openGuidedLesson(id);
                }} onMemory={openMemory} />
            </>}
        </>}
    </MemoPage>}
    <ActionMenuSheet visible={menuOpen} title={course.data?.title ?? ui.more} onClose={() => setMenuOpen(false)} actions={[
      ...(course.data ? [{
        label: course.data.isSaved ? copy.unsavePublicCourse : copy.savePublicCourse,
        icon: Bookmark,
        disabled: saveCourse.isPending,
        onPress: () => saveCourse.mutate(!course.data?.isSaved),
      }] : []),
      { label: copy.sharePublicCourse, icon: Share2, onPress: shareCourse },
      { label: copy.reportPublicCourse, icon: Flag, onPress: () => setReportOpen(true) },
    ]} />
    {course.data ? <ConfirmModal
      visible={reportOpen}
      icon={<Flag size={25} color={theme.berryDeep} />}
      title={copy.reportPublicCourseTitle}
      subject={course.data.title}
      description={copy.reportPublicCourseDescription}
      confirmText={copy.reportPublicCourseConfirm}
      cancelText={copy.cancel}
      isLoading={reportCourse.isPending}
      onCancel={() => setReportOpen(false)}
      onConfirm={() => reportCourse.mutate({ courseId, reason: reportReason, details: reportDetails.trim() || undefined }, {
        onSuccess: () => {
          setReportOpen(false);
          setReportDetails('');
          Toast.show({ type: 'success', text1: copy.reportPublicCourseThanks });
        },
        onError: () => Toast.show({ type: 'error', text1: copy.reportPublicCourseError }),
      })}
    >
      <View style={styles.reportReasons}>
        {([
          ['incorrect', copy.reportPublicCourseReasonIncorrect],
          ['inappropriate', copy.reportPublicCourseReasonInappropriate],
          ['personal-info', copy.reportPublicCourseReasonPrivacy],
          ['copyright', copy.reportPublicCourseReasonCopyright],
          ['spam', copy.reportPublicCourseReasonSpam],
          ['other', copy.reportPublicCourseReasonOther],
        ] as const).map(([reason, label]) => <AnimatedPressable
          key={reason}
          accessibilityRole="radio"
          accessibilityState={{ checked: reportReason === reason }}
          onPress={() => setReportReason(reason)}
          style={[styles.reportReason, reportReason === reason && styles.reportReasonSelected]}
        ><Text style={[styles.reportReasonText, reportReason === reason && styles.reportReasonTextSelected]}>{label}</Text></AnimatedPressable>)}
        <TextInput
          accessibilityLabel={copy.reportPublicCourseDetails}
          value={reportDetails}
          onChangeText={value => setReportDetails(value.slice(0, 500))}
          placeholder={copy.reportPublicCourseDetails}
          placeholderTextColor={theme.inkSoft}
          multiline
          maxLength={500}
          style={styles.reportDetailsInput}
        />
      </View>
    </ConfirmModal> : null}
  </View></LearningThemeContext.Provider>;

  function integratedPracticeFor(lesson: (typeof lessons)[number], objectiveId: string) {
    const objective = course.data?.objectives.find(item => item.id === objectiveId);
    if (!objective) return undefined;
    if (lesson.assessmentId.startsWith('public-word-') && course.data)
      return configuredPublicPractice(starterRooms, course.data, objective, lesson.assessmentId,
        (word, language) => !!vocabularyArtwork(word, language), rules);
  }

  function wordPracticeFor(objective: NonNullable<typeof preludeObjective>) {
    const practice = personalWordPractice(objective.studyItems, course.data?.languageCode ?? null,
      (word, language) => !!vocabularyArtwork(word, language), [], rules);
    return practice ? { ...practice, starterRoom: undefined } : undefined;
  }

  async function checkStarterAnswer(step: number, response: string): Promise<boolean> {
    const accountId = user?.id;
    if (!accountId || !studyPrelude || !integratedPractice || gameCheckInFlightRef.current) throw new Error('Game unavailable');
    const identity = `${accountId}:${courseId}:${studyPrelude.assessmentId}`;
    const epoch = screenEpochRef.current;
    const isCurrent = () => activeRef.current && screenEpochRef.current === epoch && userIdRef.current === accountId;
    gameCheckInFlightRef.current = true;
    try {
      let session = gameSessionRef.current?.identity === identity ? gameSessionRef.current.session : undefined;
      if (!session) {
        session = await educationPracticeApi.startOrResumeGuidedSession(courseId, studyPrelude.assessmentId);
        if (!isCurrent()) throw new Error('Game closed');
        gameSessionRef.current = { identity, session };
      }
      const binding = bindStarterGameQuestions(session, integratedPractice.words, integratedPractice.activities, integratedPractice.language)
        ?.find(item => item.activityIndex === step);
      if (!binding) throw new Error('The lesson changed. Reopen it to continue.');
      const answer = starterGameAnswer(binding, response);
      if (!answer) throw new Error('Invalid game answer');
      let pending = gameCheckRef.current;
      if (!pending || pending.identity !== identity || pending.step !== step || pending.response !== response) {
        pending = { identity, step, response, questionId: binding.questionId, requestId: Crypto.randomUUID(), answer };
        gameCheckRef.current = pending;
      }
      try {
        const result = await educationPracticeApi.checkGuidedAnswer(session.sessionId, pending.questionId,
          { requestId: pending.requestId, expectedVersion: session.version, deferToRoomRecall: !!starterRoom?.room.palaceSceneId, answer: pending.answer });
        if (!isCurrent()) throw new Error('Game closed');
        gameCheckRef.current = null;
        gameSessionRef.current = { identity, session: { ...session, version: result.sessionVersion, isComplete: result.isComplete } };
        setGameComplete(result.isComplete);
        void queryClient.invalidateQueries({ queryKey: EDUCATION_PRACTICE_KEYS.guidedCourseProgress(accountId, courseId) });
        void queryClient.invalidateQueries({ queryKey: EDUCATION_PRACTICE_KEYS.guidedHomeProgress(accountId) });
        void queryClient.invalidateQueries({ queryKey: EDUCATION_PRACTICE_KEYS.publicVocabulary(accountId) });
        if (result.isComplete) void queryClient.invalidateQueries({ queryKey: PRACTICE_KEYS.activity() });
        return result.isCorrect;
      } catch (error) {
        if (isCurrent() && (error as { response?: { status?: number } })?.response?.status === 409) {
          const latest = await educationPracticeApi.getGuidedSession(session.sessionId);
          if (isCurrent() && latest.version >= session.version) gameSessionRef.current = { identity, session: latest };
        }
        throw error;
      }
    } finally {
      gameCheckInFlightRef.current = false;
    }
  }

  function gameRevision(lesson: (typeof lessons)[number], objective: NonNullable<typeof preludeObjective>, practice: NonNullable<typeof starterPractice>) {
    return JSON.stringify([lesson.assessmentId, lesson.assessmentVersion, objective.id,
      personalWordGameRevision(objective.studyItems, practice.activities)]);
  }

  function changeGameStep(step: number) {
    setGameStep(step);
    if (!studyPrelude || !preludeLesson || !preludeObjective || !starterPractice) return;
    activity.touch({ source: 'public', courseId, lessonId: studyPrelude.assessmentId, sectionId: preludeObjective.id,
      gameStep: step, gameRevision: gameRevision(preludeLesson, preludeObjective, starterPractice) });
  }

  function advanceStudyPoint() {
    if (!studyPrelude || studyPrelude.index >= studyPrelude.objectiveIds.length - 1) return;
    activity.touch({ source: 'public', courseId, lessonId: studyPrelude.assessmentId, sectionId: studyPrelude.objectiveIds[studyPrelude.index + 1], position: 0, finished: false });
    setGameStep(null);
    setReading({ position: 0, finished: false });
    setStudyPrelude({ ...studyPrelude, index: studyPrelude.index + 1 });
  }

  async function openGuidedLesson(assessmentId: string, skipStudy = false, starterResult?: GuidedStarterRoomResult, replay = false) {
    const userId = user?.id;
    if (!userId || startGuided.isPending || startInFlightRef.current) return;
    activity.touch({ source: 'public', courseId });
    const lesson = lessons.find(item => item.assessmentId === assessmentId);
    const objectiveIds = lesson ? studyObjectivesForLesson(course.data?.objectives ?? [], lesson) : [];
    const saved = activity.data?.find(item => item.source === 'public' && item.courseId === courseId && item.lessonId === assessmentId);
    const savedObjective = course.data?.objectives.find(item => item.id === saved?.sectionId && objectiveIds.includes(item.id));
    const savedPractice = lesson && savedObjective && objectiveIds.length === 1 ? integratedPracticeFor(lesson, savedObjective.id) : undefined;
    const resumeGame = !!(lesson && savedObjective && savedPractice && restorePublicGameStep(saved?.gameStep, saved?.gameRevision,
      gameRevision(lesson, savedObjective, savedPractice), savedPractice.activities.length) !== null);
    const serverObjective = objectiveIds.length === 1 ? course.data?.objectives.find(item => item.id === objectiveIds[0]) : undefined;
    const serverPractice = lesson && serverObjective ? integratedPracticeFor(lesson, serverObjective.id) : undefined;
    if (!replay && !skipStudy && lesson?.isStarted && (!lesson.isComplete || (resumeGame && !saved?.repeatInProgress)) && lesson.sessionId && serverObjective && serverPractice) {
      const epoch = screenEpochRef.current;
      const identity = screenIdentityRef.current;
      startInFlightRef.current = true;
      setResumingGame(true);
      try {
        const session = await educationPracticeApi.getGuidedSession(lesson.sessionId);
        if (!activeRef.current || screenEpochRef.current !== epoch || screenIdentityRef.current !== identity || userIdRef.current !== userId) return;
        const savedStep = restorePublicGameStep(saved?.gameStep, saved?.gameRevision,
          gameRevision(lesson, serverObjective, serverPractice), serverPractice.activities.length);
        const nextStep = session.courseId === courseId && session.assessmentId === assessmentId
          ? savedStep !== null
            ? reconcileSavedStarterGameStep(savedStep, session, serverPractice.words, serverPractice.activities, serverPractice.language)
            : nextStarterGameStep(session, serverPractice.words, serverPractice.activities, serverPractice.language)
          : null;
        if (nextStep !== null) {
          gameSessionRef.current = { identity: `${userId}:${courseId}:${assessmentId}`, session };
          gameCheckRef.current = null;
          setGameComplete(session.isComplete);
          setRoomRound(undefined);
          roomSave.reset();
          const gamesFinished = nextStep === serverPractice.activities.length;
          if (gamesFinished && !serverPractice.starterRoom) {
            activity.touch({ source: 'public', courseId, lessonId: assessmentId, repeatInProgress: false, gameStep: null, gameRevision: null });
            router.push({ pathname: '/community/education/guided/[sessionId]', params: { sessionId: session.sessionId } });
            return;
          }
          setReading({ position: Math.max(0, serverObjective.studyItems.length - 1), finished: true });
          const visibleStep = gamesFinished ? nextStep - 1 : nextStep;
          setGameStep(visibleStep);
          if (gamesFinished) setRoomRound({ visible: true, clientCreateId: Crypto.randomUUID(), placements: {} });
          activity.touch({ source: 'public', courseId, lessonId: assessmentId, sectionId: serverObjective.id,
            position: Math.max(0, serverObjective.studyItems.length - 1), finished: true,
            gameStep: visibleStep, gameRevision: gameRevision(lesson, serverObjective, serverPractice) });
          setStudyPrelude({ assessmentId, objectiveIds, index: 0 });
          return;
        }
      } catch {
        if (activeRef.current && screenEpochRef.current === epoch && userIdRef.current === userId)
          Toast.show({ type: 'error', text1: copy.guidedLessonSessionError });
        return;
      } finally {
        if (activeRef.current && screenEpochRef.current === epoch) {
          startInFlightRef.current = false;
          setResumingGame(false);
        }
      }
    }
    if (lesson && (shouldShowPublicStudyPrelude(lesson, skipStudy, resumeGame) || (!skipStudy && !!serverPractice))) {
      if (objectiveIds.length) {
        setGameStep(null);
        setGameComplete(lesson.isComplete);
        setRoomRound(undefined);
        roomSave.reset();
        const last = !replay && (!lesson.isComplete || saved?.repeatInProgress || resumeGame) ? saved : undefined;
        const index = Math.max(0, objectiveIds.indexOf(last?.sectionId ?? ''));
        const objective = course.data?.objectives.find(item => item.id === objectiveIds[index]);
        const practice = objective ? (objectiveIds.length === 1 ? integratedPracticeFor(lesson, objective.id) : undefined)
          ?? wordPracticeFor(objective) : undefined;
        if (objective && practice) setGameStep(restorePublicGameStep(last?.gameStep, last?.gameRevision,
          gameRevision(lesson, objective, practice), practice.activities.length));
        setReading({ position: Math.min(last?.position ?? 0, Math.max(0, (objective?.studyItems.length ?? 1) - 1)), finished: last?.finished ?? false });
        activity.touch({ source: 'public', courseId, sectionId: objectiveIds[index], lessonId: assessmentId, position: Math.min(last?.position ?? 0, Math.max(0, (objective?.studyItems.length ?? 1) - 1)), finished: last?.finished ?? false,
          ...(lesson.isComplete ? { repeatInProgress: true, ...(!last ? { gameStep: null, gameRevision: null } : {}) } : {}) });
        setStudyPrelude({ assessmentId, objectiveIds, index, replay }); return;
      }
    }
    startInFlightRef.current = true;
    const epoch = screenEpochRef.current;
    const identity = screenIdentityRef.current;
    try {
      const session = await startGuided.mutateAsync({ courseId, assessmentId });
      if (!activeRef.current || screenEpochRef.current !== epoch || screenIdentityRef.current !== identity) return;
      if (userIdRef.current !== userId) { startInFlightRef.current = false; return; }
      activity.touch({ source: 'public', courseId, lessonId: assessmentId, repeatInProgress: false, gameStep: null, gameRevision: null });
      if (starterResult) {
        if (session.assessmentVersion === lesson?.assessmentVersion) {
          queryClient.setQueryData(
            EDUCATION_PRACTICE_KEYS.starterRoomResult(userId, session.sessionId, session.assessmentVersion), starterResult,
          );
        }
        closePrelude();
      }
      router.push({ pathname: '/community/education/guided/[sessionId]', params: { sessionId: session.sessionId, ...(replay ? { replay: '1' } : {}) } });
    } catch {
      if (activeRef.current && screenEpochRef.current === epoch && userIdRef.current === userId) {
        startInFlightRef.current = false;
        if (!starterResult) Toast.show({ type: 'error', text1: copy.guidedLessonSessionError });
      }
    }
  }
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  headerButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  reportReasons: { alignSelf: 'stretch', gap: appSpacing.smTight, marginTop: appSpacing.comfortable },
  reportReason: { alignItems: 'center', alignSelf: 'stretch', backgroundColor: theme.canvas, borderColor: theme.line, borderRadius: appRadii.control, borderWidth: 1, minHeight: 40, justifyContent: 'center', paddingHorizontal: appSpacing.compact },
  reportReasonSelected: { backgroundColor: theme.berryTint, borderColor: theme.berryLine },
  reportReasonText: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize },
  reportReasonTextSelected: { color: theme.berryDeep, fontFamily: typography.bodyExtraBold },
  reportDetailsInput: { backgroundColor: theme.canvas, borderColor: theme.line, borderRadius: appRadii.control, borderWidth: 1, color: theme.ink, fontSize: appTextStyles.small.fontSize, minHeight: 74, padding: appSpacing.compact, textAlignVertical: 'top' },
  saveError: { color: theme.berryDeep, fontFamily: typography.bodyBold, fontSize: appTextStyles.figmaCaption.fontSize },
  progressWarning: { paddingHorizontal: appSpacing.md, paddingBottom: appSpacing.sm },
}));
