import type { MemorySet } from '@/features/memory-sets';
import type { NumberPegSessionSnapshot } from '../services/numberPegSessionRecovery';
import { restoreRecallQueue } from '../../practice-attempts/utils/recallRound.ts';
import { createNumberPegRecallOrder } from './numberPegRecall.ts';

type RestoreOptions = {
  startInRecall: boolean;
};

type RestoredSession = {
  tab: 'scenes' | 'recall';
  questionIndex: number;
  questionOrder: string[];
  clientAttemptId: string;
  startedAt: string;
  startedAtMs: number;
  questionStartedAtMs: number;
  responses: NumberPegSessionSnapshot['responses'];
  answer: string;
  feedback: 'correct' | 'wrong' | null;
  questionHintCount: number;
};

export type NumberPegSessionRestore =
  | { kind: 'fresh'; questionOrder: string[]; tab?: 'recall' }
  | { kind: 'restored'; session: RestoredSession };

export function resolveNumberPegSessionRestore(
  memorySet: MemorySet,
  snapshot: NumberPegSessionSnapshot | null,
  { startInRecall }: RestoreOptions,
): NumberPegSessionRestore {
  const freshQuestionOrder = () => createNumberPegRecallOrder(
    memorySet.items,
    memorySet.goalType === 'ordered-list',
  );

  if (
    !snapshot ||
    snapshot.memorySetVersion !== memorySet.version ||
    snapshot.questionIndex < 0
  ) {
    return { kind: 'fresh', questionOrder: freshQuestionOrder() };
  }

  const questionOrder = restoreRecallQueue(memorySet.items, snapshot.questionOrder);
  if (snapshot.questionIndex >= questionOrder.length) {
    return { kind: 'fresh', questionOrder: freshQuestionOrder() };
  }

  if (startInRecall && snapshot.tab !== 'recall') {
    return { kind: 'fresh', questionOrder: freshQuestionOrder(), tab: 'recall' };
  }

  const restoredItemId = questionOrder[snapshot.questionIndex];
  const restoredItem = memorySet.items.find((item) => item.id === restoredItemId);
  const alreadyCorrect = snapshot.feedback === undefined && snapshot.responses.some(
    (response) => response.memoryItemId === restoredItem?.id && response.isCorrect,
  );
  const feedback = snapshot.feedback ?? (alreadyCorrect ? 'correct' : null);

  return {
    kind: 'restored',
    session: {
      tab: snapshot.tab,
      questionIndex: snapshot.questionIndex,
      questionOrder,
      clientAttemptId: snapshot.clientAttemptId,
      startedAt: snapshot.startedAt,
      startedAtMs: snapshot.startedAtMs,
      questionStartedAtMs: snapshot.questionStartedAtMs,
      responses: snapshot.responses,
      answer: feedback ? (restoredItem?.answer ?? '') : '',
      feedback,
      questionHintCount: snapshot.questionHintCount ?? 0,
    },
  };
}
