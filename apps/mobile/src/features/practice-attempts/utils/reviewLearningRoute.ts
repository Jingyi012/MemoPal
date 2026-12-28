import type { DueMemoryReview } from '../types/practiceAttempt.types';

export function reviewLearningRoute(review: DueMemoryReview) {
  if (!review.courseId) return { pathname: '/education/import-memory' as const, params: { memorySetId: review.memorySetId } };
  if (review.courseIsPublic) return { pathname: '/community/education/[courseId]' as const,
    params: { courseId: review.courseId, reviewMemoryId: review.memorySetId, resume: '1', ...(review.assessmentId ? { lesson: review.assessmentId } : {}) } };
  return { pathname: '/education/my-courses/[courseId]' as const,
    params: { courseId: review.courseId, reviewMemoryId: review.memorySetId, start: '1', ...(review.objectiveId ? { reviewObjectiveId: review.objectiveId } : {}) } };
}
