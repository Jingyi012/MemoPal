import type { ProductSubscriptionAndroidOfferDetails, SubscriptionOfferIOS } from 'expo-iap';

export type TrialPolicy = { trialDays?: number; androidBasePlanId?: string; androidOfferId?: string };

function days(period: string) {
  const match = /^P(\d+)(D|W)$/.exec(period);
  return match ? Number(match[1]) * (match[2] === 'W' ? 7 : 1) : 0;
}

// Only select a returned, eligible offer. Never use the first arbitrary promotional token.
export function androidOffer(offers: ProductSubscriptionAndroidOfferDetails[], policy: TrialPolicy) {
  const basePlans = new Set(offers.map(item => item.basePlanId));
  if (!policy.androidBasePlanId && basePlans.size > 1) return undefined;
  const allowed = offers.filter(item => item.offerToken && !item.installmentPlanDetails &&
    (!policy.androidBasePlanId || item.basePlanId === policy.androidBasePlanId));
  let standard;
  for (const item of allowed) {
    const phases = item.pricingPhases.pricingPhaseList;
    const paid = phases[phases.length - 1];
    if (!paid || paid.recurrenceMode !== 1 || !(Number(paid.priceAmountMicros) > 0)) continue;
    const offer = { token: item.offerToken, price: paid.formattedPrice, trial: 0 };
    if (!item.offerId && phases.length === 1) standard = offer;
    if (!policy.trialDays || phases.length !== 2 || !item.offerId ||
        (policy.androidOfferId && policy.androidOfferId !== item.offerId)) continue;
    const intro = phases[0];
    if (intro.priceAmountMicros === '0' && days(intro.billingPeriod) * intro.billingCycleCount === policy.trialDays)
      return { ...offer, trial: policy.trialDays };
  }
  return standard;
}

export function appleTrial(offer: SubscriptionOfferIOS | null | undefined, eligible: boolean, expected = 0) {
  if (!eligible || !expected || offer?.paymentMode !== 'free-trial' || offer.price !== 0) return 0;
  const unit = offer.period.unit === 'day' ? 1 : offer.period.unit === 'week' ? 7 : 0;
  return unit * offer.period.value * offer.periodCount === expected ? expected : 0;
}
