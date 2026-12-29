import { isStripePortalUrl } from '../utils/stripePortal';
import api from '@/core/api/apiClient';
import { GeneralResponse } from '@/core/types/general';
import { SubscriptionEntitlement } from '@/features/subscription/types/subscription';

export const billingApi = {
  async createPortalSession(): Promise<string> {
    const { data } = await api.post<GeneralResponse<{ url: string | null; status: string }>>('/billing/web/portal', {});
    if (!data.success || data.data?.status !== 'portal' || !isStripePortalUrl(data.data.url)) {
      throw new Error('Billing portal unavailable');
    }
    return data.data.url;
  },
  async getEntitlement(): Promise<SubscriptionEntitlement> {
    const response = await api.get<GeneralResponse<SubscriptionEntitlement>>('/billing/entitlement');
    if (!response.data.success) throw new Error(response.data.message);
    return response.data.data;
  },
  async cancelSubscription(): Promise<SubscriptionEntitlement> {
    const response = await api.post<GeneralResponse<SubscriptionEntitlement>>('/billing/cancel');
    if (!response.data.success) throw new Error(response.data.message);
    return response.data.data;
  },
};
