import type { LeaderboardEntry } from '../types/leaderboard.types';

/** The API can return only a window of results. Keep ties and include the learner once. */
export function rankedEntries(entries: readonly LeaderboardEntry[], rank: number | null, points: number) {
  const rows = [...entries];
  if (rank != null && !rows.some(entry => entry.isCurrentUser)) {
    rows.push({ rank, alias: '', score: points, isCurrentUser: true });
  }
  return rows.sort((a, b) => a.rank - b.rank || Number(b.isCurrentUser) - Number(a.isCurrentUser));
}
