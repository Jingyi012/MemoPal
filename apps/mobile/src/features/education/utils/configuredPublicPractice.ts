import type { PracticeRules } from '../../../../../../shared/learning/practiceRules.ts';
import type { StarterRooms } from '@/features/onboarding/types/guestStarter.types';
import type { EducationPublicCourseDetail } from '../types/educationPractice.types';
import { personalWordPractice } from './personalWordPractice.ts';

export function configuredPublicPractice(
  catalog: StarterRooms,
  course: EducationPublicCourseDetail,
  objective: EducationPublicCourseDetail['objectives'][number],
  assessmentId: string,
  hasPicture: (word: string, language: string) => boolean,
  rules?: PracticeRules
) {
  const practice = personalWordPractice(
    objective.studyItems,
    course.languageCode ?? null,
    hasPicture,
    objective.studyItems.map((item) => item.id),
    rules
  );
  if (!practice) return undefined;
  const room = catalog.rooms.find((candidate) => candidate.spots.length >= practice.words.length);
  const lesson = {
    id: assessmentId,
    title: objective.title,
    roomId: room?.id ?? '',
    words: practice.words,
    activities: practice.activities,
  };
  const starterRoom = room
    ? {
        room,
        lesson,
        recallCount: practice.words.length,
        course: {
          id: course.id,
          subjectId: course.subjectCode ?? '',
          difficultyId: '',
          language: practice.language,
        },
      }
    : undefined;
  return { ...practice, starterRoom };
}
