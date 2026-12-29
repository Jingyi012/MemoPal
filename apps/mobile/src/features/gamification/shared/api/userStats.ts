import api from '@/core/api/apiClient';
import { GeneralResponse } from '@/core/types/general';

export interface UserStats {
  lessonsCompleted: number;
  wordsLearned: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate?: string;
  updatedAt?: string;
}

export interface FeatureLimits {
  roomAllowance?: { used: number; freeRooms: number; premiumRooms: number; freeLandmarks: number; premiumLandmarks: number };
  courseRules?: { multiLessonPremiumOnly: boolean; wordPhotosPremiumOnly: boolean; customCoverPremiumOnly: boolean };
  multiLessonLocked?: boolean;
  wordPhotosLocked?: boolean;
  customCoverLocked?: boolean;
  isPremium: boolean;
  customPalaces: number;
  customLessonsPerPalace: number;
  customLocationsPerPalace: number;
  customWordsPerLesson: number;
}

/**
 * API calls for user stats - organized by entity
 */
export const userStatsApi = {
  /**
   * Get user statistics
   */
  async getStats(): Promise<UserStats> {
    const response = await api.get<GeneralResponse<UserStats>>(`/users/stats`);
    if (!response.data.success) throw new Error(response.data.message);
    return response.data.data;
  },

  /**
   * Update user statistics
   */
  /**
   * Get user's current level and XP
   */
  async getLevel(): Promise<{ level: number; xp: number }> {
    const response = await api.get<GeneralResponse<{ level: number; xp: number }>>(`/users/level`);
    if (!response.data.success) throw new Error(response.data.message);
    return response.data.data;
  },

  /**
   * Get current user's effective feature limits
   */
  async getFeatureLimits(): Promise<FeatureLimits> {
    const response = await api.get<GeneralResponse<FeatureLimits>>(`/users/feature-limits`);
    if (!response.data.success) throw new Error(response.data.message);
    return response.data.data;
  },
};
