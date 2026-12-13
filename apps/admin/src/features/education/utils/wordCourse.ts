import type { EducationCourseDto } from '../../../types/educationAuthoring';

export function isWordCourse(course: EducationCourseDto | undefined) {
  return !!course && (course.isPlatformCourse || course.id.startsWith('import-') ||
    ['english', 'chinese', 'malay'].includes(course.subjectCode ?? ''));
}
