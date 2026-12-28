/** A shared template becomes a personal destination once it contains the learner's memories. */
export function roomGalleryGroups<T extends { scene: { isTemplate: boolean }; summary?: { memoryCount: number } }>(cards: readonly T[]) {
  const yours: T[] = [];
  const templates: T[] = [];
  for (const card of cards) {
    (card.scene.isTemplate && !card.summary?.memoryCount ? templates : yours).push(card);
  }
  return { yours, templates };
}
