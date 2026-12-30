import type { EducationPublicCourseDetail, EducationGuidedLessonProgress } from '../types/educationPractice.types';

/** Shared practice has one course-level entry, even when its objectives span units. */
export function getCrossObjectiveLessons(lessons: readonly EducationGuidedLessonProgress[], objectiveIds: readonly string[]) {
  const valid = new Set(objectiveIds);
  return lessons.filter(lesson => new Set(lesson.objectives.filter(item => valid.has(item.objectiveId)).map(item => item.objectiveId)).size > 1);
}

/** Keeps older/unassigned objectives reachable when authors introduce units gradually. */
export function groupCourseObjectives(course: Pick<EducationPublicCourseDetail, 'units' | 'objectives'>) {
  const used = new Set<string>();
  const groups = [...(course.units ?? [])].sort((a, b) => a.position - b.position).map(unit => {
    const objectives = unit.objectiveIds.flatMap(id => {
      const objective = course.objectives.find(item => item.id === id);
      if (!objective || used.has(id)) return [];
      used.add(id);
      return [objective];
    });
    return { id: unit.id, title: unit.title, objectives };
  });
  const remaining = course.objectives.filter(objective => !used.has(objective.id));
  if (remaining.length || !groups.length) groups.push({ id: 'ungrouped', title: '', objectives: [...remaining] });
  return groups;
}

/** Preserve course order and give a lesson that spans units one entry. */
export function mapCourseAssessments(
  course: Pick<EducationPublicCourseDetail, 'units' | 'objectives' | 'assessments'>,
  lessons: readonly EducationGuidedLessonProgress[],
) {
  const groups = groupCourseObjectives(course).filter(({ objectives }) => objectives.length);
  const unitForObjective = new Map(groups.flatMap((unit, index) => unit.objectives.map(({ id }) => [id, index] as const)));
  const byAssessment = new Map(lessons.map((lesson) => [lesson.assessmentId, lesson]));
  const units = groups.map((group) => ({ ...group, assessments: [] as EducationPublicCourseDetail['assessments'][number][] }));
  const unassigned: EducationPublicCourseDetail['assessments'][number][] = [];
  // Progress follows the authored path even when the cached course was sorted by title.
  const rank = new Map(lessons.map((lesson, i) => [lesson.assessmentId, i]));
  const ordered = [...course.assessments].sort((a, b) =>
    (rank.get(a.id) ?? Infinity) - (rank.get(b.id) ?? Infinity));
  for (const assessment of ordered) {
    const firstUnit = byAssessment.get(assessment.id)?.objectives.reduce((first, { objectiveId }) =>
      Math.min(first, unitForObjective.get(objectiveId) ?? Infinity), Infinity) ?? Infinity;
    const target = units[firstUnit]?.assessments ?? unassigned;
    target.push(assessment);
  }
  return { units, unassigned, byAssessment };
}
