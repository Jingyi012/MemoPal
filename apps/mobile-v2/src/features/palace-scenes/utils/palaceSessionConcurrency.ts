export function canCheckPalaceRecallAnswer({
  hasActiveItem,
  isFinishing,
  answer,
  forgot,
  isChecking,
}: {
  hasActiveItem: boolean;
  isFinishing: boolean;
  answer: string;
  forgot: boolean;
  isChecking: boolean;
}): boolean {
  return hasActiveItem && !isFinishing && !isChecking && (forgot || !!answer.trim());
}

export function canAdvancePalaceRecall({
  hasFeedback,
  hasResponse,
  isFinishing,
  isAdvancing,
}: {
  hasFeedback: boolean;
  hasResponse: boolean;
  isFinishing: boolean;
  isAdvancing: boolean;
}): boolean {
  return hasFeedback && hasResponse && !isFinishing && !isAdvancing;
}

export function isCurrentPalaceSessionCompletion(
  submittedSessionKey: string | null,
  currentSessionKey: string | null,
): boolean {
  return submittedSessionKey !== null && submittedSessionKey === currentSessionKey;
}

export function isPalaceSessionReadyForRoute(
  routeSessionKey: string | null,
  hydratedSessionKey: string | null,
  isReady: boolean,
): boolean {
  return Boolean(routeSessionKey && routeSessionKey === hydratedSessionKey && isReady);
}
