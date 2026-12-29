import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from 'react-native';
import { MemoButton } from '@/components/ui/MemoPage';
import { directAndroid, liveCheckout, startCheckout } from '../services/androidCheckout';
import api from '@/core/api/apiClient';
import type { GeneralResponse } from '@/core/types/general';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useAuth } from '@/contexts/AuthProvider';

type WebCatalog = {
  androidProvider: 'googlePlay' | 'stripe';
  liveMode: boolean;
  checkoutEnabled: boolean;
  offers: { sku: string; currency: string; amount: number; interval: string | null }[];
};

type Offer = WebCatalog['offers'][number];

export function useAndroidOffers(enabled: boolean) {
  const { user } = useAuth();
  const catalog = useQuery({
    queryKey: ['local-web-shop', user?.id],
    enabled: enabled && directAndroid && !!user && user.accountMode !== 'RestrictedLearner',
    refetchInterval: 15_000,
    retry: false,
    queryFn: async () => {
      const { data } = await api.get<GeneralResponse<WebCatalog>>('/billing/web');
      return data.success ? data.data : null;
    },
  });
  const data = catalog.data;
  const stripe = catalog.isEnabled && data?.androidProvider === 'stripe';
  const offers = stripe && catalog.isSuccess && data.liveMode === liveCheckout && data.checkoutEnabled
    ? data.offers.filter(item => item.currency === 'myr' && item.amount > 0) : [];
  return { offers, stripe, loading: catalog.isLoading };
}

export function checkoutPrice(offer: Offer, language: string) {
  const period = offer.interval === 'year' ? (language === 'zh' ? '/年' : '/yr')
    : offer.interval === 'month' ? (language === 'zh' ? '/月' : '/mo') : '';
  return 'RM ' + (offer.amount / 100).toFixed(2) + period;
}

export function StripeCheckoutButton({ offer }: { offer: Offer }) {
  const { user } = useAuth();
  const { t, language } = useTranslation('subscription');
  const client = useQueryClient();
  const checkout = useMutation({
    mutationFn: () => startCheckout(user!.id, offer.sku),
    retry: false,
    onError: () => Alert.alert(t('browserFailure')),
    onSuccess: status => {
      if (status !== 'open') void client.invalidateQueries({ type: 'active' });
    },
  });
  return <MemoButton disabled={checkout.isPending}
    label={checkout.isPending ? t('openingCheckout') : [t(offer.interval ? 'subAction' : 'packAction'), checkoutPrice(offer, language)].join(' · ')}
    onPress={() => checkout.mutate()} />;
}
