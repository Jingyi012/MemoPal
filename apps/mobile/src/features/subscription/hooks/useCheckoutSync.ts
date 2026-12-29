import { router, useNavigationContainerRef } from 'expo-router';
import { checkoutReturnDepth } from '../utils/checkoutOptions';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useIsFetching, useQueryClient } from '@tanstack/react-query';
import { useOnline } from '@/components/ui/QueryNotice';
import { CURRENT_USER_KEYS } from '@/features/profile/hooks/useCurrentUser';
import { checkCheckout, directAndroid, pendingCheckout } from '../services/androidCheckout';
import { entitlementKey } from '../services/subscription.service';

const paymentKey = (userId?: string) => ['local-checkout-sync', userId] as const;

export function useConfirmingPayment(userId?: string) {
  return useIsFetching({ queryKey: paymentKey(userId) }) > 0;
}

export function useCheckoutSync(userId?: string) {
  const client = useQueryClient();
  const online = useOnline();
  const navigation = useNavigationContainerRef();
  useEffect(() => {
    if (!directAndroid || !userId || !online) return;
    const owner = userId;
    let disposed = false;
    let running = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function sync(attempt = 0) {
      if (disposed || running || AppState.currentState !== 'active') return;
      clearTimeout(timer);
      running = true;
      try {
        const id = await pendingCheckout(owner);
        if (!id || disposed) return;
        const status = await client.fetchQuery({
          queryKey: [...paymentKey(owner), id],
          gcTime: 0,
          retry: false,
          queryFn: async () => {
            const result = await checkCheckout(owner, id);
            if (result && result !== 'open' && !disposed) {
              await Promise.all([
                entitlementKey(owner), ['ai-credits', owner], ['feature-limits', owner],
                CURRENT_USER_KEYS.all, ['word-import-generation-estimate'], ['education-course-ai-estimate'],
              ].map(queryKey => client.invalidateQueries({ queryKey })));
            }
            return result ?? null;
          },
        });
        if (!disposed && navigation.current?.isReady()) {
          // Expo wraps the app stack in a generated root navigator.
          const root = navigation.current.getRootState();
          const stack = root?.routes[root.index]?.state ?? root;
          const pages = stack?.routes.map(route => {
            const tabs = route.name === '(tabs)' ? route.state : undefined;
            return tabs?.routes[tabs.index ?? 0]?.name ?? route.name;
          });
          const depth = checkoutReturnDepth(pages ?? [], status);
          if (depth && router.canDismiss()) router.dismiss(depth);
        }
        if (!disposed && status === 'pending' && attempt < 3) timer = setTimeout(() => void sync(attempt + 1), 3000);
      } catch {
        // Keep the order for recovery on reconnect, resume or restart.
        if (!disposed && attempt < 2) timer = setTimeout(() => void sync(attempt + 1), 3000);
      } finally {
        running = false;
      }
    }
    const listener = AppState.addEventListener('change', state => { if (state === 'active') void sync(); });
    void sync();
    return () => { disposed = true; clearTimeout(timer); listener.remove(); };
  }, [client, online, userId, navigation]);
}
