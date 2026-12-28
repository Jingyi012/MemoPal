/** The published assessment remains the final, server-scored step. */
export function nextPublicStudyStep(stage: 'discovery' | 'games', hasGames: boolean, hasRoom: boolean, hasNextObjective: boolean) {
  if (stage === 'discovery' && hasGames) return 'games';
  if (stage === 'games' && hasRoom) return 'room';
  return hasNextObjective ? 'nextObjective' : 'assessment';
}

export function restorePublicGameStep(step: number | null | undefined, savedRevision: string | null | undefined, revision: string, activityCount: number) {
  return savedRevision === revision && Number.isInteger(step) && step! >= 0 && step! < activityCount ? step! : null;
}

export function shouldShowPublicStudyPrelude(lesson: { isStarted: boolean; isComplete: boolean } | undefined, skipStudy: boolean, resumeGame = false) {
  return !skipStudy && !!lesson && (!lesson.isStarted || lesson.isComplete || resumeGame);
}
