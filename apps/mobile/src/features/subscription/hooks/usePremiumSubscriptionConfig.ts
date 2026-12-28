import { useTranslation } from '@/core/i18n/useTranslation';
import { systemSettingsApi } from '@/core/settings/api/systemSettings';
import { normalizePremiumSubscriptionConfig } from '@/features/subscription/utils/premiumSubscriptionConfig';
import type { PremiumSubscriptionConfig } from '@/features/subscription/types/premiumSubscriptionConfig';
import { useQuery } from '@tanstack/react-query';

export { normalizePremiumSubscriptionConfig };

export const PREMIUM_SUBSCRIPTION_CONFIG_KEYS = {
  all: ['premium-subscription-config'] as const,
  mobile: () => [...PREMIUM_SUBSCRIPTION_CONFIG_KEYS.all, 'mobile'] as const,
};

export function usePremiumSubscriptionConfig() {
  const { language } = useTranslation('subscription');
  const query = useQuery({
    queryKey: [...PREMIUM_SUBSCRIPTION_CONFIG_KEYS.mobile(), language],
    queryFn: async () => {
      const setting = await systemSettingsApi.getPremiumSubscriptionConfig();
      if (!setting?.value) return null;

      try {
        const parsed = JSON.parse(setting.value) as Partial<PremiumSubscriptionConfig>;
        return normalizePremiumSubscriptionConfig(parsed, language);
      } catch {
        throw new Error('Premium subscription config is invalid.');
      }
    },
    refetchOnMount: 'always',
    staleTime: 0,
    gcTime: 1000 * 60 * 15,
    retry: 1,
  });

  return {
    query,
    config: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}
