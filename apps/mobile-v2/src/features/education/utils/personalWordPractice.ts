import { defaultPracticeRules, writingPlan, type PracticeRules } from '../../../../../../shared/learning/practiceRules.ts';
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

export function personalWordPractice(items: PracticeItems, courseLanguage: string | null, hasPicture: (word: string, language: string) => boolean, linkedWordIds: readonly string[] = [], rules: PracticeRules = defaultPracticeRules) {
  if (!supportsPersonalWordPractice(items, courseLanguage)) return undefined;
  const language = courseLanguage ?? items[0].languageCode;
  if (!language) return undefined;
  const words: Word[] = [...items].sort((a, b) => a.position - b.position).map(item => ({
    id: item.id, name: item.primary, ...(item.imagePath ? { image: item.imagePath } : {}), meaning: item.secondary?.trim() ?? '', languageCode: item.languageCode ?? courseLanguage,
  }));
  // Spread listening across the lesson, as in the starter experience.
  const listeningCount = Math.min(rules.listeningLimit, words.length);
  const listeningTargets = Array.from({ length: listeningCount }, (_, index) =>
    words[Math.floor(index * words.length / listeningCount)]);
  const speakingTargets = words.slice(0, rules.speakingLimit);
  const activities: Activity[] = [];
  if (words.length > 1) listeningTargets.forEach((word, index) => {
    const options = choiceIds(words, word, index, rules.listeningChoices, item => item.name);
    if (options.length > 1) activities.push({ kind: 'listen', wordId: word.id, options });
  });
  for (const word of speakingTargets) activities.push({ kind: 'speak', wordId: word.id });

  const linked = new Set(linkedWordIds);
  const compact = (word: Word) => word.name.replace(/\s/g, '');
  const canSpell = (word: Word) => {
    const letters = compact(word);
    return /^[\p{Script=Latin}\p{Script=Han}]{2,12}$/u.test(letters) && new Set(letters.toLocaleLowerCase()).size > 1;
  };
  // Unlinked lessons only need two examples. Include every linked word for grading.
  const eligible = words.filter(word => word.name.trim() && word.name.length <= (linked.has(word.id) ? 120 : 60));
  const examples = eligible.filter(canSpell).slice(0, 2);
  for (const word of eligible) {
    if (examples.length === 2) break;
    if (!examples.includes(word)) examples.push(word);
  }
  const targets = eligible.filter(word => linked.has(word.id) || examples.includes(word));
  const plan = linked.size ? writingPlan(targets.map(canSpell), rules) : targets.map(word => canSpell(word) ? 'spell' : 'write');
  // Keep one scored response per published ID, including after resume.
  const balanced = linked.size && targets.length >= 4 &&
    rules.initialSpellingWords === defaultPracticeRules.initialSpellingWords &&
    rules.dictationsBetweenTiles === defaultPracticeRules.dictationsBetweenTiles;
  let consecutiveWrites = 0;
  targets.forEach((word, index) => {
    if (balanced && canSpell(word)) plan[index] = index % 3 === 2 ? 'write' : 'spell';
    if (consecutiveWrites === 2 && plan[index] === 'write') {
      if (canSpell(word)) plan[index] = 'spell';
      else {
        const options = choiceIds(words, word, index, rules.listeningChoices, item => item.name);
        if (options.length > 1) activities.push({ kind: 'listen', wordId: word.id, options });
        else activities.push({ kind: 'speak', wordId: word.id });
        consecutiveWrites = 0;
      }
    }
    consecutiveWrites = plan[index] === 'spell' ? 0 : consecutiveWrites + 1;
    if (plan[index] === 'spell') {
      activities.push({ kind: 'spell', wordId: word.id, letters: Array.from(compact(word)) });
    } else {
      activities.push({ kind: 'write', wordId: word.id });
    }
  });

  const picture = rules.includePicture && words.find(word => word.image || hasPicture(word.name, word.languageCode ?? language));
  if (picture && words.length > 1) {
    const options = choiceIds(words, picture, 1, rules.matchingChoices, item => item.name);
    if (options.length > 1) activities.push({ kind: 'picture', wordId: picture.id, options });
  }

  const meanings = [...new Map(words.filter(word => word.meaning && word.meaning.toLocaleLowerCase() !== word.name.toLocaleLowerCase())
    .map(word => [word.meaning.toLocaleLowerCase(), word])).values()];
  if (rules.includeMeaning && meanings.length > 1) {
    const answer = meanings[0];
    const options = choiceIds(meanings, answer, 2, rules.matchingChoices, item => item.meaning);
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
