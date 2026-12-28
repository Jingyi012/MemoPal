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
  skippedWriting?: boolean;
  correct: number;
  total: number;
  nextReviewAt?: string | null;
};

export function RoomRecallComplete({ result, onDone, fromReview, publicCourseId }: {
  publicCourseId?: string; result: RecallSummary; onDone: () => void; fromReview: boolean;
}) {
  const { language, t } = useTranslation('onboarding');
  const zh = language === 'zh';
  const done = fromReview ? (zh ? '完成复习' : 'Finish review') : (zh ? '完成学习' : 'Finish lesson');
  const saved = zh ? '复习进度已保存' : 'Review progress saved';
  const next = result.nextReviewAt ? (zh ? '下次复习 ' : 'Next review · ') + formatReviewTime(result.nextReviewAt, zh) : saved;
  const scheduled = result.reward?.xpSourceType === 'due_review_completed';
  const heading = scheduled ? (zh ? '到期复习完成' : 'Scheduled review complete') : t('guestLessonComplete');
  return <LessonComplete publicCourseId={publicCourseId} title={result.title} eyebrow={heading} onBack={onDone}
    reward={result.reward} message={result.skippedWriting ? (zh ? '已跳过听写' : 'Writing skipped') + ' · ' + next : next} places={result.places} room={result}
    share={{ kind: 'lesson', solved: result.correct, total: result.total }}
    stats={[{ value: result.places.length, label: t('guestWordsExplored') },
      { value: `${result.correct}/${result.total}`, label: t('guestWordsRecalled') }]}
    footer={<MemoButton label={done} onPress={onDone} />} />;
}
