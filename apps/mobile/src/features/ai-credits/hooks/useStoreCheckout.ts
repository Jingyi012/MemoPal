import { useCallback, useState } from 'react';
import { Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { androidOffer, appleTrial, type TrialPolicy } from '@/features/subscription/utils/storeOffers';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useStoreSession } from './StoreProvider';
export function useStoreCheckout(enabled: boolean, ids: string[], subscription: boolean, policies: Record<string, TrialPolicy> = {}) {
  const { configured, store, message, notify: setMessage, connecting } = useStoreSession();
  const { t } = useTranslation('numberPeg');
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState<{ id: string; price: string; trial: number; token?: string }[]>([]);
  const rules = JSON.stringify(policies);
  const keys = JSON.stringify(ids);

  useFocusEffect(useCallback(() => {
    let active = true;
    const skus: string[] = JSON.parse(keys);
    setLoading(false);
    setProducts([]);
    if (!store) return;
    store.register(skus, subscription);
    if (!enabled || !skus.length) return;
    const { native } = store;
    async function load() {
      const available = await native.fetchProducts({ skus, type: subscription ? 'subs' : 'in-app' });
      if (!active) return;
      const policiesById: Record<string, TrialPolicy> = JSON.parse(rules);
      const quotes = await Promise.all((available ?? []).map(async item => {
        const policy = policiesById[item.id] ?? {};
        if (subscription && item.platform === 'android') {
          const offer = androidOffer(item.subscriptionOfferDetailsAndroid ?? [], policy);
          return { id: item.id, token: offer?.token, price: offer?.price ?? '', trial: offer?.trial ?? 0 };
        }
        let trial = 0;
        if (subscription && item.platform === 'ios' && policy.trialDays) {
          const info = item.subscriptionInfoIOS;
          if (info?.introductoryOffer && info.subscriptionGroupId) {
            const eligible = await native.isEligibleForIntroOfferIOS(info.subscriptionGroupId).catch(() => false);
            trial = appleTrial(info.introductoryOffer, eligible, policy.trialDays);
          }
        }
        return { id: item.id, price: item.displayPrice, trial };
      }));
      if (!active) return;
      setProducts(quotes);
    }
    setLoading(true);
    void load().catch(() => { if (active) setMessage('walletUnavailable'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [enabled, keys, rules, subscription, store, setMessage]));

  const busy = message === 'walletWaiting' || message === 'walletRestoring';
  const buy = async (sku: string) => {
    const product = products.find(item => item.id === sku);
    if (!enabled || !store || !product || busy) return;
    setMessage('walletWaiting');
    try {
      const { native, account } = store;
      const apple = { sku, appAccountToken: account };
      const google = { skus: [sku], obfuscatedAccountId: account };
      if (subscription) {
        const offer = product.token;
        if (Platform.OS === 'android' && !offer) return setMessage('walletUnavailable');
        await native.requestPurchase({ type: 'subs', request: { apple, google: { ...google,
          subscriptionOffers: offer ? [{ sku, offerToken: offer }] : [] } } });
      } else {
        await native.requestPurchase({ type: 'in-app', request: { apple, google } });
      }
    } catch { setMessage('walletFailed'); }
  };
  return {
    configured, connected: !!store, buy, busy, connecting: connecting || loading, restore: subscription ? store?.restore : undefined, status: message ? t(message) : null,
    price: (sku?: string) => products.find(product => product.id === sku)?.price,
    trial: (sku: string) => products.find(product => product.id === sku)?.trial ?? 0,
  };
}
