export function parseMemoWordImport(source: string): { text: string; meaning: string | null }[] {
  return splitImportRecords(source.replace(/^\uFEFF/, '')).filter((line) => line.trim()).map((line) => {
    const tab = line.indexOf('\t');
    const quotedWord = /^(\s*"(?:[^"]|"")*"[ ]*)(?:([,\t])|$)/u.exec(line);
    const index = quotedWord ? (quotedWord[2] ? quotedWord[1].length : -1) : tab >= 0 ? tab : line.indexOf(',');
    const clean = (field: string) => {
      const value = field.trim();
      return (value.startsWith('"') && value.endsWith('"') && value.length > 1
        ? value.slice(1, -1).replace(/""/g, '"') : value).normalize('NFC').trim();
    };
    return { text: clean(index < 0 ? line : line.slice(0, index)), meaning: index < 0 ? null : clean(line.slice(index + 1)) || null };
  });
}

// A quoted CSV field may contain line breaks. Quotes in an unquoted word are
// literal, and an unfinished quoted field falls back to line-by-line parsing.
function splitImportRecords(source: string): string[] {
  const records: string[] = [];
  let start = 0;
  let quoted = false;
  let fieldStart = true;
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') i += 1;
      else if (char === '"') quoted = false;
    } else if (char === '"' && fieldStart) {
      quoted = true;
      fieldStart = false;
    } else if (char === '\n') {
      records.push(source.slice(start, i).replace(/\r$/u, ''));
      start = i + 1;
      fieldStart = true;
    } else if (char === ',' || char === '\t') {
      fieldStart = true;
    } else if (char !== ' ' && char !== '\r') {
      fieldStart = false;
    }
  }
  if (quoted) return source.split(/\r?\n/u);
  records.push(source.slice(start));
  return records;
}

export function appendScannedWords(source: string, items: readonly string[]): string {
  const scanned = items.map((item) => `"${item.replace(/"/g, '""')}"`).join('\n');
  if (!scanned) return source;
  return source.trim() ? `${source.replace(/\s+$/u, '')}\n${scanned}` : scanned;
}

export function serializeMemoWordEntries(entries: readonly { text: string; meaning: string | null }[]): string {
  const quote = (value: string) => `"${value.replace(/"/g, '""')}"`;
  return entries.map(({ text, meaning }) => `${quote(text)}${meaning ? `,${quote(meaning)}` : ''}`).join('\n');
}

export function scannedListPreparationDecision(input: {
  requested: boolean; editing: boolean; valid: boolean; recoveryReady: boolean; hasRecovery: boolean;
  recoveryError: boolean; hasResult: boolean; estimatePending: boolean;
  estimate?: { available: boolean; maxCredits: number; availableCredits: number };
}): 'wait' | 'start' | 'skip' {
  if (!input.requested || !input.editing || !input.recoveryReady || !input.valid) return 'wait';
  if (input.hasRecovery || input.recoveryError || input.hasResult) return 'skip';
  if (input.estimatePending) return 'wait';
  return input.estimate?.available && input.estimate.maxCredits <= input.estimate.availableCredits ? 'start' : 'skip';
}
