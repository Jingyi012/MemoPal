import type { SubscriptionEntitlement } from '../types/subscription';

export function planSummary(plan?: SubscriptionEntitlement, premiumActive?: boolean) {
  if (plan?.status === 'past_due' || plan?.status === 'disputed') return 'payment';
  const premium = plan?.isPremium ?? premiumActive;
  if (premium == null) return 'unknown';
  if (!premium) return 'free';
  if (plan?.status === 'trialing') return 'trial';
  if (plan && !plan.autoRenew && plan.expiresAt) return 'ending';
  return 'active';
}

// Entitlement and wallet are separate responses and may finish in either order.
export function membershipChanging(plan?: SubscriptionEntitlement, walletPremium?: boolean) {
  return plan != null && walletPremium != null && plan.isPremium !== walletPremium;
}
