import type { MemorySet } from '@/features/memory-sets/types/memorySet.types';
import type { PalaceLocus } from '../types/palaceScene.types';

export function roomWordPlacements(loci: PalaceLocus[], memory?: MemorySet) {
  const bindings = memory?.techniquePlan?.palaceBindings ?? [];
  const items = (memory?.items ?? []).slice().sort((a, b) => a.position - b.position);
  return items.flatMap(item => {
    const binding = bindings.find(entry => entry.memoryItemId === item.id);
    const locus = loci.find(entry => entry.id === binding?.locusId);
    return binding && locus ? [{ locus, item, binding }] : [];
  });
}
