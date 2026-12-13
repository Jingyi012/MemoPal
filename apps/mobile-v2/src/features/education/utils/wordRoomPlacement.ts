import type { PalaceLocus } from '../../palace-scenes/types/palaceScene.types';

/** An unavailable explicit choice must never silently become a different room. */
export function selectedWordRoom<T extends { id: string }>(rooms: readonly T[], selectedId?: string) {
  return selectedId ? rooms.find(room => room.id === selectedId) : rooms[0];
}

/** Capture only the data that existing placements depend on; never log this value. */
export function wordRoomRevision(scene: { id: string; version: number }, items: readonly {
  id: string; position: number; primary: string; secondary?: string | null;
}[]) {
  return JSON.stringify([scene.id, scene.version, items.map(item => [item.id, item.position, item.primary, item.secondary ?? null])]);
}

export function hasValidWordRoomPrefix(items: readonly { id: string }[], placements: Readonly<Record<string, string>>, loci: readonly { id: string }[]) {
  const placedIds = Object.keys(placements);
  const locusIds = new Set(loci.map(locus => locus.id));
  return placedIds.length <= items.length && items.slice(0, placedIds.length).every(item => !!placements[item.id] && locusIds.has(placements[item.id]));
}

/** Resolve selections in word order, rejecting stale or repeated landmarks. */
export function resolveWordRoomLoci(
  wordIds: readonly string[],
  placements: Readonly<Record<string, string>>,
  loci: readonly PalaceLocus[],
): PalaceLocus[] | undefined {
  const byId = new Map(loci.map(locus => [locus.id, locus]));
  const used = new Set<string>();
  const result: PalaceLocus[] = [];
  for (const wordId of wordIds) {
    const locusId = placements[wordId];
    const locus = byId.get(locusId);
    if (!locus || used.has(locusId)) return undefined;
    used.add(locusId);
    result.push(locus);
  }
  return result;
}

/** Only reuse a room when every saved word still has its original position and a valid landmark. */
export function restoreCourseRoom(
  items: readonly { id: string; primary: string }[],
  room: { id: string; spots: readonly { id: string }[] },
  memory: {
    items: readonly { id: string; position: number; answer: string }[];
    techniquePlan?: { palaceSceneId?: string | null; palaceBindings?: readonly {
      memoryItemId: string; locusId: string; associationText: string;
    }[] | null } | null;
  },
) {
  if (room.id !== memory.techniquePlan?.palaceSceneId || items.length !== memory.items.length) return;
  const placements: Record<string, string> = {};
  const associations: Record<string, string> = {};
  for (const [index, item] of items.entries()) {
    const saved = memory.items.find(row => row.position === index + 1);
    if (!saved || saved.answer !== item.primary) return;
    const binding = memory.techniquePlan.palaceBindings?.find(row => row.memoryItemId === saved.id);
    if (!binding) return;
    placements[item.id] = binding.locusId;
    associations[item.id] = binding.associationText;
  }
  if (!hasValidWordRoomPrefix(items, placements, room.spots)) return;
  return { placements, associations };
}
