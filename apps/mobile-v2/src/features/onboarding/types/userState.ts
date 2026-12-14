export type AppLanguage = 'system' | 'en' | 'zh';
export type AppTheme = 'light' | 'dark' | 'auto';

export interface UserState {
  lastVisitDate: string;
  totalVisits: number;
  currentStreak: number;

  ui: {
    tutorialPromptDismissed: boolean;
    tutorialViewedAt?: string | null;
    libraryViewMode: 'card' | 'list';
    librarySection?: 'courses' | 'memory';
  };

  preferences: {
    reviewTime: string;
    dailyMemoryGoal?: 1 | 3 | 5;
    theme: AppTheme;
    language: AppLanguage;
    autoPlayWords: boolean;
    soundEnabled: boolean;
    reduceMotion: boolean;
    hapticsEnabled: boolean;
  };

  notifications: {
    reviewReminders: boolean;
    dailyLearningReminder: boolean;
  };

  subscription: {
    isPremium: boolean;
    planId?: string;
    startedAt?: string;
    expiresAt?: string;
    autoRenew: boolean;
    // The API may include provider-specific subscription statuses.
    status?: string;
  };
}

export const defaultUserState: UserState = {
  lastVisitDate: new Date().toISOString(),
  totalVisits: 0,
  currentStreak: 0,
  ui: {
    tutorialPromptDismissed: false,
    tutorialViewedAt: null,
    libraryViewMode: 'card',
  },
  preferences: {
    reviewTime: '09:00',
    theme: 'light',
    language: 'system',
    autoPlayWords: false,
    soundEnabled: true,
    reduceMotion: false,
    hapticsEnabled: true,
  },
  notifications: {
    reviewReminders: false,
    dailyLearningReminder: false,
  },
  subscription: {
    isPremium: false,
    autoRenew: false,
  },
};
