import { MemoButton } from '@/components/ui/MemoPage';
import { useTranslation } from '@/core/i18n/useTranslation';
import { formatReviewTime } from '@/features/practice-attempts/utils/reviewDate';
import type { RecallPlace } from '../utils/recallPlaces';
import { LessonComplete } from './LessonComplete';

export type RecallSummary = {
  reward?: import('../services/submitRoomRecall').RecallReward;
  title: string;
  sceneId: string;
  memorySetId: string;
  places: RecallPlace[];
  correct: number;
  total: number;
  nextReviewAt?: string | null;
};

export function RoomRecallComplete({ result, onDone, fromReview }: {
  result: RecallSummary; onDone: () => void; fromReview: boolean;
}) {
  const { language, t } = useTranslation('onboarding');
  const zh = language === 'zh';
  const done = fromReview ? (zh ? '返回复习' : 'Back to review') : (zh ? '返回课程' : 'Back to course');
  const saved = zh ? '复习进度已保存' : 'Review progress saved';
  const next = result.nextReviewAt ? (zh ? '下次复习 ' : 'Next review · ') + formatReviewTime(result.nextReviewAt, zh) : saved;
  return <LessonComplete title={result.title} eyebrow={t('guestLessonComplete')} onBack={onDone}
    reward={result.reward} message={next} places={result.places} room={result}
    share={{ kind: 'lesson', solved: result.correct, total: result.total }}
    stats={[{ value: result.places.length, label: t('guestWordsExplored') },
      { value: `${result.correct}/${result.total}`, label: t('guestWordsRecalled') }]}
    footer={<MemoButton label={done} onPress={onDone} />} />;
}
