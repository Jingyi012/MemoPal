import type { AiCreditEntry } from '../api/aiCredits.api';

type HistoryRow = AiCreditEntry & { count: number };

// Only combine identical badge rewards. Purchases, spending and refunds stay itemized.
export function creditHistory(entries: AiCreditEntry[]) {
  const rows = new Map<string, HistoryRow>();
  const seen = new Set<string>();
  for (const entry of entries) {
    if (seen.has(entry.id) || !entry.amount || ['reserve', 'release'].includes(entry.kind)) continue;
    seen.add(entry.id);
    const key = entry.kind === 'achievement' && entry.amount > 0
      ? `badge-${new Date(entry.createdAt).toDateString()}-${entry.amount}`
      : entry.id;
    const row = rows.get(key);
    if (row) {
      row.amount += entry.amount;
      row.count++;
    } else rows.set(key, { ...entry, count: 1 });
  }
  return [...rows.values()];
}
