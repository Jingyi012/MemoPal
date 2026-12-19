import type { Activity, Word } from '@/features/onboarding/types/guestStarter.types';
import type { PersonalStudyCourse } from '../api/personalStudy.api';

type StudyItems = PersonalStudyCourse['units'][number]['studyItems'];

export function personalWordQuestionPrompt(language: string, word: string, meaning: string) {
  const zh = language.startsWith('zh');
  const clue = meaning.trim();
  if (!clue || clue.toLowerCase().includes(word.toLowerCase())) return zh ? '听录音并写出词语。' : 'Listen and write the word.';
  return zh ? `根据提示写词语：${clue}` : `Write the word for this clue: ${clue}`;
}

/** Version the device cursor without persisting word text or answers. */
export function personalWordGameRevision(items: StudyItems, activities: readonly Activity[]) {
  return JSON.stringify([1, [...items].sort((a, b) => a.position - b.position)
    .map(item => [item.id, item.position, item.contentVersion]),
  activities.map(activity => [activity.kind, activity.wordId, activity.options ?? null, activity.letters?.length ?? null])]);
}

export function supportsPersonalWordPractice(items: PracticeItems, courseLanguage: string | null) {
  if (!items.length || items.some(item => !item.primary?.trim())) return false;
  return items.every(item => !!(item.languageCode || courseLanguage));
}

function choiceIds(words: Word[], answer: Word, index: number, count: number, label: (word: Word) => string) {
  const key = (word: Word) => label(word).normalize('NFKC').trim().toLocaleLowerCase();
  const seen = new Set([key(answer)]);
  const choices = words.filter(word => {
    const value = key(word);
    if (!value || seen.has(value)) return false;
    seen.add(value);
    return true;
  }).slice(0, count - 1);
  choices.splice(index % (choices.length + 1), 0, answer);
  return choices.map(word => word.id);
}

type PracticeItems = readonly (Pick<StudyItems[number], 'id' | 'primary' | 'secondary' | 'position' | 'languageCode'> & { imagePath?: string | null })[];

export function personalWordPractice(items: PracticeItems, courseLanguage: string | null, hasPicture: (word: string, language: string) => boolean, linkedWordIds: readonly string[] = []) {
  if (!supportsPersonalWordPractice(items, courseLanguage)) return undefined;
  const language = courseLanguage ?? items[0].languageCode;
  if (!language) return undefined;
  const words: Word[] = [...items].sort((a, b) => a.position - b.position).map(item => ({
    id: item.id, name: item.primary, ...(item.imagePath ? { image: item.imagePath } : {}), meaning: item.secondary?.trim() ?? '', languageCode: item.languageCode ?? courseLanguage,
  }));
  // Spread listening across the lesson, as in the starter experience.
  const listeningTargets = Array.from({ length: Math.min(5, words.length) }, (_, index) =>
    words[Math.floor(index * words.length / Math.min(5, words.length))]);
  const speakingTargets = words.slice(0, 3);
  const activities: Activity[] = [];
  if (words.length > 1) listeningTargets.forEach((word, index) => {
    const options = choiceIds(words, word, index, 4, item => item.name);
    if (options.length > 1) activities.push({ kind: 'listen', wordId: word.id, options });
  });
  for (const word of speakingTargets) activities.push({ kind: 'speak', wordId: word.id });

  // Keep both skills in short linked lessons without grading the same word twice.
  const linked = new Set(linkedWordIds);
  const spellingLimit = words.length === 2 && words.every(word => linked.has(word.id)) ? 1 : 2;
  const canSpell = (name: string) => {
    const compact = name.replace(/\s/g, '');
    return /^\p{Script=Latin}{2,12}$/u.test(compact) && new Set(compact.toLocaleLowerCase()).size > 1;
  };
  const spellable = words.filter(word => canSpell(word.name)).slice(0, spellingLimit);
  for (const word of spellable) {
    const answer = word.name.replace(/\s/g, '');
    const letters = Array.from(answer);
    activities.push({ kind: 'spell', wordId: word.id, letters });
  }
  const spelledIds = new Set(spellable.map(word => word.id));
  for (const word of words.filter(word => !spelledIds.has(word.id) && word.name.trim().length > 0 && word.name.trim().length <= 60).slice(0, 2 - spellable.length)) {
    activities.push({ kind: 'write', wordId: word.id });
  }
  const writtenIds = new Set(activities.filter(activity => activity.kind === 'spell' || activity.kind === 'write').map(activity => activity.wordId));
  for (const word of words) {
    if (!linked.has(word.id) || writtenIds.has(word.id) || word.name.length > 120 || !word.name.trim()) continue;
    // Break up long dictation runs without changing the order of scored words.
    if (activities.at(-1)?.kind === 'write' && canSpell(word.name)) {
      activities.push({ kind: 'spell', wordId: word.id, letters: Array.from(word.name.replace(/\s/g, '')) });
    } else {
      activities.push({ kind: 'write', wordId: word.id });
    }
  }

  const picture = words.find(word => word.image || hasPicture(word.name, word.languageCode ?? language));
  if (picture && words.length > 1) {
    const options = choiceIds(words, picture, 1, 3, item => item.name);
    if (options.length > 1) activities.push({ kind: 'picture', wordId: picture.id, options });
  }

  const meanings = [...new Map(words.filter(word => word.meaning && word.meaning.toLocaleLowerCase() !== word.name.toLocaleLowerCase())
    .map(word => [word.meaning.toLocaleLowerCase(), word])).values()];
  if (meanings.length > 1) {
    const answer = meanings[0];
    const options = choiceIds(meanings, answer, 2, 3, item => item.meaning);
    if (options.length > 1) activities.push({ kind: 'meaning', wordId: answer.id, options });
  }
  return { words, activities, language };
}

export function integratesAllPersonalQuestions(questionCount: number | undefined, links: readonly { studyItemId: string; questionId: string }[], activities: readonly Activity[]) {
  const answerable = new Set(activities.filter(item => item.kind === 'spell' || item.kind === 'write').map(item => item.wordId));
  return questionCount !== undefined && questionCount > 0 && links.length === questionCount &&
    new Set(links.map(link => link.questionId)).size === questionCount && new Set(links.map(link => link.studyItemId)).size === questionCount &&
    links.every(link => answerable.has(link.studyItemId));
}
