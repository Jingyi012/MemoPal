import { useIsFocused } from '@react-navigation/native';
import { useAuth } from '@/contexts/AuthProvider';
import { useAiCredits } from '@/features/ai-credits/hooks/useAiCredits';
import { membershipChanging } from '../utils/planSummary';
import { useConfirmingPayment } from './useCheckoutSync';
import { useEntitlement } from './useSubscriptionEntitlementSync';

export function usePlanOverview() {
  const { user } = useAuth();
  const focused = useIsFocused();
  const plan = useEntitlement(focused ? 15_000 : false);
  const balance = useAiCredits(true);
  const confirming = useConfirmingPayment(user?.id);
  const syncing = confirming || (membershipChanging(plan.data, balance.data?.premiumActive)
    && (plan.isFetching || balance.isFetching));
  async function refresh() {
    await Promise.all([plan.refetch(), balance.refetch()]);
  }
  return { plan, balance, confirming, syncing, refresh };
}
