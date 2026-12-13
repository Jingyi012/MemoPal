import type { MemorySet, MemorySetUpsertRequest } from '@/features/memory-sets/types/memorySet.types';
import type { PalaceScene, PalaceSceneUpsertRequest } from '../types/palaceScene.types';

export function roomRequest(scene: PalaceScene, name: string, clientCreateId: string): PalaceSceneUpsertRequest {
  // The built-in starter is displayed at 3:2, cropping the 4:3 image vertically.
  // A copied custom room uses the full 4:3 canvas, so move its markers back into
  // the corresponding positions in the full image. Existing rooms are untouched.
  const visibleHeight = scene.id === 'palace-guest-living-room' ? (4 / 3) / (3 / 2) : 1;
  return {
    clientCreateId, name: name.trim(), description: scene.description, imageUrl: scene.imageUrl,
    status: 'published', isPremium: false,
    loci: scene.loci.map(({ position, name, description, nameEn, nameZh, descriptionEn, descriptionZh, xPercent, yPercent, radiusPercent }) => ({
      position, name, description: description ?? undefined, nameEn: nameEn ?? undefined, nameZh: nameZh ?? undefined,
      descriptionEn: descriptionEn ?? undefined, descriptionZh: descriptionZh ?? undefined, xPercent,
      yPercent: (100 * (1 - visibleHeight) / 2) + yPercent * visibleHeight, radiusPercent,
    })),
  };
}

export function associationRequest(memory: MemorySet, bindingId: string, association: string): MemorySetUpsertRequest {
  const plan = memory.techniquePlan;
  if (!plan || memory.techniqueKey !== 'palace' || !plan.palaceBindings.some(binding => binding.id === bindingId)) {
    throw new Error('This Palace association is unavailable.');
  }
  const positions = new Map(memory.items.map(item => [item.id, item.position]));
  return {
    expectedVersion: memory.version, title: memory.title, description: memory.description, emoji: memory.emoji,
    memoryFolderId: memory.memoryFolderId, goalType: memory.goalType, status: memory.status, visibility: memory.visibility,
    techniqueKey: 'palace', items: memory.items.map(({ position, prompt, answer, hint, pronunciationAudioUrl }) => ({
      position, prompt, answer, hint, pronunciationAudioUrl,
    })),
    techniquePlan: {
      schemaVersion: plan.schemaVersion, palaceSceneId: plan.palaceSceneId, pegBindings: [],
      palaceBindings: plan.palaceBindings.map(binding => {
        const itemPosition = positions.get(binding.memoryItemId);
        if (itemPosition === undefined) throw new Error('A Palace association is missing its memory item.');
        return { itemPosition, locusId: binding.locusId,
          associationText: binding.id === bindingId ? association.trim() : binding.associationText,
          isCustomScene: binding.isCustomScene, sceneAssetUrl: binding.sceneAssetUrl,
        };
      }),
    },
  };
}
