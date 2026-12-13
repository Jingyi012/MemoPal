/** Compare input without treating keyboard width, letter case or spaces as mistakes. */
export function normalizeWrittenWord(value: string) {
  return value.normalize('NFKC').replace(/\s+/gu, '').toLocaleLowerCase();
}

export function writingClue(typed: string, expected: string) {
  const input = Array.from(normalizeWrittenWord(typed));
  const target = Array.from(normalizeWrittenWord(expected));
  const index = target.findIndex((letter, i) => input[i] !== letter);
  if (index >= 0) return { position: index + 1, letter: target[index] };
  return input.length > target.length ? { position: target.length + 1, letter: '' } : undefined;
}
