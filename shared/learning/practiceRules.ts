// The API owns saved values. Both clients use this fallback when no rules exist yet.
export type PracticeRules = Readonly<{
  listeningLimit: number;
  speakingLimit: number;
  listeningChoices: number;
  matchingChoices: number;
  initialSpellingWords: number;
  dictationsBetweenTiles: number;
  includePicture: boolean;
  includeMeaning: boolean;
}>;

export const defaultPracticeRules: PracticeRules = {
  listeningLimit: 5,
  speakingLimit: 3,
  listeningChoices: 4,
  matchingChoices: 3,
  initialSpellingWords: 2,
  dictationsBetweenTiles: 1,
  includePicture: true,
  includeMeaning: true,
};

export function isPracticeRules(value: unknown): value is PracticeRules {
  if (!value || typeof value !== 'object') return false;
  const rules = value as Record<string, unknown>;
  const within = (n: unknown, min: number, max: number) =>
    typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max;
  return (
    within(rules.listeningLimit, 1, 10) &&
    within(rules.speakingLimit, 1, 10) &&
    within(rules.listeningChoices, 2, 4) &&
    within(rules.matchingChoices, 2, 4) &&
    within(rules.initialSpellingWords, 1, 2) &&
    within(rules.dictationsBetweenTiles, 1, 4) &&
    typeof rules.includePicture === 'boolean' &&
    typeof rules.includeMeaning === 'boolean'
  );
}

// Each linked word receives one writing activity. A two-word lesson always teaches both skills.
export function writingPlan(spellable: readonly boolean[], rules: PracticeRules): ('spell' | 'write')[] {
  const warmup = spellable.length === 2 ? 1 : rules.initialSpellingWords;
  let tiles = 0;
  let dictations = 0;
  return spellable.map((canSpell) => {
    if (canSpell && (tiles < warmup || dictations >= rules.dictationsBetweenTiles)) {
      tiles++;
      dictations = 0;
      return 'spell';
    }
    dictations++;
    return 'write';
  });
}
