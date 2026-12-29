import { useEffect, useRef } from 'react';
import { useCheckoutSync } from './useCheckoutSync';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthProvider';
import { useUserState } from '@/contexts/UserStateContext';
import { CURRENT_USER_KEYS } from '@/features/profile/hooks/useCurrentUser';
import { isLocalPreviewAccount, isLocalPreviewEnabled } from '@/core/dev/localPreviewMode';
import { billingApi } from '../api/billing';
import { entitlementKey } from '../services/subscription.service';

export function useEntitlement(interval: number | false) {
  const { user, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: entitlementKey(user?.id),
    queryFn: billingApi.getEntitlement,
    enabled: isAuthenticated && !!user?.id && user.accountMode !== 'RestrictedLearner' &&
      !isLocalPreviewAccount(isLocalPreviewEnabled, user.id),
    staleTime: 0,
    refetchInterval: interval,
    refetchIntervalInBackground: false,
  });
}

export function useSubscriptionEntitlementSync() {
  const { user } = useAuth();
  const { updateState } = useUserState();
  const client = useQueryClient();
  const { data, isFetchedAfterMount, isEnabled } = useEntitlement(60_000);
  useCheckoutSync(isEnabled ? user?.id : undefined);
  const last = useRef('');

  useEffect(() => {
    if (!user?.id || !isEnabled) { last.current = ''; return; }
    if (!data || !isFetchedAfterMount) return;
    const subscription = {
      isPremium: data.isPremium,
      planId: data.planId ?? undefined,
      startedAt: data.startedAt ?? undefined,
      expiresAt: data.expiresAt ?? undefined,
      autoRenew: data.autoRenew,
      status: data.status ?? undefined,
    };
    const key = JSON.stringify([user.id, subscription]);
    if (last.current === key) return;
    last.current = key;
    void updateState(current => last.current === key ? { subscription } : {});
    void client.invalidateQueries({ queryKey: CURRENT_USER_KEYS.all });
    void client.invalidateQueries({ queryKey: ['ai-credits', user.id] });
    void client.invalidateQueries({ queryKey: ['feature-limits', user.id] });
  }, [client, data, isEnabled, isFetchedAfterMount, updateState, user?.id]);
}
