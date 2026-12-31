import type { EducationCourseUnitDto, EducationObjectiveDto } from '../../../types/educationAuthoring';

export function lessonState(lesson: EducationObjectiveDto, zh: boolean) {
  if (lesson.hasPublicPractice) {
    return {
      color: 'green',
      label: zh ? '练习已发布' : 'Practice published',
      action: zh ? '编辑词表' : 'Edit words',
    };
  }
  if (!lesson.wordCount) {
    return { color: 'default', label: zh ? '暂无词语' : 'Empty', action: zh ? '添加词语' : 'Add words' };
  }
  if (!lesson.publishedWordCount) {
    return { color: 'gold', label: zh ? '词条待发布' : 'Draft words', action: zh ? '检查词条' : 'Review words' };
  }
  return {
    color: 'blue',
    label: zh ? '练习待发布' : 'Practice pending',
    action: zh ? '配置练习' : 'Set up practice',
  };
}

export const ungrouped = 'ungrouped';
export function courseGroups(units: EducationCourseUnitDto[], lessons: EducationObjectiveDto[], zh: boolean) {
  const assigned = new Set(units.flatMap((unit) => unit.objectiveIds));
  const loose = lessons.filter((lesson) => !assigned.has(lesson.id)).map((lesson) => lesson.id);
  return loose.length
    ? [
        ...units,
        {
          id: ungrouped,
          title: zh ? '待分配课节' : 'Unassigned lessons',
          objectiveIds: loose,
          position: units.length + 1,
        },
      ]
    : units;
}

export function relocateLesson(units: EducationCourseUnitDto[], id: string, target: string, index?: number) {
  return units.map((unit) => {
    const objectiveIds = unit.objectiveIds.filter((key) => key !== id);
    if (unit.id === target) objectiveIds.splice(index ?? objectiveIds.length, 0, id);
    return { ...unit, objectiveIds };
  });
}

export function reorder<T>(items: T[], index: number, delta: number) {
  const result = [...items];
  result.splice(index + delta, 0, ...result.splice(index, 1));
  return result;
}
