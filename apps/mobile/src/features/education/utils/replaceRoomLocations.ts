import type { MemorySet } from '@/features/memory-sets/types/memorySet.types';
import type { PalaceScene } from '@/features/palace-scenes/types/palaceScene.types';
import { repairMemoryRequest } from './repairMemoryRequest';

export function replaceRoomLocations(memory: MemorySet, scene: PalaceScene, selections: Record<string, string>) {
  const request = repairMemoryRequest(memory, {}, '');
  const plan = request?.techniquePlan;
  if (!plan || memory.techniqueKey !== 'palace' || plan.pegBindings.length) return null;
  const available = new Set(scene.loci.map(locus => locus.id));
  const used = new Set<string>();
  for (const binding of plan.palaceBindings) {
    const locusId = selections[binding.itemPosition] ?? (plan.palaceSceneId === scene.id ? binding.locusId : '');
    if (!available.has(locusId) || used.has(locusId)) return null;
    used.add(locusId);
    binding.locusId = locusId;
  }
  plan.palaceSceneId = scene.id;
  return request;
}
