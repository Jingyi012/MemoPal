import type { Activity, GuestStarter, Word } from '../types/guestStarter.types';
export type { GuestStarter };

export const guestGoals = ['english', 'chinese', 'malay'] as const;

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
