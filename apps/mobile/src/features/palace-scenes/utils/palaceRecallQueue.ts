import type { PracticeResponseInput } from '../../practice-attempts/types/practiceAttempt.types.ts';
import { reinforceRecallQueue } from '../../practice-attempts/utils/recallRound.ts';

export function initialWordRecallItems<T extends { position: number }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => a.position - b.position).slice(0, 5);
}

export function buildNextPalaceRecallOrder(
  order: readonly string[],
  activeIndex: number,
  response: PracticeResponseInput,
  initialWordRecall = false,
) {
  // The first word-list check follows the five-question starter lesson.
  // Later review rounds may revisit missed or hinted items.
  if (initialWordRecall) return [...order];
  return reinforceRecallQueue(order, activeIndex, response, Boolean(response.hintCount));
}

export function getPalaceQuestionHintCount(
  activeMemoryItemId: string | undefined,
  responses: readonly PracticeResponseInput[],
): number {
  if (!activeMemoryItemId) return 0;
  return responses.find((response) => response.memoryItemId === activeMemoryItemId)?.hintCount ?? 0;
}
