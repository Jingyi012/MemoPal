import type { AppLanguage } from '@/features/onboarding/types/userState';
import { en as commonEn, zh as commonZh } from './catalogs/common.ts';
import { en as reviewPlanEn, zh as reviewPlanZh } from './catalogs/reviewPlan.ts';
import { en as reviewProgressEn, zh as reviewProgressZh } from './catalogs/reviewProgress.ts';
import { en as reviewEn, zh as reviewZh } from './catalogs/review.ts';
import { en as vocabularyEn, zh as vocabularyZh } from './catalogs/vocabulary.ts';
import { en as weakWordsEn, zh as weakWordsZh } from './catalogs/weakWords.ts';
import { en as reviewDashboardEn, zh as reviewDashboardZh } from './catalogs/reviewDashboard.ts';
import { en as wordImportEn, zh as wordImportZh } from './catalogs/wordImport.ts';
import { en as wordListsEn, zh as wordListsZh } from './catalogs/wordLists.ts';
import { en as memoryAcademyEn, zh as memoryAcademyZh } from './catalogs/memoryAcademy.ts';
import { en as networkEn, zh as networkZh } from './catalogs/network.ts';
import { en as navigationEn, zh as navigationZh } from './catalogs/navigation.ts';
import { en as companionEn, zh as companionZh } from './catalogs/companion.ts';
import { en as companionGamesEn, zh as companionGamesZh } from './catalogs/companionGames.ts';
import { en as courseCatalogEn, zh as courseCatalogZh } from './catalogs/courseCatalog.ts';
import { en as profileEn, zh as profileZh } from './catalogs/profile.ts';
import { en as languageEn, zh as languageZh } from './catalogs/language.ts';
import { en as supportEn, zh as supportZh } from './catalogs/support.ts';
import { en as homeEn, zh as homeZh } from './catalogs/home.ts';
import { en as practiceEn, zh as practiceZh } from './catalogs/practice.ts';
import { en as libraryEn, zh as libraryZh } from './catalogs/library.ts';
import { en as achievementsEn, zh as achievementsZh } from './catalogs/achievements.ts';
import { en as rewardsEn, zh as rewardsZh } from './catalogs/rewards.ts';
import { en as referralEn, zh as referralZh } from './catalogs/referral.ts';
import { en as subscriptionEn, zh as subscriptionZh } from './catalogs/subscription.ts';
import { en as memoryComposerEn, zh as memoryComposerZh } from './catalogs/memoryComposer.ts';
import { en as numberPegEn, zh as numberPegZh } from './catalogs/numberPeg.ts';
import { en as palaceEn, zh as palaceZh } from './catalogs/palace.ts';
import { en as onboardingEn, zh as onboardingZh } from './catalogs/onboarding.ts';
import { en as tutorialEn, zh as tutorialZh } from './catalogs/tutorial.ts';
import { en as authEn, zh as authZh } from './catalogs/auth.ts';
import { en as notificationsEn, zh as notificationsZh } from './catalogs/notifications.ts';
import { en as memoryDetailsEn, zh as memoryDetailsZh } from './catalogs/memoryDetails.ts';
import { en as notFoundEn, zh as notFoundZh } from './catalogs/notFound.ts';
import { en as educationEn, zh as educationZh } from './catalogs/education.ts';

export type ResolvedLanguage = Exclude<AppLanguage, 'system'>;

/** Keep copy grouped by screen/feature rather than one global key list. */
export const translations = {
  en: {
    ...commonEn,
    ...reviewPlanEn,
    ...reviewProgressEn,
    ...reviewEn,
    ...vocabularyEn,
    ...weakWordsEn,
    ...reviewDashboardEn,
    ...wordImportEn,
    ...wordListsEn,
    ...memoryAcademyEn,
    ...networkEn,
    ...navigationEn,
    ...companionEn,
    ...companionGamesEn,
    ...courseCatalogEn,
    ...profileEn,
    ...languageEn,
    ...supportEn,
    ...homeEn,
    ...practiceEn,
    ...libraryEn,
    ...achievementsEn,
    ...rewardsEn,
    ...referralEn,
    ...subscriptionEn,
    ...memoryComposerEn,
    ...numberPegEn,
    ...palaceEn,
    ...onboardingEn,
    ...tutorialEn,
    ...authEn,
    ...notificationsEn,
    ...memoryDetailsEn,
    ...notFoundEn,
    ...educationEn,
  },
  zh: {
    ...commonZh,
    ...reviewPlanZh,
    ...reviewProgressZh,
    ...reviewZh,
    ...vocabularyZh,
    ...weakWordsZh,
    ...reviewDashboardZh,
    ...wordImportZh,
    ...wordListsZh,
    ...memoryAcademyZh,
    ...networkZh,
    ...navigationZh,
    ...companionZh,
    ...companionGamesZh,
    ...courseCatalogZh,
    ...profileZh,
    ...languageZh,
    ...supportZh,
    ...homeZh,
    ...practiceZh,
    ...libraryZh,
    ...achievementsZh,
    ...rewardsZh,
    ...referralZh,
    ...subscriptionZh,
    ...memoryComposerZh,
    ...numberPegZh,
    ...palaceZh,
    ...onboardingZh,
    ...tutorialZh,
    ...authZh,
    ...notificationsZh,
    ...memoryDetailsZh,
    ...notFoundZh,
    ...educationZh,
  },
} as const;

export type TranslationNamespace = keyof typeof translations.en;
export type TranslationKey<N extends TranslationNamespace> = keyof (typeof translations.en)[N];

export function interpolateTranslation(template: string, values?: Record<string, string | number>): string {
  if (!values) return template;
  return template.replace(/\{\{?(\w+)\}\}?/g, (placeholder, name: string) => String(values[name] ?? placeholder));
}

export const languageOptions: {
  key: AppLanguage;
  label: string;
  description: string;
  emoji: string;
}[] = [
  { key: 'system', label: 'Follow system', description: 'Use your device language', emoji: '📱' },
  { key: 'en', label: 'English', description: 'English interface', emoji: '🇬🇧' },
  { key: 'zh', label: '中文', description: '简体中文界面', emoji: '🇨🇳' },
];

export function getSystemLanguage(): ResolvedLanguage {
  const locale = Intl.DateTimeFormat().resolvedOptions().locale.toLowerCase();
  return locale.startsWith('zh') ? 'zh' : 'en';
}

export function resolveLanguage(preference?: string | null): ResolvedLanguage {
  if (preference === 'zh') return 'zh';
  if (preference === 'en') return 'en';
  return getSystemLanguage();
}

export function getLanguageLabel(language: AppLanguage): string {
  if (language === 'system')
    return `Follow system · ${resolveLanguage(language) === 'zh' ? '中文' : 'English'}`;
  return language === 'zh' ? '中文' : 'English';
}
