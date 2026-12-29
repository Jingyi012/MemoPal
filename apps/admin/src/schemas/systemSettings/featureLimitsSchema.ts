export const UNLIMITED_ROOMS = 2_147_483_647;

export interface FeatureLimitsTier {
  free: number;
  premium: number;
}

export interface FeatureLimits {
  multiLessonPremiumOnly?: boolean;
  wordPhotosPremiumOnly?: boolean;
  customCoverPremiumOnly?: boolean;
  customPalaces: FeatureLimitsTier;
  customLessonsPerPalace: FeatureLimitsTier;
  customLocationsPerPalace: FeatureLimitsTier;
  customWordsPerLesson: FeatureLimitsTier;
}

export const FEATURE_LIMITS_SCHEMA = {
  type: "object",
  title: "Feature Limits Configuration",
  description: "Configure feature limits for free and premium users",
  properties: {
    multiLessonPremiumOnly: { type: "boolean", title: "Premium only · Create a course with multiple lessons", default: false },
    wordPhotosPremiumOnly: { type: "boolean", title: "Premium only · Attach photos to vocabulary", default: false },
    customCoverPremiumOnly: { type: "boolean", title: "Premium only · Upload a course cover", default: false },
    customPalaces: {
      type: "object",
      title: "Custom Palaces",
      description: "Maximum custom palaces a user can create",
      properties: {
        free: {
          type: "number",
          title: "Free Plan",
          minimum: 0,
          default: 5,
        },
        premium: {
          type: "number",
          title: "Premium Plan",
          minimum: 0,
          default: UNLIMITED_ROOMS,
        },
      },
      required: ["free", "premium"],
    },
    customLessonsPerPalace: {
      type: "object",
      title: "Lessons Per Palace",
      description: "Maximum custom lessons allowed in each palace",
      properties: {
        free: {
          type: "number",
          title: "Free Plan",
          minimum: 0,
          default: 5,
        },
        premium: {
          type: "number",
          title: "Premium Plan",
          minimum: 0,
          default: 50,
        },
      },
      required: ["free", "premium"],
    },
    customLocationsPerPalace: {
      type: "object",
      title: "Locations Per Palace",
      description: "Maximum locations allowed in each palace",
      properties: {
        free: {
          type: "number",
          title: "Free Plan",
          minimum: 1,
          default: 15,
        },
        premium: {
          type: "number",
          title: "Premium Plan",
          minimum: 1,
          default: 100,
        },
      },
      required: ["free", "premium"],
    },
    customWordsPerLesson: {
      type: "object",
      title: "Words Per Lesson",
      description: "Maximum words allowed in each lesson",
      properties: {
        free: {
          type: "number",
          title: "Free Plan",
          minimum: 0,
          default: 25,
        },
        premium: {
          type: "number",
          title: "Premium Plan",
          minimum: 0,
          default: 200,
        },
      },
      required: ["free", "premium"],
    },
  },
  required: [
    "customPalaces",
    "customLessonsPerPalace",
    "customLocationsPerPalace",
    "customWordsPerLesson",
  ],
} as const;

export const FEATURE_LIMITS_DEFAULT: FeatureLimits = {
  customPalaces: {
    free: 5,
    premium: UNLIMITED_ROOMS,
  },
  customLessonsPerPalace: {
    free: 5,
    premium: 50,
  },
  customLocationsPerPalace: {
    free: 15,
    premium: 100,
  },
  customWordsPerLesson: {
    free: 25,
    premium: 200,
  },
};
