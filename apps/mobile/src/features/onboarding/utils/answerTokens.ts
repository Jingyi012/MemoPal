/** Render each word as a separate native run. The parent button keeps the original accessible label. */
export function answerTokens(label: string): string[] {
  return label.trim().split(/\s+/u).filter(Boolean);
}

export function distinctPictureChoices<T extends { id: string; name: string }>(
  choices: T[], words: T[], answer: T, key: (item: T) => string | null | undefined,
) {
  const target = key(answer);
  if (!target) return choices;
  const labels = new Set([answer.name.normalize('NFKC').trim().toLowerCase()]);
  const pool = [...choices, ...words].filter(item => {
    const label = item.name.normalize('NFKC').trim().toLowerCase();
    if (!label || labels.has(label) || key(item) === target) return false;
    labels.add(label);
    return true;
  }).slice(0, choices.length - 1);
  if (!pool.length) return choices;
  pool.splice(choices.findIndex(item => item.id === answer.id), 0, answer);
  return pool;
}
