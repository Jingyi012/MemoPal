import type { PracticeResponseInput } from '../types/practiceAttempt.types';

export function countFirstAttemptRecalls(responses: PracticeResponseInput[]): number {
  return new Set(
    responses
      .filter((response) => response.isCorrect && response.attemptCount === 1 && !response.hintCount)
      .map((response) => response.memoryItemId)
  ).size;
}
