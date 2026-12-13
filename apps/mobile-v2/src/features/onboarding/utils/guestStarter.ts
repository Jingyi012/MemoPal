import type { Activity, GuestStarterCatalog, Word } from '../types/guestStarter.types';

export const guestGoals = [
  { id: 'english', title: 'English', subtitle: 'Everyday words' },
  { id: 'chinese', title: 'Chinese', subtitle: '日常中文' },
  { id: 'malay', title: 'Malay', subtitle: 'Bahasa harian' },
] as const;

export function findGuestStarter(catalog: GuestStarterCatalog, subject: string, difficulty: string) {
  const courses = catalog.courses.filter(course => course.subjectId === subject);
  for (const course of [...courses.filter(course => course.difficultyId === difficulty), ...courses.filter(course => course.difficultyId !== difficulty)]) {
    for (const unit of course.units) {
      for (const lesson of unit.lessons) {
        const starter = resolveStarterRoom(catalog, course, lesson);
        if (starter) return starter;
      }
    }
  }
  return null;
}

function resolveStarterRoom(catalog: GuestStarterCatalog, course: GuestStarterCatalog['courses'][number],
  lesson: GuestStarterCatalog['courses'][number]['units'][number]['lessons'][number]) {
  const room = catalog.rooms.find(candidate => candidate.id === lesson.roomId);
  if (!room || !lesson.words.length || room.spots.length < lesson.words.length) return undefined;
  return { course, lesson, room, recallCount: Math.min(lesson.words.length, Math.max(1, catalog.rules.recallQuestions)) };
}

export type GuestStarter = NonNullable<ReturnType<typeof findGuestStarter>>;

export type RoomPractice = Pick<GuestStarter, 'room' | 'recallCount'> & {
  course: Pick<GuestStarter['course'], 'language'>;
  lesson: Pick<GuestStarter['lesson'], 'title' | 'words'>;
};

export function guestActivityOptions(words: Word[], activity: Activity) {
  return [...new Set(activity.options ?? [])]
    .map(id => words.find(word => word.id === id))
    .filter((word): word is Word => !!word);
}

export function starterLessonActivities(lesson: GuestStarter['lesson']) {
  return lesson.activities.filter(activity => {
    const word = lesson.words.find(item => item.id === activity.wordId);
    if (!word) return false;
    if (activity.kind === 'speak' || activity.kind === 'write') return true;
    if (activity.kind === 'spell') return !!activity.letters?.length;
    return guestActivityOptions(lesson.words, activity).some(option => option.id === word.id);
  });
}

/** The packaged games apply only to the original published Education lesson and its original cards. */
export function findPublishedStarterPractice(catalog: GuestStarterCatalog, courseId: string, assessmentId: string,
  assessmentVersion: number, studyItems: readonly { position: number; primary: string; secondary?: string | null }[]) {
  if (assessmentVersion !== 2) return undefined;
  const course = catalog.courses.find(candidate => `system-v2-${candidate.id}` === courseId);
  const lesson = course?.units.flatMap(unit => unit.lessons).find(candidate => `${courseId}-${candidate.id}` === assessmentId);
  if (!course || !lesson || lesson.words.length !== studyItems.length) return undefined;
  const ordered = [...studyItems].sort((a, b) => a.position - b.position);
  if (lesson.words.some((word, index) => word.name !== ordered[index].primary || word.meaning !== ordered[index].secondary)) return undefined;
  const activities = starterLessonActivities(lesson);
  return activities.length ? { words: lesson.words, activities, language: course.language,
    starterRoom: resolveStarterRoom(catalog, course, lesson) } : undefined;
}

export function guestRecallOptions(words: Word[], index: number, count: number, courseWords: readonly string[] = []) {
  const answer = words[index];
  const seen = new Set([answer.name.trim().toLowerCase()]);
  const choices: Word[] = [];
  function add(word: Word) {
    const key = word.name.trim().toLowerCase();
    if (!key || seen.has(key) || word.id === answer.id || choices.length >= count - 1) return;
    seen.add(key);
    choices.push(word);
  }
  words.forEach(add);
  // A one-word lesson can borrow distractors without adding them to the review queue.
  if (!choices.length) {
    for (const [i, name] of courseWords.entries()) {
      add({ id: 'other-lesson-' + i, name, meaning: '' });
      if (choices.length >= count - 1) break;
    }
  }
  choices.splice(index % (choices.length + 1), 0, answer);
  return choices;
}
