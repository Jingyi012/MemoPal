import {
  defaultTrialRules,
  type TrialLevel,
  type TrialRules,
} from '../../../../../../shared/learning/trialRules.ts';
import { wordPictureKey } from '../../education/utils/wordPicture.ts';
import type { Activity, StarterRooms } from '../types/guestStarter.types';
import type { GuestStarter, guestGoals } from './guestStarter.ts';

export type TrialGoal = (typeof guestGoals)[number];
export type { TrialLevel };

export function guestTrialLesson(
  catalog: StarterRooms,
  goal: TrialGoal,
  level: TrialLevel,
  zh: boolean,
  rules: TrialRules = defaultTrialRules
): GuestStarter | null {
  const language = { english: 'en-US', chinese: 'zh-CN', malay: 'ms-MY' }[goal];
  const plan = rules[level];
  const room = catalog.rooms.find((candidate) => candidate.spots.length >= plan.words.length);
  if (!room) return null;
  const words = plan.words.map(({ english, chinese, clue, malay }, index) => ({
    id: 'trial-' + index,
    languageCode: language,
    name: goal === 'english' ? english : goal === 'chinese' ? chinese : malay,
    meaning: goal === 'chinese' || (!zh && goal === 'malay') ? english : zh ? chinese : clue,
  }));
  const options = words.slice(0, -1).map((word) => word.id);
  const activities: Activity[] = [{ kind: 'listen', wordId: words[1].id, options }];
  if (plan.speak) activities.push({ kind: 'speak', wordId: words[0].id });
  const pictures = words.slice(1).filter((word) => wordPictureKey(word.name, word.languageCode));
  if (plan.picture && pictures.length >= 2) {
    activities.push({
      kind: 'picture',
      wordId: pictures[pictures.length - 1].id,
      options: pictures.map((word) => word.id),
    });
  }
  if (plan.meaning) activities.push({ kind: 'meaning', wordId: options[options.length - 1], options });
  const letters = Array.from(words[0].name);
  if (plan.spell && goal !== 'chinese' && letters.length <= 12 && /^\p{L}{2,}$/u.test(words[0].name)) {
    activities.push({ kind: 'spell', wordId: words[0].id, letters });
  }
  const writing = words[level === 'beginner' ? 0 : 1];
  if (plan.write) activities.push({ kind: 'write', wordId: writing.id });
  const id = `trial-${goal}-${level}`;
  const lesson = {
    id,
    title: words.map((word) => word.name).join(' · '),
    roomId: room.id,
    words,
    activities,
  };
  const course = { id, subjectId: goal, language, difficultyId: level };
  return { course, lesson, room, recallCount: words.length };
}
