import { useLessonExit } from '../hooks/useLessonExit';
import { CourseCover } from './CourseCover';
import { MemoButton, MemoStatus } from '@/components/ui/MemoPage';
import { Momo } from '@/components/ui/Momo';
import { useTranslation } from '@/core/i18n/useTranslation';
import { GuestActivityHeading, GuestStarterFrame } from '@/features/onboarding/components/GuestStarterFrame';
import { LessonRoomIntro } from '@/features/onboarding/components/LessonRoomIntro';
import { usePalaceScene } from '@/features/palace-scenes/hooks/usePalaceScenes';
import { useEducationCopy } from '../i18n';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { personalWordQuestionPrompt, type personalWordPractice } from '../utils/personalWordPractice';
import { starterGameAnswer } from '../utils/starterGameQuestions';
import { usePersonalWordGameCheck } from '../hooks/usePersonalWordGameCheck';
import type { LearningReadingPosition } from './LearningStudySession';
import type { MemoLessonDiscovery } from './MemoLessonDiscovery';
import { MemoLessonStages } from './MemoLessonStages';
import { useLearningCopy } from './LearningUi';
import { wordRoomView } from '../utils/wordRoomView';

export function MemoPersonalWordLesson({ objective, games, reading, onReadingChange, onClose, roomAction, finishAction, initialGameStep, onGameStepChange, grading }: {
  objective: Parameters<typeof MemoLessonDiscovery>[0]['objective'];
  games: NonNullable<ReturnType<typeof personalWordPractice>>;
  reading: LearningReadingPosition;
  onReadingChange: (value: LearningReadingPosition) => void;
  onClose: () => void;
  roomAction?: { reviewing?: boolean; sceneId?: string; label: string; onPress: (skippedWriting?: boolean) => void };
  finishAction: { label: string; onPress: () => void };
  initialGameStep: number | null;
  onGameStepChange: (step: number | null) => void;
  grading: { courseId: string; assessmentId: string | null; links: readonly { studyItemId: string; questionId: string }[] };
}) {
  const { zh } = useLearningCopy();
  const copy = useEducationCopy();
  const { language } = useTranslation('palace');
  const { top } = useSafeAreaInsets();
  const [step, setStep] = useState<number | null>(() => initialGameStep !== null && initialGameStep <= games.activities.length ? initialGameStep : null);
  const skipped = useRef<number | null>(null);
  const onGameStepChangeRef = useRef(onGameStepChange);
  onGameStepChangeRef.current = onGameStepChange;
  useEffect(() => { onGameStepChangeRef.current(skipped.current ?? step); }, [step]);
  const { activities } = games;
  const scored = usePersonalWordGameCheck(grading.courseId, grading.assessmentId, !!roomAction?.reviewing);
  const scene = usePalaceScene(step === activities.length ? roomAction?.sceneId ?? '' : '');
  const { request: back, dialog, markProgress } = useLessonExit(onClose, scored.busy);
  const recallNext = roomAction?.reviewing && step === activities.length - 1;
  const finishLabel = roomAction ? copy.publicCourseMeetRoom : (zh ? '完成词汇游戏' : 'Finish Word Games');
  const linkFor = (index: number) => {
    const activity = activities[index];
    if (!grading.assessmentId || !activity || (activity.kind !== 'spell' && activity.kind !== 'write')) return undefined;
    const matches = grading.links.filter(link => link.studyItemId === activity.wordId);
    return matches.length === 1 ? matches[0] : undefined;
  };

  if (step === null || step < activities.length) return <View style={{ flex: 1, paddingTop: step === null ? top : 0 }}>
    {dialog}
    <MemoLessonStages discovery={{ objective, reading, onReadingChange: value => { markProgress(); onReadingChange(value); }, starterLesson: true,
      finishLabel: copy.publicCourseStartGame, onFinish: () => setStep(0), onClose: back }}
      game={step === null ? undefined : { ...games, step, onBack: back, onProgress: markProgress,
        onRestart: () => { skipped.current = null; onReadingChange({ position: 0, finished: false }); setStep(null); }, onContentChanged: onClose, onDiscardPending: scored.discardPending,
        onSkipWriting: () => { if (linkFor(step)) skipped.current ??= step; },
        canCheckAnswer: index => !!linkFor(index), checkAnswer: async (index, response) => {
          const activity = activities[index];
          const word = games.words.find(item => item.id === activity?.wordId);
          const link = linkFor(index);
          if (!word || !link) throw new Error('Learning question unavailable');
          const answer = activity.kind === 'spell' ? starterGameAnswer({ activityIndex: index, questionId: link.questionId, activity, word }, response)?.textValue : response;
          if (!answer) throw new Error('Learning answer unavailable');
          const prompt = personalWordQuestionPrompt(word.languageCode ?? games.language, word.name, word.meaning);
          return scored.check(link.questionId, objective.id, prompt, answer);
        },
        finishLabel: recallNext ? roomAction.label : finishLabel,
        onNext: recallNext ? () => roomAction.onPress(skipped.current !== null) : () => setStep(step + 1),
      }} />
  </View>;
  return <GuestStarterFrame onBack={back} footer={<>
    {roomAction ? <MemoButton label={roomAction.label} onPress={() => roomAction.onPress(skipped.current !== null)} /> : null}
    <MemoButton secondary={!!roomAction} label={finishAction.label} onPress={finishAction.onPress} />
  </>}>
    {dialog}
    {scene.data ? <LessonRoomIntro room={wordRoomView(scene.data, language)} placements={{}} reviewing={roomAction?.reviewing} />
      : roomAction ? <GuestActivityHeading label={zh ? '记忆房间' : 'MEMORY ROOM'}
        title={zh ? '给生词找个家' : 'Give your words a home'}
        subtitle={zh ? '选择一个房间，把每个词放在不同的地标。' : 'Choose a room and place each word at a different landmark.'} />
        : <GuestActivityHeading label={zh ? '词语游戏完成' : 'WORD GAMES COMPLETE'}
          title={zh ? '做得好！' : 'You did it!'} subtitle={objective.title} />}
    {roomAction?.sceneId && scene.isLoading ? <MemoStatus loading message={zh ? '记忆房间加载中…' : 'Loading your memory room…'} /> : null}
    {roomAction?.sceneId && scene.isError ? <MemoStatus
      message={zh ? '无法加载记忆房间，请重试。' : 'Could not load your memory room. Please try again.'}
      retry={() => void scene.refetch()} /> : null}
    {roomAction && !roomAction.sceneId ? <CourseCover title={objective.title} path="/assets/journey/memory-room.webp" size={205} wide />
      : !roomAction ? <View style={{ alignItems: 'center' }}><Momo size={145} mood="excited" /></View> : null}
  </GuestStarterFrame>;
}
