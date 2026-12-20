import type { PremiumSubscriptionConfig } from '../../../schemas/systemSettings/premiumSubscriptionConfigSchema';

export type Pack = {
  key: string; label: string; labelZh?: string; badge?: string; badgeZh?: string;
  credits: number; price: number; isActive: boolean; sortOrder: number;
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
  if (!premium) return;
  if (data.plans?.some(plan => !/\d/.test(plan.price) || !plan.key || plan.key !== plan.key.trim()))
    return zh ? '检查方案价格和商品 ID。' : 'Check plan prices and product IDs.';
  const text = JSON.stringify(data, (key, value) =>
    ['key', 'trialDays', 'androidBasePlanId', 'androidOfferId'].includes(key) ? undefined : value);
  if (/free[ -]?trial|trial.{0,8}days?|\d+[- ]*days?\s+free|免费试用|试用期|\d+\s*天免费/i.test(text))
    return zh ? '请移除静态试用承诺。试用期按方案填写，由商店确认资格后显示。'
      : 'Remove trial promises from static copy. Set trial days per plan. Only verified offers appear on mobile.';
}
