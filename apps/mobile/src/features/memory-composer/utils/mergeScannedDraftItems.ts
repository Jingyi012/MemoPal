/** Preserve existing draft entries exactly; only new OCR results are deduplicated. */
export function mergeScannedDraftItems(existing: readonly string[], scanned: readonly string[]): string[] {
  const result = [...existing];
  const key = (item: string) => item.trim().normalize('NFKC').toLocaleLowerCase();
  const seen = new Set(existing.map(key).filter(Boolean));
  for (const item of scanned) {
    const value = item.trim();
    const normalized = key(value);
    if (!normalized || seen.has(normalized)) continue;
    result.push(value);
    seen.add(normalized);
  }
  return result;
}
