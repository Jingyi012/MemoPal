import { UNLIMITED_ROOMS } from '@/core/settings/roomLimits';
import { FeatureLimits, userStatsApi } from '@/features/gamification/shared/api/userStats';

export const DEFAULT_FREE_LIMITS: FeatureLimits = {
  isPremium: false,
  customPalaces: 5,
  customLessonsPerPalace: 5,
  customLocationsPerPalace: 15,
  customWordsPerLesson: 25,
};

export const DEFAULT_PREMIUM_LIMITS: FeatureLimits = {
  isPremium: true,
  customPalaces: UNLIMITED_ROOMS,
  customLessonsPerPalace: 50,
  customLocationsPerPalace: 100,
  customWordsPerLesson: 200,
};

export function getFeatureLimitsFallback(isPremium: boolean): FeatureLimits {
  return isPremium ? DEFAULT_PREMIUM_LIMITS : DEFAULT_FREE_LIMITS;
}

export async function getFeatureLimits(): Promise<FeatureLimits> {
  return userStatsApi.getFeatureLimits();
}
