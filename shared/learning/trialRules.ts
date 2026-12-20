export const trialLevels = ['beginner', 'some', 'confident'] as const;
export type TrialLevel = (typeof trialLevels)[number];
export type TrialWord = { english: string; chinese: string; malay: string; clue: string };
export type TrialPlan = {
  words: TrialWord[];
  speak: boolean;
  picture: boolean;
  meaning: boolean;
  spell: boolean;
  write: boolean;
};
export type TrialRules = Record<TrialLevel, TrialPlan>;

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

function levelDefaults(level: TrialLevel): TrialPlan {
  return {
    words: vocabulary[level].map(([english, chinese, malay, clue]) => ({ english, chinese, malay, clue })),
    speak: true,
    picture: true,
    meaning: level === 'confident',
    spell: true,
    write: true,
  };
}

export const defaultTrialRules: TrialRules = {
  beginner: levelDefaults('beginner'),
  some: levelDefaults('some'),
  confident: levelDefaults('confident'),
};

export const trialFields = ['english', 'chinese', 'malay', 'clue'] as const;
export const trialSteps = ['speak', 'picture', 'meaning', 'spell', 'write'] as const;

export function isTrialPlan(value: unknown): value is TrialPlan {
  const plan = value as Partial<TrialPlan> | null;
  const words = plan?.words;
  if (!plan || !Array.isArray(words) || words.length < 3 || words.length > 5) return false;
  if (!trialSteps.every((step) => typeof plan[step] === 'boolean')) return false;
  for (const field of trialFields) {
    const entries = words.map((word) => word?.[field]);
    if (
      !entries.every(
        (text) =>
          typeof text === 'string' &&
          text &&
          text.trim() === text &&
          text.length <= (field === 'clue' ? 100 : 32) &&
          !/\p{Cc}/u.test(text),
      )
    )
      return false;
    if (new Set(entries.map((text) => text.toLowerCase())).size !== words.length) return false;
  }
  return words.every((word) => word.english.toLowerCase() !== word.clue.toLowerCase());
}

export function isTrialRules(value: unknown): value is TrialRules {
  return trialLevels.every((level) => isTrialPlan((value as Partial<TrialRules> | null)?.[level]));
}
