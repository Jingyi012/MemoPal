export type LearningActivity = {
  courseId: string; source: 'personal' | 'public'; updatedAt: string;
  sectionId?: string; lessonId?: string; position?: number; finished?: boolean; roomId?: string | null; gameStep?: number | null; gameRevision?: string | null; repeatInProgress?: boolean; syncPending?: boolean;
};
export function parseLearningActivity(value: string | null): LearningActivity[] {
  try {
    const rows: unknown = JSON.parse(value ?? '[]');
    if (!Array.isArray(rows)) return [];
    const parsed = rows.filter((x): x is LearningActivity => !!x && typeof x.courseId === 'string' &&
      (x.source === 'personal' || x.source === 'public') && typeof x.updatedAt === 'string' && Number.isFinite(Date.parse(x.updatedAt)) &&
      (x.position === undefined || Number.isInteger(x.position) && x.position >= 0) &&
      (x.sectionId === undefined || typeof x.sectionId === 'string') && (x.lessonId === undefined || typeof x.lessonId === 'string') &&
      (x.roomId === undefined || x.roomId === null || (x.source === 'personal' && typeof x.roomId === 'string')) &&
      (x.gameStep === undefined || x.gameStep === null || (Number.isInteger(x.gameStep) && x.gameStep >= 0 && x.gameStep <= 200)) &&
      (x.gameRevision === undefined || x.gameRevision === null || (typeof x.gameRevision === 'string' && x.gameRevision.length <= 16000)) &&
      (x.repeatInProgress === undefined || (x.source === 'public' && typeof x.repeatInProgress === 'boolean')) &&
      (x.syncPending === undefined || (x.source === 'personal' && typeof x.syncPending === 'boolean')) &&
      (x.finished === undefined || typeof x.finished === 'boolean'));
    let ordinary = 0;
    return parsed.filter(row => row.syncPending || ++ordinary <= 12);
  } catch { return []; }
}
export function updateLearningActivity(rows: readonly LearningActivity[], item: Omit<LearningActivity, 'updatedAt'>, now: string): LearningActivity[] {
  const previous = rows.find(row => row.source === item.source && row.courseId === item.courseId);
  const changedSection = item.sectionId !== undefined && previous?.sectionId !== item.sectionId;
  const changedLesson = item.lessonId !== undefined && previous?.lessonId !== item.lessonId;
  const updated = [{ ...previous, ...(changedSection || changedLesson ? { position: undefined, finished: undefined, gameStep: undefined, gameRevision: undefined } : {}), ...(changedLesson ? { repeatInProgress: undefined } : {}), ...item, updatedAt: now }, ...rows.filter(row => row.source !== item.source || row.courseId !== item.courseId)];
  let ordinary = 0;
  return updated.filter(row => row.syncPending || ++ordinary <= 12);
}
export function learningResumeRoute(item: Pick<LearningActivity, 'courseId' | 'source'>) {
  return item.source === 'personal' ? `/education/my-courses/${encodeURIComponent(item.courseId)}?start=1`
    : `/community/education/${encodeURIComponent(item.courseId)}?resume=1`;
}

export function personalCourseRoomId(initialRoomId: string | undefined, activity: Pick<LearningActivity, 'roomId'> | undefined): string | null | undefined {
  return activity?.roomId === undefined ? initialRoomId : activity.roomId;
}

export function personalWordCursorNeedsChoice(local: LearningActivity | undefined,
  remote: { objectiveId: string; readingPosition: number; readingFinished: boolean; gameStep: number | null; gameVersion: number; contentCurrent: boolean } | null | undefined,
  units: readonly { id: string; objectiveId: string }[]) {
  if (!local?.syncPending || !remote) return false;
  const unit = units.find(item => item.id === local.sectionId);
  return !remote.contentCurrent || remote.gameVersion !== 1 || !unit || unit.objectiveId !== remote.objectiveId ||
    (local.position ?? 0) !== remote.readingPosition || (local.finished ?? false) !== remote.readingFinished ||
    (local.gameStep ?? null) !== remote.gameStep;
}

/** Decide once on opening; ordinary in-flight writes must not be mistaken for a second device. */
export function reconcilePersonalWordCursor(previous: { identity: string; conflict: boolean } | null, identity: string,
  local: LearningActivity | undefined,
  remote: Parameters<typeof personalWordCursorNeedsChoice>[1], units: Parameters<typeof personalWordCursorNeedsChoice>[2]) {
  return previous?.identity === identity ? previous : { identity, conflict: personalWordCursorNeedsChoice(local, remote, units) };
}
