type Unit = { assessmentId?: string | null; objectiveId: string };
type Lesson = { assessmentId: string; isComplete: boolean };

// Opening a course never chooses a completed lesson for the learner.
// Only an explicit review may target a completed lesson.
export function courseStudyTarget(
  units: readonly Unit[],
  lessons: readonly Lesson[],
  preferences: readonly number[],
  reviewObjectiveId?: string,
) {
  if (reviewObjectiveId) return units.findIndex(unit => unit.objectiveId === reviewObjectiveId);
  const done = new Set(lessons.filter(lesson => lesson.isComplete).map(lesson => lesson.assessmentId));
  const available = (unit: Unit) => !unit.assessmentId || !done.has(unit.assessmentId);
  return preferences.find(index => units[index] && available(units[index])) ?? units.findIndex(available);
}

// Reading can begin before the first answer creates server-side progress.
export function publicStudyTarget(
  assessments: readonly { id: string }[],
  lessons: readonly (Lesson & { isStarted: boolean })[],
  readingLessonId?: string,
  recommendedId?: string | null,
) {
  const completed = new Set(lessons.filter(item => item.isComplete).map(item => item.assessmentId));
  const remaining = assessments.filter(item => !completed.has(item.id));
  const reading = remaining.find(item => item.id === readingLessonId);
  return {
    assessment: reading ?? remaining.find(item => item.id === recommendedId) ?? remaining[0],
    started: !!reading || assessments.some(({ id }) => lessons.some(item =>
      item.assessmentId === id && (item.isStarted || item.isComplete))),
  };
}
