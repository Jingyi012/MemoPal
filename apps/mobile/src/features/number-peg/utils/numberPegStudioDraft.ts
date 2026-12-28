import type { MemoryGoalType, PegSceneRecipe } from '@/features/memory-sets';
import { MAX_NUMBER_PEGS } from './numberPegMap.ts';

export type SceneDraftSource = 'ai' | 'curated' | 'manual' | 'mixed' | 'template';

export type SceneDraft = {
  sceneAssetUrl?: string;
  imageStory?: string;
  imageJobId?: string;
  answer: string;
  sceneText: string;
  source?: SceneDraftSource;
  recipe: PegSceneRecipe;
};

export type StudioDraft = {
  schemaVersion: 1;
  kind: 'number-peg-studio';
  savedMemorySetId?: string;
  step: 'items' | 'studio';
  title: string;
  goalType: MemoryGoalType;
  items: string[];
  scenes: SceneDraft[];
  index: number;
};

export function buildNumberPegStudioDraft(
  draft: Omit<StudioDraft, 'schemaVersion' | 'kind'>
): StudioDraft {
  return { schemaVersion: 1, kind: 'number-peg-studio', ...draft };
}

export function parseNumberPegStudioDraft(
  raw: string | null,
  expectedItems?: readonly string[]
): StudioDraft | null {
  if (!raw) return null;

  try {
    const value: unknown = JSON.parse(raw);
    if (!isValidStudioDraft(value)) return null;
    if (
      expectedItems &&
      (value.items.length !== expectedItems.length ||
        value.items.some((item, index) => item !== expectedItems[index]))
    ) {
      return null;
    }
    return value;
  } catch {
    return null;
  }
}

const goalTypes: readonly MemoryGoalType[] = [
  'spelling',
  'ordered-list',
  'facts',
  'names',
  'custom',
];
const actionPresets: readonly PegSceneRecipe['actionPreset'][] = [
  'crash',
  'bounce',
  'wrap',
  'explode',
  'melt',
  'chase',
  'swallow',
  'stretch',
  'spin',
  'launch',
];
const associationSources: readonly PegSceneRecipe['associationSource'][] = [
  'suggested',
  'customized',
  'user-written',
];
const sceneSources: readonly SceneDraftSource[] = ['ai', 'curated', 'manual', 'mixed', 'template'];

export function isValidStudioDraft(value: unknown): value is StudioDraft {
  if (!isRecord(value)) return false;
  if (
    value.schemaVersion !== 1 ||
    value.kind !== 'number-peg-studio' ||
    (value.step !== 'items' && value.step !== 'studio') ||
    typeof value.title !== 'string' ||
    !goalTypes.includes(value.goalType as MemoryGoalType) ||
    !Array.isArray(value.items) ||
    !Array.isArray(value.scenes)
  ) {
    return false;
  }

  const items = value.items;
  const scenes = value.scenes;
  if (
    items.length < 1 ||
    items.length > MAX_NUMBER_PEGS ||
    scenes.length > items.length ||
    !Number.isInteger(value.index) ||
    (value.index as number) < 0 ||
    (value.index as number) >= items.length ||
    (value.savedMemorySetId !== undefined && typeof value.savedMemorySetId !== 'string')
  ) {
    return false;
  }
  if (value.step === 'studio' && scenes.length !== items.length) return false;
  if (
    !items.every((item) => typeof item === 'string' && item.trim().length > 0 && item.length <= 500)
  ) {
    return false;
  }

  return scenes.every((scene, index) => isSceneDraft(scene, items[index]));
}

function isSceneDraft(value: unknown, expectedAnswer: string): value is SceneDraft {
  return (
    isRecord(value) &&
    value.answer === expectedAnswer &&
    typeof value.sceneText === 'string' &&
    value.sceneText.length <= 1000 &&
    isOptionalString(value.sceneAssetUrl) &&
    isOptionalString(value.imageStory) &&
    isOptionalString(value.imageJobId) &&
    (value.source === undefined || sceneSources.includes(value.source as SceneDraftSource)) &&
    isValidRecipe(value.recipe)
  );
}

function isValidRecipe(value: unknown): value is PegSceneRecipe {
  if (!isRecord(value) || !isRecord(value.anchorSnapshot)) return false;
  const snapshot = value.anchorSnapshot;
  return (
    value.schemaVersion === 1 &&
    associationSources.includes(value.associationSource as PegSceneRecipe['associationSource']) &&
    typeof value.caption === 'string' &&
    value.caption.length <= 1000 &&
    actionPresets.includes(value.actionPreset as PegSceneRecipe['actionPreset']) &&
    Array.isArray(value.sensoryBoosters) &&
    value.sensoryBoosters.length <= 1 &&
    value.sensoryBoosters.every((booster) => typeof booster === 'string') &&
    Number.isInteger(snapshot.pegNumber) &&
    (snapshot.pegNumber as number) >= 1 &&
    (snapshot.pegNumber as number) <= MAX_NUMBER_PEGS &&
    typeof snapshot.catalogueVersion === 'string' &&
    snapshot.catalogueVersion.length > 0 &&
    typeof snapshot.keyword === 'string' &&
    snapshot.keyword.length > 0 &&
    typeof snapshot.image === 'string' &&
    snapshot.image.length > 0 &&
    typeof snapshot.description === 'string'
  );
}

function isOptionalString(value: unknown): boolean {
  return value === undefined || typeof value === 'string';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
