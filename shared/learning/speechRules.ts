export const speechLocales = {
  'en-US': 'English (US)', 'en-GB': 'English (UK)', 'zh-CN': '普通话（简体）', 'zh-TW': '國語（繁體）',
  'ms-MY': 'Bahasa Melayu', 'ja-JP': '日本語', 'ko-KR': '한국어', 'fr-FR': 'Français',
  'es-ES': 'Español', 'de-DE': 'Deutsch', 'it-IT': 'Italiano', 'pt-BR': 'Português',
  'id-ID': 'Bahasa Indonesia', 'th-TH': 'ไทย', 'vi-VN': 'Tiếng Việt', 'hi-IN': 'हिन्दी', 'ar-SA': 'العربية',
};
export type SpeechRules = {
  languages: string[];
  acceptCloseAlternative: boolean;
};

export const defaultSpeechRules: SpeechRules = {
  languages: Object.keys(speechLocales), acceptCloseAlternative: true,
};

const aliases: Record<string, string> = {
  english: 'en', chinese: 'zh', mandarin: 'zh', malay: 'ms', 'bahasa melayu': 'ms',
  japanese: 'ja', korean: 'ko', french: 'fr', spanish: 'es', german: 'de', italian: 'it',
  portuguese: 'pt', indonesian: 'id', thai: 'th', vietnamese: 'vi', hindi: 'hi', arabic: 'ar',
};

export function resolveSpeechLocale(language: string): string | undefined {
  const value = language.trim().replaceAll('_', '-').toLowerCase();
  const code = value.split('-')[0];
  if (code === 'zh' && /-(hant|tw|hk|mo)(-|$)/.test(value)) return 'zh-TW';
  if (value === 'en-gb') return 'en-GB';
  return Object.keys(speechLocales).find(locale => locale.split('-')[0] === (aliases[value] ?? code));
}
