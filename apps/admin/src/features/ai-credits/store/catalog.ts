import type { PremiumSubscriptionConfig } from './premiumTypes';

export type Pack = {
  key: string; label: string; labelZh?: string; badge?: string; badgeZh?: string;
  credits: number; price: number; webCheckoutPriceMyrSen?: number | null; isActive: boolean; sortOrder: number;
};
export type Catalog = Partial<PremiumSubscriptionConfig> & {
  purchasePacks?: Pack[]; currencyCode?: string; currencySymbol?: string; purchasesEnabled?: boolean;
};
export type Collection = 'plans' | 'purchasePacks' | 'features' | 'terms';

export function validateCatalog(data: Catalog, premium: boolean, zh: boolean): string | undefined {
  const products = premium ? data.plans ?? [] : data.purchasePacks ?? [];
  const enabled = premium ? data.subscribeButton?.enabled : data.purchasesEnabled;
  if (enabled && !products.some(product => product.isActive))
    return zh ? '开启购买前，请先上架至少一个商品。' : 'Publish a product before enabling checkout.';
  for (const list of [products, data.features ?? []]) {
    const ids = list.map(item => item.key?.trim());
    if (new Set(ids).size !== ids.length) return zh ? '商品或权益 ID 重复。' : 'Product or benefit IDs must be unique.';
  }
  if (products.some(product => product.webCheckoutPriceMyrSen != null &&
    (!Number.isInteger(product.webCheckoutPriceMyrSen) || product.webCheckoutPriceMyrSen < 200 || product.webCheckoutPriceMyrSen > 99_999_999)))
    return zh ? '网页价格请填写 RM 2.00 至 RM 999,999.99。' : 'Web prices must be RM 2.00 to RM 999,999.99.';
  if (!premium) return;
  if (data.plans?.some(plan => plan.webCheckoutPriceMyrSen != null && !plan.webInterval))
    return zh ? '请为网页订阅选择月付或年付。' : 'Choose monthly or yearly billing for web subscriptions.';
  if (data.plans?.some(plan => !/\d/.test(plan.price) || !plan.key || plan.key !== plan.key.trim()))
    return zh ? '检查方案价格和商品 ID。' : 'Check plan prices and product IDs.';
  const text = JSON.stringify(data, (key, value) =>
    ['key', 'trialDays', 'androidBasePlanId', 'androidOfferId'].includes(key) ? undefined : value);
  if (/free[ -]?trial|trial.{0,8}days?|\d+[- ]*days?\s+free|免费试用|试用期|\d+\s*天免费/i.test(text))
    return zh ? '请移除静态试用承诺。试用期按方案填写，由商店确认资格后显示。'
      : 'Remove trial promises from static copy. Set trial days per plan. Only verified offers appear on mobile.';
}
