import { queryClient } from '@/utils/queryClient';

export const entitlementKey = (userId?: string) => ['subscription-entitlement', userId] as const;

// Referral rewards and purchases must refresh the same account-level observer.
export function syncEntitlementToLocal() {
  return queryClient.invalidateQueries({ queryKey: ['subscription-entitlement'] });
}
