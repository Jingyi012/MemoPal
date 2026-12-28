export interface LevelProgressMetrics {
  isMaxLevel: boolean;
  levelWindowXp: number;
  progress: number;
}

export function getLevelProgressMetrics(
  xpInCurrentLevel: number,
  xpToNextLevel: number
): LevelProgressMetrics {
  const clampedXpInCurrentLevel = Math.max(0, xpInCurrentLevel);
  const clampedXpToNextLevel = Math.max(0, xpToNextLevel);
  const levelWindowXp = Math.max(0, clampedXpInCurrentLevel + clampedXpToNextLevel);
  const isMaxLevel = clampedXpToNextLevel <= 0;
  const progress =
    isMaxLevel || levelWindowXp <= 0
      ? 100
      : Math.max(0, Math.min(100, Math.round((clampedXpInCurrentLevel / levelWindowXp) * 100)));

  return {
    isMaxLevel,
    levelWindowXp,
    progress,
  };
}

export function xpProgress(totalXp: number, xpPerLevel: number) {
  if (!Number.isSafeInteger(xpPerLevel) || xpPerLevel <= 0 || !Number.isFinite(totalXp)) return null;
  const xp = Math.max(0, Math.trunc(totalXp));
  const earned = xp % xpPerLevel;
  return { currentLevel: Math.floor(xp / xpPerLevel) + 1, earned, remaining: xpPerLevel - earned,
    ...getLevelProgressMetrics(earned, xpPerLevel - earned) };
}
