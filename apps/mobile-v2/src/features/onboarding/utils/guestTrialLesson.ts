import type { Activity, GuestStarterCatalog } from '../types/guestStarter.types';
import { findGuestStarter, type GuestStarter, type guestGoals } from './guestStarter.ts';

export type TrialGoal = typeof guestGoals[number]['id'];
export type TrialLevel = keyof typeof vocabulary;

// The trial borrows a verified room, never the published course's assessment or word order.
// English, Mandarin, Malay, and a short clue for English speakers studying English.
const vocabulary = {
  beginner: [
    ['cat', '猫', 'kucing', 'A pet that meows'],
    ['fish', '鱼', 'ikan', 'An animal with fins'],
    ['egg', '蛋', 'telur', 'A hen lays one'],
  ],
  some: [
    ['turtle', '乌龟', 'penyu', 'A reptile with a shell'],
    ['bicycle', '自行车', 'basikal', 'Two wheels and pedals'],
    ['umbrella', '伞', 'payung', 'Hold it over your head in the rain'],
    ['carrot', '胡萝卜', 'lobak merah', 'An orange root vegetable'],
  ],
  confident: [
    ['compass', '指南针', 'kompas', 'Its needle points north'],
    ['microscope', '显微镜', 'mikroskop', 'It makes tiny cells visible'],
    ['helicopter', '直升机', 'helikopter', 'An aircraft with spinning blades'],
    ['telescope', '望远镜', 'teleskop', 'Look through it to see distant stars'],
    ['volcano', '火山', 'gunung berapi', 'A mountain that can erupt'],
  ],
} as const;

export function guestTrialLesson(catalog: GuestStarterCatalog, goal: TrialGoal, level: TrialLevel, zh: boolean): GuestStarter | null {
  const base = findGuestStarter(catalog, goal, level);
  const entries = vocabulary[level];
  if (!base || base.room.spots.length < entries.length) return null;
  const words = entries.map(([en, cn, ms, clue]) => ({
    id: 'trial-' + en, languageCode: base.course.language,
    name: goal === 'english' ? en : goal === 'chinese' ? cn : ms,
    meaning: goal === 'chinese' || (!zh && goal === 'malay') ? en : zh ? cn : clue,
  }));
  const count = words.length - 1;
  const options = words.slice(0, count).map(word => word.id);
  const activities: Activity[] = [
    { kind: 'listen', wordId: words[1].id, options },
    { kind: 'speak', wordId: words[0].id },
    { kind: 'picture', wordId: words[count].id, options: words.slice(1).map(word => word.id) },
  ];
  if (level === 'confident') activities.push({ kind: 'meaning', wordId: words[3].id, options });
  if (goal !== 'chinese') activities.push({ kind: 'spell', wordId: words[0].id, letters: Array.from(words[0].name) });
  const writing = words[level === 'beginner' ? 0 : 1];
  activities.push({ kind: 'write', wordId: writing.id });
  const id = `trial-${goal}-${level}`;
  const lesson = { id, title: words.slice(0, 2).map(word => word.name).join(' · '), roomId: base.room.id, words, activities };
  const course = { ...base.course, id, difficultyId: level, units: [{ lessons: [lesson] }] };
  return { course, lesson, room: base.room, recallCount: words.length };
}
