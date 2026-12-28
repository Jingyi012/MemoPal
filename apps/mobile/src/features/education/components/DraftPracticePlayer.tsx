import { useState } from 'react';
import { Modal, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { EducationPublicCourseDetail } from '../types/educationPractice.types';
import type { personalWordPractice } from '../utils/personalWordPractice';
import { useLearningCopy } from './LearningUi';
import { MemoLessonStages } from './MemoLessonStages';

type Props = {
  games: NonNullable<ReturnType<typeof personalWordPractice>>;
  objective: EducationPublicCourseDetail['objectives'][number];
  close: () => void;
};

export function DraftPracticePlayer({ games, objective, close }: Props) {
  const { zh } = useLearningCopy();
  const insets = useSafeAreaInsets();
  const [reading, setReading] = useState({ position: 0, finished: false });
  const [step, setStep] = useState<number | null>(null);

  return <Modal visible animationType="slide" onRequestClose={close}>
    <View style={{ flex: 1, paddingTop: step === null ? insets.top : 0, paddingBottom: insets.bottom }}>
      <MemoLessonStages discovery={{
        objective, reading, onReadingChange: setReading, starterLesson: true,
        finishLabel: zh ? '开始试练' : 'Start practice', onFinish: () => setStep(0), onClose: close,
      }} game={step === null ? undefined : {
        ...games, step, onRestart: () => { setReading({ position: 0, finished: false }); setStep(null); }, onBack: close, finishLabel: zh ? '结束试练' : 'End preview',
        onNext: () => step + 1 < games.activities.length ? setStep(step + 1) : close(),
      }} />
    </View>
  </Modal>;
}
