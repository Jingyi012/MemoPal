import AsyncStorage from '@react-native-async-storage/async-storage';
import { Linking, Platform } from 'react-native';
import { isStripeCheckoutUrl } from '../utils/checkoutOptions';
import api from '@/core/api/apiClient';
import type { GeneralResponse } from '@/core/types/general';

// Google Play bundles and iOS use the native store. Direct APKs follow the server setting.
export const directAndroid = Platform.OS === 'android' && (__DEV__ ||
  process.env.EXPO_PUBLIC_BUILD_ENV === 'uat' || process.env.EXPO_PUBLIC_DIRECT_APK === 'true');
export const liveCheckout = !__DEV__ && process.env.EXPO_PUBLIC_BUILD_ENV === 'prod';

type Checkout = { orderId: string; status: string; url: string | null };
const pendingKey = (userId: string) => 'local-stripe-order:' + userId;

async function request(path: string, body: object): Promise<Checkout> {
  if (!directAndroid) throw new Error('Direct Android checkout only');
  const { data } = await api.post<GeneralResponse<Checkout>>('/billing/web/' + path, body, { timeout: 30000 });
  if (!data.success || !data.data?.orderId) throw new Error('Checkout unavailable');
  return data.data;
}

// The authenticated API resolves the account and price. Chrome receives only a Stripe URL.
export async function startCheckout(userId: string, sku: string) {
  const order = await request('checkout', { sku, android: true });
  if (order.status === 'open' && !isStripeCheckoutUrl(order.url, liveCheckout)) {
    throw new Error('Invalid Checkout session');
  }
  await AsyncStorage.setItem(pendingKey(userId), order.orderId);
  if (order.status === 'open' && order.url) await Linking.openURL(order.url);
  return order.status;
}

export function pendingCheckout(userId: string) {
  return AsyncStorage.getItem(pendingKey(userId));
}

export async function checkCheckout(userId: string, id: string) {
  const key = pendingKey(userId);

  const order = await request('orders/' + encodeURIComponent(id) + '/check', {});
  if (order.orderId !== id || await AsyncStorage.getItem(key) !== id) return;
  if (!['open', 'pending'].includes(order.status)) await AsyncStorage.removeItem(key);
  return order.status;
}
