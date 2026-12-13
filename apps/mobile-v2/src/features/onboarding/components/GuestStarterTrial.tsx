import { Pressable } from 'react-native';
import { AppText as Text } from '@/components/ui/AppText';
import { appTextStyles } from '@/theme/designSystem';
import { useLearningStyles } from '@/features/education/components/LearningUi';
import { MemoButton } from '@/components/ui/MemoPage';
import { useEffect, useState } from 'react';
import { useTranslation } from '@/core/i18n/useTranslation';
import { starterLessonActivities, type GuestStarter } from '../utils/guestStarter';
import type { GuestRecallResult } from '../utils/guestStarterSave';
import { GuestDiscovery, StarterPracticeGame } from './GuestWordActivities';
import { StarterRoomPractice } from './StarterRoomPractice';

type Phase = 'discovery' | 'game' | 'room';

export function GuestStarterTrial({ starter, signedIn, canSave, onBack, onAccount, onHome, registerBack }: {
  starter: GuestStarter;
  signedIn: boolean;
  canSave: boolean;
  onBack: () => void;
  onAccount: (placements: Readonly<Record<string, string>>, recall: GuestRecallResult, route: '/login' | '/register') => void;
  onHome: () => void;
  registerBack: (callback: () => void) => void;
}) {
  const { t } = useTranslation('onboarding');
  const { theme } = useLearningStyles();
  const { lesson, course, room } = starter;
  const [phase, setPhase] = useState<Phase>('discovery');
  const [index, setIndex] = useState(0);
  const [placements, setPlacements] = useState<Record<string, string>>({});
  const activities = starterLessonActivities(lesson);
  const stage = (next: Phase, at = 0) => { setPhase(next); setIndex(at); };
  const back = () => {
    if (index > 0) setIndex(index - 1);
    else if (phase === 'game') stage('discovery', lesson.words.length - 1);
    else onBack();
  };
  useEffect(() => { if (phase !== 'room') registerBack(back); });

  if (phase === 'discovery') return <GuestDiscovery onBack={back} word={lesson.words[index]} language={course.language} index={index} total={lesson.words.length}
    onNext={() => {
      if (index < lesson.words.length - 1) setIndex(index + 1);
      else stage(activities.length ? 'game' : 'room');
    }} />;
  if (phase === 'game') return <StarterPracticeGame trial words={lesson.words} activities={activities} language={course.language} step={index}
    finishLabel={t('guestMeetRoom')} onBack={back} onNext={() => index < activities.length - 1 ? setIndex(index + 1) : stage('room')} />;

  return <StarterRoomPractice starter={starter} placements={placements} onPlacementsChange={setPlacements}
    choiceCount={lesson.words.length - 1} registerBack={registerBack}
    onBackToGames={() => activities.length ? stage('game', activities.length - 1) : stage('discovery', lesson.words.length - 1)}
    onExit={onHome} resultLabel={t('guestLessonComplete')} guestResult
    resultActions={(_score, _total, recall) => !signedIn || (canSave && room.palaceSceneId)
      ? <><MemoButton label={!signedIn && room.palaceSceneId ? t('guestRegisterAndSave') : room.palaceSceneId ? t('guestSaveMemory') : t('guestCreateAccount')}
          onPress={() => onAccount(placements, recall, '/register')} />
        {!signedIn && room.palaceSceneId ? <Pressable accessibilityRole="link" style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
          onPress={() => onAccount(placements, recall, '/login')}>
          <Text style={[appTextStyles.figmaLabel, { color: theme.violetDeep }]}>{t('guestLoginAndSave')}</Text>
        </Pressable> : null}</>
      : <MemoButton label={t('guestBackHome')} onPress={onHome} />
    } />;
}
