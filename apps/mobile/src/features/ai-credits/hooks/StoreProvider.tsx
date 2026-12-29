import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import type { Purchase } from 'expo-iap';
import { useAuth } from '@/contexts/AuthProvider';
import { useOnline } from '@/components/ui/QueryNotice';
import { aiCreditsApi } from '../api/aiCredits.api';
import { classifyPurchase, deliveryQueue, settlePurchase } from '../utils/storeRecovery';

type Native = typeof import('expo-iap');
type Notice = 'walletWaiting' | 'walletFailed' | 'walletVerified' | 'walletUnavailable' |
  'walletPending' | 'walletRestoring' | 'walletNothingToRestore' | null;
type Session = {
  userId: string; native: Native; account: string;
  restore: () => Promise<void>;
  register: (skus: string[], subscription: boolean) => void;
};
const Context = createContext<{
  configured?: boolean; store?: Session; connecting: boolean; message: Notice; notify: (notice: Notice) => void;
} | null>(null);

export function useStoreSession() {
  const value = useContext(Context);
  if (!value) throw new Error('Missing StoreProvider');
  return value;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const online = useOnline();
  const client = useQueryClient();
  const userId = user?.accountMode !== 'RestrictedLearner' ? user?.id : undefined;
  const [configured, setConfigured] = useState<boolean>();
  const [session, setSession] = useState<Session>();
  const [connecting, setConnecting] = useState(false);
  const [message, notify] = useState<Notice>(null);

  useEffect(() => {
    setSession(undefined);
    setConfigured(undefined);
    notify(null);
    setConnecting(false);
    if (!userId || !online || (Platform.OS !== 'android' && Platform.OS !== 'ios')) return;
    const owner = userId;
    let active = true;
    let opening = false;
    let scan: (() => Promise<void>) | undefined;
    const listeners: { remove(): void }[] = [];
    const enqueue = deliveryQueue();

    async function connect() {
      if (opening || !active) return;
      if (scan) return scan();
      opening = true;
      setConnecting(true);
      try {
        const catalog = await aiCreditsApi.store();
        if (!active) return;
        const supported = Platform.OS === 'android' ? catalog.android : catalog.ios;
        setConfigured(supported);
        if (!supported) return;
        const native = await import('expo-iap');
        if (!active || !await native.initConnection() || !active) return;
        const known = new Map<string, boolean>();
        const kind = (sku: string) => {
          const type = classifyPurchase(catalog, sku);
          return type ? type === 'subscription' : known.get(sku);
        };
        const deliver = async (purchase: Purchase, visible: boolean) => {
          const subscription = kind(purchase.productId);
          if (!active || subscription === undefined) return;
          if (purchase.purchaseState !== 'purchased') {
            if (visible) notify(purchase.purchaseState === 'pending' ? 'walletPending' : 'walletFailed');
            return;
          }
          try {
            await enqueue(purchase, async () => {
              if (!active) return;
              await settlePurchase(purchase, subscription, catalog, aiCreditsApi.verify, native.finishTransaction);
              if (!active) return;
              if (subscription) await client.invalidateQueries({ type: 'active' });
              else await Promise.all(['ai-credits', 'word-import-generation-estimate', 'education-course-ai-estimate']
                .map(key => client.invalidateQueries({ queryKey: [key] })));
            });
            if (active) notify(previous => visible || previous === 'walletPending' || previous === 'walletWaiting'
              ? 'walletVerified' : previous);
          } catch {
            if (active && visible) notify('walletFailed');
          }
        };
        listeners.push(native.purchaseUpdatedListener(item => { void deliver(item, true); }),
          native.purchaseErrorListener(error => {
            if (active) notify(error.code === 'user-cancelled' ? null : 'walletFailed');
          }));
        scan = async () => {
          const pending = Platform.OS === 'ios' ? await native.getPendingTransactionsIOS() : await native.getAvailablePurchases();
          for (const item of pending) {
            if ('isAcknowledgedAndroid' in item && item.isAcknowledgedAndroid && kind(item.productId)) continue;
            await deliver(item, false);
          }
        };
        const restore = async () => {
          notify('walletRestoring');
          try {
            await native.restorePurchases();
            const purchases = await native.getAvailablePurchases();
            if (!active) return;
            const plans = purchases.filter(item => kind(item.productId) === true);
            if (!plans.length) notify('walletNothingToRestore');
            for (const item of plans) await deliver(item, true);
          } catch { if (active) notify('walletFailed'); }
        };
        setSession({ native, userId: owner, account: catalog.accountToken, restore,
          register: (skus, subscription) => skus.forEach(sku => known.set(sku, subscription)) });
        await scan();
      } finally {
        opening = false;
        if (active) setConnecting(false);
      }
    }
    const recover = () => void connect().catch(() => { if (active) notify('walletUnavailable'); });
    const foreground = AppState.addEventListener('change', state => { if (state === 'active') recover(); });
    recover();
    return () => {
      active = false;
      foreground.remove();
      listeners.forEach(listener => listener.remove());
    };
  }, [userId, online, client]);

  const store = session?.userId === userId ? session : undefined;
  return <Context.Provider value={{ configured, store, connecting, message, notify }}>{children}</Context.Provider>;
}
