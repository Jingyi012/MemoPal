import type { EducationGuidedCourseProgress, EducationPublicCourseSummary } from '@/features/education/types/educationPractice.types';

export function chooseEducationHomeCourse(
  courses: readonly EducationPublicCourseSummary[],
  homeProgress: EducationGuidedCourseProgress | null,
): Pick<EducationPublicCourseSummary, 'id' | 'title' | 'isMemoPalStarter' | 'subjectCode'> | undefined {
  // The server selects the user's latest eligible course. Progress for any other
  // catalog entry is unknown; treating it as unstarted can mislabel completed work.
  if (homeProgress) {
    const catalogCourse = courses.find(course => course.id === homeProgress.courseId);
    if (catalogCourse) return catalogCourse;
    return { id: homeProgress.courseId, title: homeProgress.courseTitle, isMemoPalStarter: false };
  }
  return courses.find(course => course.isMemoPalStarter) ?? courses[0];
}

export function getEducationHomeLesson(progress: EducationGuidedCourseProgress | null | undefined) {
  if (!progress?.nextRecommendedAssessmentId) return undefined;
  const index = progress.lessons.findIndex(lesson => lesson.assessmentId === progress.nextRecommendedAssessmentId);
  return index < 0 ? undefined : { lesson: progress.lessons[index], number: index + 1 };
}

export function dailyPracticeGoal(
  activity: readonly { date: string; sessions: number }[] | undefined,
  goal: number,
  now: Date,
) {
  const day = now.toISOString().slice(0, 10);
  const count = activity?.find(item => item.date.slice(0, 10) === day)?.sessions ?? 0;
  return { goal, count, ready: activity !== undefined, done: count >= goal };
}
