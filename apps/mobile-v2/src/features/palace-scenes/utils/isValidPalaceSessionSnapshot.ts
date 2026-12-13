import type { PalaceSessionSnapshot } from '../services/palaceSessionRecovery';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isTimestamp(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && Number.isFinite(Date.parse(value));
}

function isPracticeResponse(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return typeof value.memoryItemId === 'string' && value.memoryItemId.length > 0 &&
    typeof value.isCorrect === 'boolean' &&
    isNonNegativeInteger(value.attemptCount) &&
    typeof value.responseMs === 'number' && Number.isFinite(value.responseMs) && value.responseMs >= 0 &&
    (value.hintCount === undefined || isNonNegativeInteger(value.hintCount));
}

export function isValidPalaceSessionSnapshot(
  value: unknown,
  memorySetId: string,
): value is PalaceSessionSnapshot {
  if (!isRecord(value)) return false;

  return value.memorySetId === memorySetId &&
    isNonNegativeInteger(value.memorySetVersion) &&
    (value.mode === 'browse' || value.mode === 'walk' || value.mode === 'list' || value.mode === 'recall') &&
    isNonNegativeInteger(value.activeIndex) &&
    (value.recallOrder === undefined ||
      (Array.isArray(value.recallOrder) && value.recallOrder.every((id) => typeof id === 'string'))) &&
    (value.feedback === undefined || value.feedback === null || value.feedback === 'correct' || value.feedback === 'wrong') &&
    typeof value.score === 'number' && Number.isFinite(value.score) && value.score >= 0 &&
    typeof value.clientAttemptId === 'string' && value.clientAttemptId.length > 0 &&
    isTimestamp(value.startedAt) &&
    typeof value.startedAtMs === 'number' && Number.isFinite(value.startedAtMs) && value.startedAtMs >= 0 &&
    typeof value.questionStartedAtMs === 'number' && Number.isFinite(value.questionStartedAtMs) && value.questionStartedAtMs >= 0 &&
    Array.isArray(value.responses) && value.responses.every(isPracticeResponse) &&
    isTimestamp(value.savedAt);
}
