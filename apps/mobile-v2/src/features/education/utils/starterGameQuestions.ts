import { personalWordQuestionPrompt } from './personalWordPractice.ts';
import type { Activity, Word } from '@/features/onboarding/types/guestStarter.types';
import type { EducationGuidedLearningSession } from '../types/educationPractice.types';
import type { EducationAttemptAnswerDto } from '../types/question.types';

type Binding = { activityIndex: number; questionId: string; activity: Activity; word: Word };

/** Bind only the unchanged packaged lesson: guided sessions may return questions in a shuffled order. */
export function bindStarterGameQuestions(session: EducationGuidedLearningSession, words: readonly Word[],
  activities: readonly Activity[], language: string): readonly Binding[] | null {
  if (session.assessmentVersion !== 2) return null;
  const configured = session.assessmentId.startsWith('public-word-');
  const scored = activities.map((activity, activityIndex) => ({ activity, activityIndex }))
    .filter(({ activity }) => activity.kind === 'spell' || (configured ? activity.kind === 'write' : activity.kind === 'meaning'));
  if (!scored.length || scored.length !== session.questions.length) return null;
  const byId = new Map(session.questions.map(item => [item.question.id, item.question]));
  if (byId.size !== session.questions.length) return null;
  const bindings: Binding[] = [];
  for (const [index, { activity, activityIndex }] of scored.entries()) {
    const word = words.find(item => item.id === activity.wordId);
    const id = `${session.assessmentId}-q${String((configured ? words.findIndex(item => item.id === activity.wordId) : index) + 1).padStart(2, '0')}`;
    const question = byId.get(id);
    if (!word || !question) return null;
    if (configured) {
      if (question.type !== 'fill-blank' || question.fillMode !== 'text' ||
        question.prompt !== personalWordQuestionPrompt(word.languageCode ?? language, word.name, word.meaning)) return null;
    } else if (activity.kind === 'spell') {
      const prompt = language === 'ms' ? `Eja perkataan ini: ${word.meaning}` : `Spell the word for this meaning: ${word.meaning}`;
      if (question.type !== 'fill-blank' || question.fillMode !== 'text' || question.prompt !== prompt || !activity.letters?.length) return null;
    } else {
      const prompt = language === 'zh-Hans' ? `哪一个词符合这个意思？${word.meaning}`
        : language === 'ms' ? `Perkataan manakah yang sepadan dengan maksud ini? ${word.meaning}`
          : `Which word matches this meaning? ${word.meaning}`;
      const options = activity.options?.map(optionId => words.find(item => item.id === optionId));
      if (question.type !== 'single-choice' || question.prompt !== prompt || !options || options.some(option => !option)
        || options.length !== question.options.length || !activity.options?.includes(word.id)
        || new Set(options.map(option => option!.meaning.normalize('NFKC').trim().toLocaleLowerCase())).size !== options.length
        || options.some((option, optionIndex) => question.options[optionIndex].id !== option!.id || question.options[optionIndex].label !== option!.name)) return null;
    }
    bindings.push({ activityIndex, questionId: id, activity, word });
  }
  return bindings;
}

/** Preserve the submitted letters and restore only spaces omitted by the tile interface. */
export function starterGameAnswer(binding: Binding, response: string): EducationAttemptAnswerDto | null {
  if (binding.activity.kind === 'write') return { type: 'text', textValue: response };
  if (binding.activity.kind === 'meaning') {
    return binding.activity.options?.includes(response) ? { type: 'single-choice', optionId: response } : null;
  }
  if (binding.activity.kind !== 'spell') return null;
  const letters = Array.from(response);
  const template = Array.from(binding.word.name);
  if (letters.length !== template.filter(character => !/\s/u.test(character)).length) return null;
  let index = 0;
  return { type: 'text', textValue: template.map(character => /\s/u.test(character) ? character : letters[index++]).join('') };
}

/** Recover a scored game from server progress when this device has no local game cursor. */
export function nextStarterGameStep(session: EducationGuidedLearningSession, words: readonly Word[],
  activities: readonly Activity[], language: string): number | null {
  if (session.isComplete || !session.nextQuestionId) return null;
  const bindings = bindStarterGameQuestions(session, words, activities, language);
  return bindings?.find(binding => binding.questionId === session.nextQuestionId)?.activityIndex ?? null;
}

/** Move a stale device cursor past consecutive games already solved on the server. */
export function reconcileSavedStarterGameStep(step: number, session: EducationGuidedLearningSession,
  words: readonly Word[], activities: readonly Activity[], language: string): number {
  const bindings = bindStarterGameQuestions(session, words, activities, language);
  if (!bindings) return step;
  let current = step;
  while (current < activities.length) {
    const binding = bindings.find(item => item.activityIndex === current);
    const progress = session.questions.find(item => item.question.id === binding?.questionId)?.progress;
    if (!binding || progress?.latestCorrect !== true) break;
    current++;
  }
  return current;
}

