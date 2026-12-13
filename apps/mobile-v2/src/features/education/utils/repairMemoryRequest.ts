import type { MemorySet, MemorySetUpsertRequest } from '@/features/memory-sets/types/memorySet.types';

/** Preserve positions and bindings so existing item IDs and review records survive. */
export function repairMemoryRequest(memory: MemorySet, answers: Record<string, string>, lines: string): MemorySetUpsertRequest | null {
  const original = [...memory.items].sort((a, b) => a.position - b.position);
  const added = original.length ? [] : lines.split(/\r?\n/).map(value => value.trim()).filter(Boolean);
  if (added.length > 100 || (!original.length && !added.length)) return null;
  const items = original.length ? original.map(item => ({ position: item.position, prompt: item.prompt,
    answer: item.answer?.trim() ? item.answer : (answers[item.id] ?? '').trim(), hint: item.hint,
    pronunciationAudioUrl: item.pronunciationAudioUrl })) : added.map((answer, index) => ({ position: index + 1, prompt: answer, answer }));
  if (items.some(item => !item.answer?.trim() || item.answer.length > 500)) return null;
  const position = new Map(original.map(item => [item.id, item.position]));
  const plan = memory.techniquePlan;
  if (plan && [...plan.pegBindings, ...plan.palaceBindings].some(binding => !position.has(binding.memoryItemId))) return null;
  return { memoryFolderId: memory.memoryFolderId, title: memory.title, description: memory.description, emoji: memory.emoji,
    goalType: memory.goalType, techniqueKey: memory.techniqueKey, status: memory.status, visibility: memory.visibility,
    expectedVersion: memory.version, items, techniquePlan: plan ? { schemaVersion: plan.schemaVersion, palaceSceneId: plan.palaceSceneId,
      pegBindings: plan.pegBindings.map(binding => ({ itemPosition: position.get(binding.memoryItemId)!, pegNumber: binding.pegNumber,
        sceneText: binding.sceneText, sceneRecipe: binding.sceneRecipe, isCustomScene: binding.isCustomScene, sceneAssetUrl: binding.sceneAssetUrl })),
      palaceBindings: plan.palaceBindings.map(binding => ({ itemPosition: position.get(binding.memoryItemId)!, locusId: binding.locusId,
        associationText: binding.associationText, isCustomScene: binding.isCustomScene, sceneAssetUrl: binding.sceneAssetUrl })) } : null };
}
