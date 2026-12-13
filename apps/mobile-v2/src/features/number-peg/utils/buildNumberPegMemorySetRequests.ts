import type { MemoryGoalType, MemorySetUpsertRequest } from '@/features/memory-sets';
import { suggestMemoryTitle } from '../../memory-composer/utils/composerParams.ts';
import type { SceneDraft } from './numberPegStudioDraft';
import { MAX_NUMBER_PEGS } from './numberPegMap.ts';

type BuildNumberPegRequestsInput = {
  title: string;
  goalType: MemoryGoalType;
  items: readonly string[];
  scenes: readonly SceneDraft[];
  unlockedPegCount: number;
  memoryFolderId?: string;
  description?: string;
  emoji?: string;
  expectedVersion?: number;
  clientCreateId?: string;
};

/** Split large peg sets to match the learner's unlocked catalogue capacity. */
export function buildNumberPegMemorySetRequests({
  title,
  goalType,
  items,
  scenes,
  unlockedPegCount,
  memoryFolderId,
  description,
  emoji,
  expectedVersion,
  clientCreateId,
}: BuildNumberPegRequestsInput): MemorySetUpsertRequest[] {
  const chunkSize = Math.max(1, Math.min(unlockedPegCount, MAX_NUMBER_PEGS));
  const chunkCount = Math.ceil(items.length / chunkSize);

  return Array.from({ length: chunkCount }, (_, chunkIndex) => {
    const start = chunkIndex * chunkSize;
    const chunkItems = items.slice(start, start + chunkSize);
    const chunkScenes = scenes.slice(start, start + chunkSize);
    const suffix = chunkCount > 1 ? ` · ${chunkIndex + 1}/${chunkCount}` : '';
    const suggestedTitle = title.trim() || suggestMemoryTitle(goalType, [...items]);

    return {
      clientCreateId: clientCreateId ? `${clientCreateId}:${chunkIndex + 1}` : undefined,
      memoryFolderId,
      description,
      emoji,
      expectedVersion,
      title: `${suggestedTitle.slice(0, 200 - suffix.length)}${suffix}`,
      goalType,
      techniqueKey: 'number-peg',
      status: 'ready',
      visibility: 'private',
      items: chunkItems.map((answer, itemIndex) => ({
        position: itemIndex + 1,
        prompt: goalType === 'spelling'
          ? `Spell item ${itemIndex + 1}`
          : `Recall item ${itemIndex + 1}`,
        answer,
      })),
      techniquePlan: {
        schemaVersion: 1,
        palaceBindings: [],
        pegBindings: chunkScenes.map((scene, itemIndex) => ({
          itemPosition: itemIndex + 1,
          pegNumber: itemIndex + 1,
          sceneText: scene.sceneText,
          sceneAssetUrl: scene.sceneAssetUrl,
          sceneRecipe: scene.recipe,
          isCustomScene: scene.recipe.associationSource !== 'suggested',
        })),
      },
    };
  });
}
