import type { NumberPegSessionSnapshot } from '../services/numberPegSessionRecovery';

function isNonNegativeInteger(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0;
}

function isTimestamp(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && Number.isFinite(Date.parse(value));
}

export function isValidNumberPegSessionSnapshot(
  value: unknown,
  memorySetId: string,
): value is NumberPegSessionSnapshot {
  if (!value || typeof value !== 'object') return false;
  const snapshot = value as Record<string, unknown>;
  const responses = snapshot.responses;

  return snapshot.memorySetId === memorySetId &&
    isNonNegativeInteger(snapshot.memorySetVersion) &&
    (snapshot.tab === 'scenes' || snapshot.tab === 'recall') &&
    isNonNegativeInteger(snapshot.questionIndex) &&
    (snapshot.questionOrder === undefined ||
      (Array.isArray(snapshot.questionOrder) && snapshot.questionOrder.every((id) => typeof id === 'string'))) &&
    (snapshot.feedback === undefined || snapshot.feedback === null ||
      snapshot.feedback === 'correct' || snapshot.feedback === 'wrong') &&
    (snapshot.questionHintCount === undefined ||
      (isNonNegativeInteger(snapshot.questionHintCount) && snapshot.questionHintCount <= 3)) &&
    typeof snapshot.score === 'number' && Number.isFinite(snapshot.score) && snapshot.score >= 0 &&
    typeof snapshot.clientAttemptId === 'string' && snapshot.clientAttemptId.length > 0 &&
    isTimestamp(snapshot.startedAt) &&
    typeof snapshot.startedAtMs === 'number' && Number.isFinite(snapshot.startedAtMs) && snapshot.startedAtMs >= 0 &&
    typeof snapshot.questionStartedAtMs === 'number' && Number.isFinite(snapshot.questionStartedAtMs) && snapshot.questionStartedAtMs >= 0 &&
    Array.isArray(responses) && responses.every((response) => {
      if (!response || typeof response !== 'object') return false;
      const item = response as Record<string, unknown>;
      return typeof item.memoryItemId === 'string' && item.memoryItemId.length > 0 &&
        typeof item.isCorrect === 'boolean' &&
        isNonNegativeInteger(item.attemptCount) &&
        typeof item.responseMs === 'number' && Number.isFinite(item.responseMs) && item.responseMs >= 0 &&
        (item.hintCount === undefined || isNonNegativeInteger(item.hintCount));
    }) &&
    isTimestamp(snapshot.savedAt);
}
