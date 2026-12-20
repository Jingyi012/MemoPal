import { useCallback, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { androidOffer, appleTrial, type TrialPolicy } from '@/features/subscription/utils/storeOffers';
import type { Purchase } from 'expo-iap';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useAuth } from '@/contexts/AuthProvider';
import { aiCreditsApi } from '../api/aiCredits.api';

type NativeStore = typeof import('expo-iap');
type Connection = { native: NativeStore; account: string };

export function useStoreCheckout(enabled: boolean, ids: string[], subscription: boolean, policies: Record<string, TrialPolicy> = {}) {
  const client = useQueryClient();
  const { user } = useAuth();
  const { t } = useTranslation('numberPeg');
  const connection = useRef<Connection | null>(null);
  const [connecting, setConnecting] = useState(enabled);
  const [products, setProducts] = useState<{ id: string; price: string; trial: number; token?: string }[]>([]);
  const rules = JSON.stringify(policies);
  const [message, setMessage] = useState<'walletWaiting' | 'walletFailed' | 'walletVerified' | 'walletUnavailable' | 'walletPending' | 'walletRestoring' | 'walletNothingToRestore' | null>(null);
  const keys = JSON.stringify(ids);
  const settle = useCallback(async (native: NativeStore, purchase: Purchase) => {
    const receipt = Platform.OS === 'ios' ? purchase.transactionId : purchase.purchaseToken;
    if (!receipt || purchase.purchaseState !== 'purchased') {
      setMessage(purchase.purchaseState === 'pending' ? 'walletPending' : 'walletFailed');
      return;
    }
    try {
      await aiCreditsApi.verify({ platform: Platform.OS, productId: purchase.productId, receipt, subscription });
      await native.finishTransaction({ purchase, isConsumable: !subscription });
      setMessage('walletVerified');
      await client.invalidateQueries({ queryKey: ['ai-credits', user?.id] });
      await client.invalidateQueries({ queryKey: ['word-import-generation-estimate'] });
      await client.invalidateQueries({ queryKey: ['education-course-ai-estimate'] });
      if (subscription) await client.invalidateQueries({ type: 'active' });
    } catch {
      setMessage('walletFailed');
    }
  }, [client, subscription, user?.id]);

  useFocusEffect(useCallback(() => {
    const skus: string[] = JSON.parse(keys);
    let active = true;
    const listeners: { remove(): void }[] = [];
    setConnecting(false);
    setProducts([]);
    setMessage(null);
    if (!enabled || !user?.id || !skus.length || !['android', 'ios'].includes(Platform.OS)) return;
    async function connect() {
      const store = await aiCreditsApi.store();
      if (!active || !(Platform.OS === 'android' ? store.android : store.ios)) return;
      const native = await import('expo-iap');
      if (!await native.initConnection() || !active) return;
      listeners.push(native.purchaseUpdatedListener(purchase => {
        if (skus.includes(purchase.productId)) void settle(native, purchase);
      }), native.purchaseErrorListener(error => setMessage(error.code === 'user-cancelled' ? null : 'walletFailed')));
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
      connection.current = { native, account: store.accountToken };
      setProducts(quotes);
      const pending = await native.getAvailablePurchases();
      for (const item of pending) {
        if (active && skus.includes(item.productId)) await settle(native, item);
      }
    }
    setConnecting(true);
    void connect()
      .catch(() => { if (active) setMessage('walletUnavailable'); })
      .finally(() => { if (active) setConnecting(false); });
    return () => {
      active = false;
      listeners.forEach(listener => listener.remove());
      connection.current = null;
    };
  }, [enabled, keys, rules, settle, subscription, user?.id]));

  const busy = message === 'walletWaiting' || message === 'walletRestoring' || message === 'walletPending';
  const restore = async () => {
    const store = connection.current;
    if (!store || !subscription || busy) return;
    setMessage('walletRestoring');
    try {
      await store.native.restorePurchases();
      const purchases = await store.native.getAvailablePurchases();
      if (connection.current !== store) return;
      const plans = purchases.filter(item => ids.includes(item.productId));
      if (!plans.length) setMessage('walletNothingToRestore');
      for (const plan of plans) {
        if (connection.current === store) await settle(store.native, plan);
      }
    } catch {
      if (connection.current === store) setMessage('walletFailed');
    }
  };

  const buy = async (sku: string) => {
    const store = connection.current;
    const product = products.find(item => item.id === sku);
    if (!store || !product || busy) return;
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
    buy, busy, connecting, restore: subscription && products.length ? restore : undefined, status: message ? t(message) : null,
    price: (sku?: string) => products.find(product => product.id === sku)?.price,
    trial: (sku: string) => products.find(product => product.id === sku)?.trial ?? 0,
  };
}
