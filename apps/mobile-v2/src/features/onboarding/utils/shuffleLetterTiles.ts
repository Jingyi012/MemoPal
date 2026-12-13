/** Shuffle when a spelling game opens, keeping repeated letters as separate tiles. */
export function shuffleLetterTiles(letters: readonly string[], answer: string, random: () => number = Math.random): string[] {
  const original = Array.from(answer.replace(/\s/gu, ''));
  const key = (value: readonly string[]) => value.join('').toLocaleLowerCase();
  const solved = key(original);
  const reversed = key([...original].reverse());
  let alternative: string[] | undefined;
  for (let attempt = 0; attempt < 12; attempt++) {
    const tiles = [...letters];
    for (let index = tiles.length - 1; index > 0; index--) {
      const target = Math.floor(random() * (index + 1));
      [tiles[index], tiles[target]] = [tiles[target], tiles[index]];
    }
    const shuffled = key(tiles);
    if (shuffled !== solved && shuffled !== reversed) return tiles;
    if (shuffled !== solved) alternative = tiles;
  }
  // Short words may have no valid arrangement other than the reverse.
  for (let first = 0; first < letters.length; first++) {
    for (let second = first + 1; second < letters.length; second++) {
      const tiles = [...letters];
      [tiles[first], tiles[second]] = [tiles[second], tiles[first]];
      const shuffled = key(tiles);
      if (shuffled !== solved && shuffled !== reversed) return tiles;
      if (shuffled !== solved) alternative = tiles;
    }
  }
  return alternative ?? [...letters];
}
