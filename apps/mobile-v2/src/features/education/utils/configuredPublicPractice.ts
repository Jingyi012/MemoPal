import type { GuestStarterCatalog } from '@/features/onboarding/types/guestStarter.types';
import type { EducationPublicCourseDetail } from '../types/educationPractice.types';
import { personalWordPractice } from './personalWordPractice.ts';

export function configuredPublicPractice(catalog: GuestStarterCatalog, course: EducationPublicCourseDetail,
  objective: EducationPublicCourseDetail['objectives'][number], assessmentId: string, hasPicture: (word: string, language: string) => boolean) {
  const practice = personalWordPractice(objective.studyItems, course.languageCode ?? null, hasPicture, objective.studyItems.map(item => item.id));
  if (!practice) return undefined;
  const room = catalog.rooms.find(candidate => candidate.spots.length >= practice.words.length);
  const lesson = { id: assessmentId, title: objective.title, roomId: room?.id ?? '', words: practice.words, activities: practice.activities };
  const starterRoom = room ? { room, lesson, recallCount: Math.min(practice.words.length, catalog.rules.recallQuestions),
    course: { id: course.id, subjectId: course.subjectCode ?? '', difficultyId: '', language: practice.language, units: [{ lessons: [lesson] }] } } : undefined;
  return { ...practice, starterRoom };
}
