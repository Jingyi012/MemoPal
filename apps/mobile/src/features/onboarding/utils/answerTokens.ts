/** Render each word as a separate native run. The parent button keeps the original accessible label. */
export function answerTokens(label: string): string[] {
  return label.trim().split(/\s+/u).filter(Boolean);
}
