import { personalWordQuestionPrompt } from './personalWordPractice.ts';
import type { Activity, Word } from '@/features/onboarding/types/guestStarter.types';
import type { EducationGuidedLearningSession } from '../types/educationPractice.types';
import type { EducationAttemptAnswerDto } from '../types/question.types';

type Binding = { activityIndex: number; questionId: string; activity: Activity; word: Word };

/** Match the published word IDs even when the server shuffles the session. */
export function bindStarterGameQuestions(
  session: EducationGuidedLearningSession,
  words: readonly Word[],
  activities: readonly Activity[],
  language: string
): readonly Binding[] | null {
  if (!session.assessmentId.startsWith('public-word-') || session.assessmentVersion !== 2) return null;
  const scored = activities
    .map((activity, activityIndex) => ({ activity, activityIndex }))
    .filter(({ activity }) => activity.kind === 'spell' || activity.kind === 'write');
  if (!scored.length || scored.length !== session.questions.length || scored.length !== words.length)
    return null;
  const byId = new Map(session.questions.map((item) => [item.question.id, item.question]));
  const bindings: Binding[] = [];
  for (const { activity, activityIndex } of scored) {
    const index = words.findIndex((item) => item.id === activity.wordId);
    const word = words[index];
    const id = `${session.assessmentId}-q${String(index + 1).padStart(2, '0')}`;
    const question = byId.get(id);
    if (
      !word ||
      !question ||
      question.type !== 'fill-blank' ||
      question.fillMode !== 'text' ||
      question.prompt !== personalWordQuestionPrompt(word.languageCode ?? language, word.name, word.meaning)
    )
      return null;
    byId.delete(id);
    bindings.push({ activityIndex, questionId: id, activity, word });
  }
  return bindings;
}

/** Preserve the submitted letters and restore only spaces omitted by the tile interface. */
export function starterGameAnswer(binding: Binding, response: string): EducationAttemptAnswerDto | null {
  if (binding.activity.kind === 'write') return { type: 'text', textValue: response };
  if (binding.activity.kind !== 'spell') return null;
  const letters = Array.from(response);
  const template = Array.from(binding.word.name);
  if (letters.length !== template.filter((character) => !/\s/u.test(character)).length) return null;
  let index = 0;
  return {
    type: 'text',
    textValue: template.map((character) => (/\s/u.test(character) ? character : letters[index++])).join(''),
  };
}

/** Recover a scored game from server progress when this device has no local game cursor. */
export function nextStarterGameStep(
  session: EducationGuidedLearningSession,
  words: readonly Word[],
  activities: readonly Activity[],
  language: string
): number | null {
  if (session.isComplete || !session.nextQuestionId) return null;
  const bindings = bindStarterGameQuestions(session, words, activities, language);
  return bindings?.find((binding) => binding.questionId === session.nextQuestionId)?.activityIndex ?? null;
}

/** Move a stale device cursor past consecutive games already solved on the server. */
export function reconcileSavedStarterGameStep(
  step: number,
  session: EducationGuidedLearningSession,
  words: readonly Word[],
  activities: readonly Activity[],
  language: string
): number {
  const bindings = bindStarterGameQuestions(session, words, activities, language);
  if (!bindings) return step;
  let current = step;
  while (current < activities.length) {
    const binding = bindings.find((item) => item.activityIndex === current);
    const progress = session.questions.find((item) => item.question.id === binding?.questionId)?.progress;
    if (!binding || progress?.latestCorrect !== true) break;
    current++;
  }
  return current;
}
