import type { EducationPublicCourseSummary } from '../types/educationPractice.types';

export const learningPreferenceChoices = {
  subject: ['all', 'chinese', 'english', 'math', 'science'],
  stage: ['all', 'early-primary', 'upper-primary', 'secondary', 'general'],
  language: ['all', 'zh-Hans', 'en', 'ms'],
} as const;
export type LearningPreferences = { [K in keyof typeof learningPreferenceChoices]: typeof learningPreferenceChoices[K][number] };
export const defaultLearningPreferences: LearningPreferences = { subject: 'all', stage: 'all', language: 'all' };
const featuredStarterCourseId = 'system-v2-everyday-english';

// Retire only the known system-owned concept/demo courses. Their records and
// learner progress remain available to existing direct and saved-course links.
const retiredStarterCourseIds = new Set([
  'system-starter-english-requests-v1',
  'system-starter-math-fractions-v1',
  'system-starter-science-bean-growth-v1',
  'system-learn-fractions-v1',
  'system-learn-patterns-v1',
  'system-learn-campus-v1',
  'system-learn-daily-v1',
  'system-learn-school-things-v1',
  'system-learn-actions-v1',
  'system-v2-memory-foundations',
  'system-v2-school-science',
]);

export function isCurrentLearningCourse(courseId: string) {
  return !retiredStarterCourseIds.has(courseId);
}

export function parseLearningPreferences(raw: string | null): LearningPreferences | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const value = parsed as Record<string, unknown>;
    if (!Object.entries(learningPreferenceChoices).every(([key, choices]) =>
      typeof value[key] === 'string' && (choices as readonly string[]).includes(value[key] as string))) return null;
    return { subject: value.subject, stage: value.stage, language: value.language } as LearningPreferences;
  } catch { return null; }
}

/** Recommendations never hide the catalog or change a learner's active course. */
export function recommendFirstCourse(courses: readonly EducationPublicCourseSummary[], preferences: LearningPreferences | null) {
  const matches = courses.filter(course => !preferences || (
    (preferences.subject === 'all' || course.subjectCode === preferences.subject)
    && (preferences.stage === 'all' || course.learningStage === preferences.stage)
    && (preferences.language === 'all' || course.languageCode === preferences.language)
  ));
  const featured = (items: readonly EducationPublicCourseSummary[]) => items.find(item => item.id === featuredStarterCourseId)
    ?? items.find(item => item.isMemoPalStarter) ?? items[0];
  const sameLanguage = preferences && preferences.language !== 'all' && !matches.length
    ? courses.filter(item => item.languageCode === preferences.language) : [];
  const course = featured(matches) ?? featured(sameLanguage) ?? featured(courses);
  return { course, isFallback: !!course && matches.length === 0 };
}
