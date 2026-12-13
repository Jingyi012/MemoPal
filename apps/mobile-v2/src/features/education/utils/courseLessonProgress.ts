type Lesson = { assessmentId: string; questionCount: number; questionsSolved: number; isComplete: boolean };

export function courseProgressPercent(ids: readonly string[], lessons?: readonly Lesson[]) {
  if (!lessons || !ids.length) return '—';
  const byId = new Map(lessons.map(lesson => [lesson.assessmentId, lesson]));
  let total = 0;
  let solved = 0;
  let complete = true;
  for (const id of ids) {
    const lesson = byId.get(id);
    if (!lesson) return '—';
    total += lesson.questionCount;
    solved += lesson.questionsSolved;
    complete &&= lesson.isComplete;
  }
  if (complete) return '100%';
  return total ? `${Math.min(99, Math.round(100 * solved / total))}%` : '0%';
}

// Old cursors can point at the room even when the learner skipped a scored word.
export function resumeWordStep(step: number | null, activities: readonly { kind: string }[], incomplete: boolean) {
  if (step === null || step < activities.length || !incomplete) return step;
  const writing = activities.findIndex(item => item.kind === 'write');
  return writing < 0 ? step : writing;
}
