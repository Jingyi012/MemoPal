import { translations } from '@/core/i18n/i18n';
import { useTranslation } from '@/core/i18n/useTranslation';

export function useEducationCopy() {
  const { language } = useTranslation('education');
  return translations[language].education;
}