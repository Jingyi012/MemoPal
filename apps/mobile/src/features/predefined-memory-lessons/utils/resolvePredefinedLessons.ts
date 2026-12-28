import type { PredefinedMemoryLesson } from '../types/predefinedMemoryLesson.types';

/** Older notifications may refer to an individual lesson or a category. */
export function resolvePredefinedLessons(lessons: readonly PredefinedMemoryLesson[], referenceId: string | undefined) {
  const category = lessons.filter(lesson => lesson.categoryId === referenceId);
  return (category.length ? category : lessons.filter(lesson => lesson.id === referenceId))
    .slice().sort((left, right) => left.sortOrder - right.sortOrder);
}
