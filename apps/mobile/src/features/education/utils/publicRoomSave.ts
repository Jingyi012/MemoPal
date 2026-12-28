import type { GuestStarterSave } from '../../onboarding/utils/guestStarterSave';
import type { PalaceScene } from '../../palace-scenes/types/palaceScene.types';
import { restoreCourseRoom } from './wordRoomPlacement.ts';
import type { MemorySet } from '../../memory-sets/types/memorySet.types';
import type { MemoryCourseSource } from '../types/memoryCourseSource.types';
import { resolveClientCreateIdentity, type ClientCreateIdentity } from '../../memory-sets/utils/clientCreateIdentity.ts';

/** Save the identity before creating a room memory so a lost response can be retried. */
export async function savePublicRoomWithIdentity<T>(fingerprint: string, createId: () => string,
  store: { read: () => Promise<ClientCreateIdentity | null>; write: (value: ClientCreateIdentity) => Promise<void> },
  isCurrent: () => boolean, submit: (identity: ClientCreateIdentity) => Promise<T>): Promise<T> {
  const identity = resolveClientCreateIdentity(await store.read(), fingerprint, createId);
  await store.write(identity);
  if (!isCurrent()) throw new Error('Reopen the lesson to save your memory.');
  return submit(identity);
}

// Reuse the same word/landmark validation as the review screen. Hints and
// association text are editable, so neither identifies a saved layout.
export function matchesRoomPlacement(memory: MemorySet, scene: PalaceScene, input: GuestStarterSave) {
  const restored = savedPublicPlacement(input.starter, scene, memory);
  return !!restored && input.starter.lesson.words.every(word =>
    restored.placements[word.id] === input.placements[word.id]);
}

export function courseRoomGroups(sources: readonly MemoryCourseSource[]) {
  const groups = new Map<string, MemoryCourseSource[]>();
  const seen = new Set<string>();
  for (const source of sources) {
    if (seen.has(source.memorySetId)) continue;
    seen.add(source.memorySetId);
    const key = source.palaceSceneId ? JSON.stringify([source.palaceSceneId]) : source.memorySetId;
    const group = groups.get(key) ?? [];
    group.push(source);
    groups.set(key, group);
  }
  return [...groups.values()];
}

// Course spot ids and saved palace locus ids use different namespaces.
export function savedPublicPlacement(starter: GuestStarterSave['starter'], scene: PalaceScene, memory: MemorySet) {
  if (scene.id !== starter.room.palaceSceneId || memory.status === 'archived' ||
      !starter.lesson.words.length || memory.techniquePlan?.palaceBindings?.length !== starter.lesson.words.length) return;
  const words = starter.lesson.words.map(word => ({ id: word.id, primary: word.name }));
  const saved = restoreCourseRoom(words, { id: scene.id, spots: scene.loci }, memory);
  if (!saved) return;
  const placements: Record<string, string> = {};
  const stories = new Map<string, string>();
  for (const word of words) {
    const locus = scene.loci.find(item => item.id === saved.placements[word.id]);
    if (!locus) return;
    const matches = starter.room.spots.filter(spot => spot.name === locus.name &&
      Math.abs(locus.xPercent - spot.x * 100) <= 0.0051 && Math.abs(locus.yPercent - spot.y * 100) <= 0.0051);
    if (matches.length !== 1 || stories.has(matches[0].id)) return;
    placements[word.id] = matches[0].id;
    stories.set(matches[0].id, saved.associations[word.id]);
  }
  const spots = starter.room.spots.map(spot => ({ ...spot, story: stories.get(spot.id) ?? spot.story }));
  return { placements, starter: { ...starter, room: { ...starter.room, spots } } };
}
