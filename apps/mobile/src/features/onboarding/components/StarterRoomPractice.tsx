import { MemoLoading } from '@/components/ui/MemoLoading';
import { GuestWordArt } from './GuestStarterArt';
import { LessonComplete } from '@/features/education/components/LessonComplete';
import { recallPlaces } from '@/features/education/utils/recallPlaces';
import { LessonRoomIntro } from './LessonRoomIntro';
import { shuffledChoices } from '../utils/wordGameBoard';
import { useRoomCue } from '@/features/palace-scenes/hooks/useRoomCue';
import { displayStarterRoom, starterCue } from '@/features/palace-scenes/utils/roomAssociation';
import { AppText as Text } from '@/components/ui/AppText';
import { RoomPlacementRecap } from './RoomPlacementRecap';
import { MemoButton } from '@/components/ui/MemoPage';
import { appSpacing, appTextStyles } from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Spot } from '../types/guestStarter.types';
import { guestRecallOptions, type RoomPractice } from '../utils/guestStarter';
import type { GuestRecallResult } from '../utils/guestStarterSave';
import { AnswerChoice } from './AnswerChoice';
import { GuestMemoryRoom, GuestPlacementToken } from './GuestMemoryRoom';
import { PlacementHeading, GuestActivityHeading, GuestAnswerFeedback, GuestStarterFrame } from './GuestStarterFrame';

type Phase = 'intro' | 'place' | 'recall' | 'result';

