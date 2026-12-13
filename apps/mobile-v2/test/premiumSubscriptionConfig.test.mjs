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
