import type { MemoryGoalType, MemorySetUpsertRequest } from '@/features/memory-sets';
import type { PalaceLocus } from '../types/palaceScene.types';
import { getAssociationText } from './palaceAuthoring.ts';

type PalaceMemorySetRequestInput = {
  clientCreateId?: string;
  memoryFolderId?: string;
  description?: string;
  emoji?: string;
  expectedVersion?: number;
  title: string;
  goalType: MemoryGoalType;
  sceneId: string;
  items: readonly { answer: string; hint?: string | null }[];
  loci: readonly PalaceLocus[];
  associations: readonly string[];
};

/** Maps authored Palace content to the existing Memory Sets API contract. */
export function buildPalaceMemorySetRequest({
  clientCreateId,
  memoryFolderId,
  description,
  emoji,
  expectedVersion,
  title,
  goalType,
  sceneId,
  items,
  loci,
  associations,
}: PalaceMemorySetRequestInput): MemorySetUpsertRequest {
  return {
    clientCreateId,
    memoryFolderId,
    description,
    emoji,
    expectedVersion,
    title,
    goalType,
    techniqueKey: 'palace',
    status: 'ready',
    visibility: 'private',
    items: items.map((item, index) => ({
      position: index + 1,
      prompt: `Recall locus ${index + 1}`,
      answer: item.answer,
      hint: item.hint,
    })),
    techniquePlan: {
      schemaVersion: 1,
      palaceSceneId: sceneId,
      pegBindings: [],
      palaceBindings: items.map((item, index) => ({
        itemPosition: index + 1,
        locusId: loci[index].id,
        associationText: getAssociationText(associations, index, item.answer, loci[index]),
        isCustomScene: true,
      })),
    },
  };
}
