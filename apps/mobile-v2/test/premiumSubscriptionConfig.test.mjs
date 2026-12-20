import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizePremiumSubscriptionConfig } from '../src/features/subscription/utils/premiumSubscriptionConfig.ts';

test('missing premium configuration does not invent plans, prices, benefits, terms, or credits', () => {
  const config = normalizePremiumSubscriptionConfig({});

  assert.deepEqual(config.plans, []);
  assert.deepEqual(config.features, []);
  assert.deepEqual(config.terms.sections, []);
  assert.equal(config.monthlyAiCredits, 0);
  assert.equal(config.footer.finePrint, '');
});

test('premium configuration keeps valid server offers and removes inactive or incomplete entries', () => {
  const config = normalizePremiumSubscriptionConfig({
    monthlyAiCredits: 120,
    plans: [
      { key: 'monthly', name: 'Monthly', price: 'RM 19', label: '/month', isActive: true },
      { key: 'inactive', name: 'Inactive', price: 'RM 0', label: '/month', isActive: false },
      { key: 'missing-price', name: 'Incomplete', price: '', label: '/month', isActive: true },
    ],
    features: [
      { key: 'custom-rooms', title: 'Custom rooms', description: 'Create rooms', isActive: true },
      { key: 'inactive', title: 'Inactive', description: 'Hidden benefit', isActive: false },
    ],
    terms: {
      sections: [
        { title: 'Renewal', body: 'Renews monthly.' },
        { title: 'Incomplete', body: '' },
      ],
    },
  });

  assert.deepEqual(config.plans.map(({ key, price }) => ({ key, price })), [
    { key: 'monthly', price: 'RM 19' },
  ]);
  assert.deepEqual(config.features.map(({ key }) => key), ['custom-rooms']);
  assert.deepEqual(config.terms.sections, [{ title: 'Renewal', body: 'Renews monthly.' }]);
  assert.equal(config.monthlyAiCredits, 120);
});

test('localized storefronts share trial rules and never repeat legacy trial advertisements', () => {
  const raw = {
    subscribeButton: { label: 'Start 7-Day Free Trial' },
    plans: [{ key: 'p', name: 'Annual', nameZh: '年付', label: '/year', labelZh: '／年', price: '$9', trialDays: 7 }],
    features: [{ key: 'f', title: 'Rooms', titleZh: '房间', description: 'More rooms' }],
    terms: { sections: [{ title: 'Free Trial', body: '7 days free' }, { title: 'Pay', body: 'Renew', bodyZh: '续费' }] },
  };
  const zh = normalizePremiumSubscriptionConfig(raw, 'zh');
  assert.equal(zh.plans[0].name, '年付');
  assert.equal(zh.plans[0].trialDays, 7);
  assert.equal(zh.features[0].description, 'More rooms');
  assert.equal(zh.subscribeButton.label, '');
  assert.deepEqual(zh.terms.sections, [{ title: 'Pay', body: '续费' }]);
  assert.equal(normalizePremiumSubscriptionConfig(raw).plans[0].name, 'Annual');
});

test('only matching store trials can be advertised and the paid phase sets the price', async () => {
  const { androidOffer, appleTrial } = await import('../src/features/subscription/utils/storeOffers.ts');
  const paid = { recurrenceMode: 1, priceAmountMicros: '4900000', formattedPrice: '$4.90' };
  const free = { billingPeriod: 'P1W', billingCycleCount: 1, priceAmountMicros: '0' };
  const trial = { offerId: 'welcome', offerToken: 'trial', basePlanId: 'monthly', pricingPhases: { pricingPhaseList: [free, paid] } };
  const basic = { basePlanId: 'monthly', offerToken: 'standard', pricingPhases: { pricingPhaseList: [paid] } };
  assert.equal(androidOffer([trial, basic], { trialDays: 0 }).token, 'standard');
  assert.equal(androidOffer([trial, basic], { trialDays: 14 }).trial, 0);
  assert.equal(androidOffer([trial], { trialDays: 7, androidOfferId: 'wrong' }), undefined);
  assert.deepEqual(androidOffer([basic, trial], { trialDays: 7 }), { token: 'trial', price: '$4.90', trial: 7 });
  const intro = { paymentMode: 'free-trial', price: 0, period: { unit: 'week', value: 1 }, periodCount: 1 };
  assert.equal(appleTrial(intro, false, 7), 0);
  assert.equal(appleTrial(intro, true, 14), 0);
  assert.equal(appleTrial(intro, true, 7), 7);
});