export function StarterRoomPractice({ starter, courseWords, placements, onPlacementsChange, onStories, onProgress, choiceCount, onBackToGames, onExit,
  recallOnly = false, registerBack, resultActions, onAutoSave, guestResult = false, resultLabel: providedResultLabel, resultPending = false }: {
  starter: RoomPractice;
  courseWords?: readonly string[];
  recallOnly?: boolean;
  placements: Readonly<Record<string, string>>;
  onProgress?: () => void;
  onStories?: (stories: Record<string, string>) => void;
  onPlacementsChange: (next: Record<string, string>) => void;
  choiceCount: number;
  onBackToGames: () => void;
  onExit: () => void;
  registerBack?: (callback: () => void) => void;
  resultActions: (score: number, total: number, recall: GuestRecallResult) => ReactNode;
  guestResult?: boolean;
  resultLabel?: string;
  onAutoSave?: (recall: GuestRecallResult, score: number, feedbackDone: Promise<void>) => Promise<void>;
  resultPending?: boolean;
}) {
  const { styles } = useStyles();
  const { t, language } = useTranslation('onboarding');
  const resultLabel = providedResultLabel ?? t('guestResultLabel');
  const { lesson, course, recallCount: initialRecallCount } = starter;
  const room = displayStarterRoom(starter.room, language);
  const [phase, setPhase] = useState<Phase>(recallOnly ? 'recall' : 'intro');
  const cue = useRoomCue();
  const recallChoices = () => lesson.words.map((_, index) => shuffledChoices(guestRecallOptions(lesson.words, index, choiceCount, courseWords)));
  const [saving, setSaving] = useState(false);
  const [chosen, setChosen] = useState<string>();
  const [revealed, setRevealed] = useState(false);
  const [choices, setChoices] = useState(recallChoices);
  const [recallIndex, setRecallIndex] = useState(0);
  const [recallCount, setRecallCount] = useState(initialRecallCount);
  const [responses, setResponses] = useState<GuestRecallResult['responses']>([]);
  const [initialTime] = useState(() => Date.now());
  const recallStartedAtMs = useRef(initialTime);
  const recallCompletedAtMs = useRef(0);
  const questionStartedAtMs = useRef(initialTime);
  const advancing = useRef(false);

  useEffect(() => {
    if (chosen !== undefined || revealed) onProgress?.();
  }, [chosen, revealed, onProgress]);

  const back = () => {
    if (saving) return;
    if (recallOnly) { if (!resultPending) onExit(); return; }
    if (phase === 'intro') onBackToGames();
    else if (phase === 'place') setPhase('intro');
    else if (phase === 'recall') setPhase('place');
    else if (!resultPending) onExit();
  };
  useEffect(() => { registerBack?.(back); });
  useEffect(() => { advancing.current = false; }, [recallIndex, phase]);

  const startRecall = (count: number) => {
    const startedAt = Date.now();
    setResponses([]);
    setRevealed(false);
    setChosen(undefined);
    setChoices(recallChoices());
    setRecallIndex(0);
    setRecallCount(count);
    recallStartedAtMs.current = startedAt;
    recallCompletedAtMs.current = 0;
    questionStartedAtMs.current = startedAt;
    setPhase('recall');
  };
  function buildRecall(answers: GuestRecallResult['responses']): GuestRecallResult {
    return {
      startedAt: new Date(recallStartedAtMs.current).toISOString(),
      durationMs: Math.max(0, recallCompletedAtMs.current - recallStartedAtMs.current),
      responses: answers,
    };
  }
  if (phase === 'intro') return <GuestStarterFrame trialStage={guestResult ? 2 : undefined} onBack={back} footer={<MemoButton label={t('guestEnterRoom')} onPress={() => setPhase('place')} />}>
    <LessonRoomIntro room={room} placements={placements} />
  </GuestStarterFrame>;

  if (phase === 'place') {
    const placed = Object.keys(placements).length;
    const word = lesson.words[cue.story ? placed - 1 : placed];
    const place = (spot: Spot) => {
      if (!word || cue.active() || Object.values(placements).includes(spot.id)) return;
      onProgress?.();
      onPlacementsChange({ ...placements, [word.id]: spot.id });
      void cue.show({ word: word.name, place: spot.name, fallback: starterCue(spot.story, word.name, spot.name, language),
        apply: onStories ? text => onStories({ [spot.id]: text }) : undefined });
    };
    return <GuestStarterFrame trialStage={guestResult ? 2 : undefined} onBack={back} progress={placed / lesson.words.length} stepLabel={guestResult ? `${placed}/${lesson.words.length}` : t('guestPlacedCount', { count: placed, total: lesson.words.length })}
      footer={word ? null : <MemoButton label={t('guestTestMemory')} onPress={() => startRecall(initialRecallCount)} />}>
      <PlacementHeading word={word?.name} paused={!!cue.story} />
      <GuestMemoryRoom room={room} placements={placements} words={lesson.words} language={course.language} onPlace={place} placementPaused={!!cue.story} />
      {word && <GuestPlacementToken word={word} language={course.language} association={cue.story} />}
    </GuestStarterFrame>;
  }

  if (phase === 'recall') {
    const word = lesson.words[recallIndex];
    const spot = room.spots.find(item => item.id === placements[word.id]);
    const correct = responses[recallIndex]?.isCorrect;
    const last = recallIndex + 1 === recallCount;
    const answer = (remembered: boolean) => {
      if (advancing.current || correct !== undefined) return;
      const now = Date.now();
      const next = [...responses, { wordId: word.id, isCorrect: remembered, responseMs: Math.max(0, now - questionStartedAtMs.current) }];
      setResponses(next);
      if (!last) return;
      recallCompletedAtMs.current = now;
      if (!onAutoSave) return;
      advancing.current = true;
      setSaving(true);
      // Start saving immediately. The parent waits for this last reaction before navigation.
      const feedbackDone = new Promise<void>(resolve => setTimeout(resolve, remembered ? 1300 : 2100));
      void onAutoSave(buildRecall(next), next.filter(item => item.isCorrect).length, feedbackDone).finally(() => {
        setPhase('result');
        setSaving(false);
      });
    };
    return <GuestStarterFrame trialStage={guestResult ? 3 : undefined} onBack={back} answerResult={correct} progress={(recallIndex + 1) / recallCount} stepLabel={guestResult ? `${recallIndex + 1}/${recallCount}` : t('guestRecallStep', { step: recallIndex + 1, total: recallCount })}
      footer={correct === undefined ? null : <GuestAnswerFeedback saving={saving} correct={correct} title={correct && recallIndex > 0 && responses.every(item => item.isCorrect)
          ? (language === 'zh' ? '连续想起 ' + (recallIndex + 1) + ' 个！' : (recallIndex + 1) + ' in a row!')
          : t(correct ? 'guestFoundIt' : 'guestRememberHere')}
        hint={correct || !spot ? [word.name, spot?.name].filter(Boolean).join(' · ') : starterCue(spot.story, word.name, spot.name, language)}
        label={last ? t('guestSeeResult') : t('guestNextPlace')} onPress={() => {
          if (advancing.current) return;
          advancing.current = true;
          if (last) {
            setPhase('result');
          }
          else {
            questionStartedAtMs.current = Date.now();
            setRevealed(false);
            setChosen(undefined);
            setRecallIndex(recallIndex + 1);
          }
        }} />}>
      <GuestActivityHeading label={t('guestMemoryCheck')} title={t('guestLookAround')} />
      <GuestMemoryRoom room={room} placements={placements} activeSpot={spot?.id} />
      <Text style={styles.answerLabel}>{t('guestRecallPrompt', { place: spot?.name ?? t('guestHighlightedSpot') })}</Text>
      {revealed || correct !== undefined ? <GuestWordArt word={word} language={course.language} size={64} /> : null}
      {choices[recallIndex].length === 1 ? revealed ? <>
        <Text style={styles.answerLabel}>{word.name}</Text>
        {correct === undefined ? <>
          <MemoButton label={language === 'zh' ? '想起来了' : 'I remembered'} onPress={() => answer(true)} />
          <MemoButton secondary label={language === 'zh' ? '还要再练' : 'I need more practice'} onPress={() => answer(false)} />
        </> : null}
      </> : <MemoButton label={language === 'zh' ? '查看答案' : 'Show answer'} onPress={() => setRevealed(true)} />
        : <View style={styles.answers}>{choices[recallIndex].map(option => <AnswerChoice key={option.id} grid
          word={option} language={course.language} label={option.name} size={correct !== undefined && option.id===word.id ? 48 : undefined}
          disabled={correct !== undefined} result={correct === undefined ? undefined : option.id === word.id ? true : option.id === chosen ? false : undefined}
          onPress={() => { setChosen(option.id); answer(option.id === word.id); }} />)}</View>}
    </GuestStarterFrame>;
  }

  const score = responses.filter(item => item.isCorrect).length;
  const recall = buildRecall(responses);
  if (guestResult) return <LessonComplete onBack={back} eyebrow={resultLabel} title={t('guestYouDidIt')}
    footer={resultActions(score, recallCount, recall)} replay={() => startRecall(recallCount)}
    share={{ kind: 'guest', words: lesson.words.length, recalled: score, total: recallCount }}
    stats={[{ value: lesson.words.length, label: t('guestWordsExplored') }, { value: `${score}/${recallCount}`, label: t('guestWordsRecalled') }]}
    places={recallPlaces(starter, placements, recall, language)} />;
  if (onAutoSave && resultPending) return <GuestStarterFrame onBack={back}>
    <MemoLoading compact message={t('guestSavingReview')} />
  </GuestStarterFrame>;
  return <GuestStarterFrame onBack={back} footer={resultActions(score, recallCount, recall)}>
    <RoomPlacementRecap starter={{ ...starter, room }} placements={placements} score={score} total={recallCount} />
    {!onAutoSave && <MemoButton secondary label={t('guestTryRecallAgain')} disabled={resultPending} onPress={() => startRecall(recallCount)} />}
  </GuestStarterFrame>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  answers: { flexDirection: 'row', flexWrap: 'wrap', gap: appSpacing.smTight },
  answerLabel: { ...appTextStyles.figmaLabel, color: theme.ink },
}));
