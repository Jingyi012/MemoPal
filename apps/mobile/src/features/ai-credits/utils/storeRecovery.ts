import type { Purchase } from 'expo-iap';

export type Catalog = {
  accountToken: string; android: boolean; ios: boolean;
  plans?: string[]; packs?: string[]; serverDelivery?: boolean;
};

export function classifyPurchase(catalog: Catalog, sku: string) {
  if (catalog.plans?.includes(sku)) return 'subscription';
  if (catalog.packs?.includes(sku)) return 'pack';
  return undefined;
}

export type VerificationRequest = {
  platform: string; productId: string; receipt: string; subscription: boolean; serverDelivery: boolean;
};

export async function settlePurchase(
  purchase: Purchase, subscription: boolean, catalog: Catalog,
  verify: (request: VerificationRequest) => Promise<void>,
  finish: typeof import('expo-iap').finishTransaction,
) {
  const { platform, productId } = purchase;
  const receipt = platform === 'ios' ? purchase.transactionId : purchase.purchaseToken;
  if (!receipt || purchase.purchaseState !== 'purchased') throw new Error('Incomplete store purchase');
  const serverDelivery = platform === 'android' && catalog.serverDelivery === true;
  await verify({ platform, productId, receipt, subscription, serverDelivery });
  if (!serverDelivery) await finish({ purchase, isConsumable: !subscription });
}

// A listener and a foreground scan may report the same transaction concurrently.
export function deliveryQueue() {
  const pending = new Map<string, Promise<void>>();
  return (purchase: Purchase, deliver: () => Promise<void>) => {
    const key = purchase.platform === 'ios' ? purchase.transactionId : purchase.purchaseToken;
    if (purchase.purchaseState !== 'purchased') return Promise.resolve();
    if (!key) return Promise.reject(new Error('Missing transaction identifier'));
    const current = pending.get(key);
    if (current) return current;
    const operation = Promise.resolve().then(deliver).finally(() => pending.delete(key));
    pending.set(key, operation);
    return operation;
  };
}
