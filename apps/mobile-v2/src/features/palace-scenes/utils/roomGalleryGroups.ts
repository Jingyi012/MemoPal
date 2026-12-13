/** A shared template becomes a personal destination once it contains the learner's memories. */
export function roomGalleryGroups<T extends { scene: { isTemplate: boolean }; summary?: { memoryCount: number } }>(cards: readonly T[]) {
  const yours: T[] = [];
  const templates: T[] = [];
  for (const card of cards) {
    (card.scene.isTemplate && !card.summary?.memoryCount ? templates : yours).push(card);
  }
  return { yours, templates };
}

// Keep every template available in the expanded gallery, even if its localized name is shared.
export function suggestedRooms<T>(groups: { yours: T[]; templates: T[] }, name: (card: T) => string) {
  const key = (card: T) => name(card).trim().toLocaleLowerCase();
  const seen = new Set(groups.yours.map(key));
  return groups.templates.filter(card => {
    const label = key(card);
    if (seen.has(label)) return false;
    seen.add(label);
    return true;
  }).slice(0, 4);
}
