import type { MemorySet } from '@/features/memory-sets/types/memorySet.types';

export function roomMemorySelection(sceneId: string, selectedId: string, linked: MemorySet[], detail: MemorySet | undefined, pending: boolean, editingMemory?: MemorySet) {
  if (editingMemory) return { memory: editingMemory, state: 'ready' as const };
  if (!selectedId) return { memory: linked[0], state: 'ready' as const };
  const memory = detail
    ? detail.techniqueKey === 'palace' && detail.techniquePlan?.palaceSceneId === sceneId && detail.status !== 'archived' ? detail : undefined
    : linked.find(item => item.id === selectedId);
  return { memory, state: memory ? 'ready' as const : pending ? 'loading' as const : 'unavailable' as const };
}

// A deep link can point outside the loaded pages. Keep that set reachable
// while switching, even when later pages contain the same ID.
export function roomWordSets(linked: MemorySet[], initial?: MemorySet) {
  const byId = new Map(linked.map(item => [item.id, item]));
  return initial && !byId.has(initial.id) ? [initial, ...byId.values()] : [...byId.values()];
}
