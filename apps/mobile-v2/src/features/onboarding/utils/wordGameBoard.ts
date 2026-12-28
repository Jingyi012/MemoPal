// Only shuffle the rendered choices. Grading and resume use the authored option IDs.
export function shuffledChoices<T>(values: readonly T[], random = Math.random): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Slots hold tile IDs, so two identical letters are still independently removable.
export function placeTile(slots: readonly number[], tile: number): number[] {
  const slot = slots.indexOf(-1);
  if (slot < 0 || slots.includes(tile) || tile < 0 || tile >= slots.length) return [...slots];
  return slots.map((current, index) => index === slot ? tile : current);
}

export function clearSlot(slots: readonly number[], slot: number): number[] {
  return slots.map((tile, index) => index === slot ? -1 : tile);
}

/** Preserve tile identity, including duplicate letters, when retrying a spelling. */
export function spellingRetrySlots(slots: readonly number[], letters: readonly string[], word: string) {
  const target = Array.from(word.replace(/\s/gu, ''));
  if (target.length !== slots.length) return slots.map(() => -1);
  return slots.map((tile, i) => letters[tile]?.toLocaleLowerCase() === target[i].toLocaleLowerCase() ? tile : -1);
}

export type TileRect = { x: number; y: number; width: number; height: number };

export function dropTile(slots: readonly number[], tile: number, boxes: readonly TileRect[], x: number, y: number) {
  const slot = boxes.findIndex(b => b && x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height);
  if (slot < 0 || slot >= slots.length || slots.includes(tile) || tile < 0 || tile >= slots.length) return [...slots];
  // Replacing a tile automatically returns the displaced ID to the bank.
  return slots.map((id, index) => index === slot ? tile : id);
}
