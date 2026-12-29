import { isStripePortalUrl } from '../src/features/subscription/utils/stripePortal.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { checkoutChoices, isStripeCheckoutUrl } from '../src/features/subscription/utils/checkoutOptions.ts';
import { isValidCustomCreditAmount } from '../src/features/ai-credits/utils/aiCreditPurchase.ts';
import { classifyPurchase, deliveryQueue, settlePurchase } from '../src/features/ai-credits/utils/storeRecovery.ts';

test('only verified purchases finish and Android delegates only to a compatible API', async () => {
  for (const platform of ['ios', 'android']) {
    for (const subscription of [true, false]) {
      for (const serverDelivery of [true, false]) {
        const purchase = { platform, purchaseState: 'purchased', transactionId: 'apple', purchaseToken: 'play', productId: 'sku' };
        const steps = [];
        const finish = async args => steps.push(args.isConsumable ? 'consume' : 'ack');
        await assert.rejects(settlePurchase(purchase, subscription, { serverDelivery }, async () => { throw new Error('offline'); }, finish));
        assert.deepEqual(steps, []);
        const delegated = platform === 'android' && serverDelivery;
        await settlePurchase(purchase, subscription, { serverDelivery }, async request => {
          assert.equal(request.serverDelivery, delegated);
          assert.equal(request.receipt, platform === 'ios' ? 'apple' : 'play');
          steps.push('verify');
        }, finish);
        assert.deepEqual(steps, delegated ? ['verify'] : ['verify', subscription ? 'ack' : 'consume']);
      }
    }
  }
});

test('recovery accepts archived SKUs without guessing the kind of an unknown purchase', () => {
  const catalog = { plans: ['old-monthly'], packs: ['old-pack'] };
  assert.equal(classifyPurchase(catalog, 'old-monthly'), 'subscription');
  assert.equal(classifyPurchase(catalog, 'old-pack'), 'pack');
  assert.equal(classifyPurchase(catalog, 'unknown'), undefined);
});

test('foreground and listener share one verification, pending is ignored and failures can retry', async () => {
  for (const ids of [{ platform: 'android', purchaseToken: 'play' }, { platform: 'ios', transactionId: 'apple' }]) {
    const enqueue = deliveryQueue();
    const purchase = { ...ids, purchaseState: 'purchased' };
    let calls = 0;
    const deliver = async () => { calls++; };
    await enqueue({ ...ids, purchaseState: 'pending' }, deliver);
    assert.equal(calls, 0);
    await assert.rejects(enqueue(purchase, async () => { throw new Error('offline'); }));
    await Promise.all([enqueue(purchase, deliver), enqueue(purchase, deliver)]);
    assert.equal(calls, 1);
  }
});

const validConfig = {
  customPurchaseEnabled: true,
  customMinCredits: 50,
  customMaxCredits: 5000,
  customStep: 10,
};

test('custom credit amount must fit the configured range and step', () => {
  assert.equal(isValidCustomCreditAmount('50', validConfig), true);
  assert.equal(isValidCustomCreditAmount('120', validConfig), true);
  assert.equal(isValidCustomCreditAmount('51', validConfig), false);
  assert.equal(isValidCustomCreditAmount('5001', validConfig), false);
  assert.equal(isValidCustomCreditAmount('49', validConfig), false);
});

test('custom credit amount rejects missing, disabled, malformed, or unsafe settings', () => {
  assert.equal(isValidCustomCreditAmount('50', undefined), false);
  assert.equal(isValidCustomCreditAmount('50', { ...validConfig, customPurchaseEnabled: false }), false);
  assert.equal(isValidCustomCreditAmount('50credits', validConfig), false);
  assert.equal(isValidCustomCreditAmount('', validConfig), false);
  assert.equal(isValidCustomCreditAmount('9007199254740992', validConfig), false);
  assert.equal(isValidCustomCreditAmount('50', { ...validConfig, customStep: 0 }), false);
  assert.equal(isValidCustomCreditAmount('50', { ...validConfig, customStep: -10 }), false);
  assert.equal(isValidCustomCreditAmount('50', { ...validConfig, customMaxCredits: 40 }), false);
});

test('wallet history combines badge batches without merging charges or counting holds', async () => {
  const { creditHistory } = await import('../src/features/ai-credits/utils/creditHistory.ts');
  const item = (id, kind, amount) => ({ id, kind, amount, createdAt: '2026-12-20T12:00:00Z' });
  const badge = item('a', 'achievement', 5);
  const rows = creditHistory([badge, badge, item('b', 'achievement', 5), item('c', 'reserve', -4),
    item('d', 'release', 4), item('e', 'charge', -2), item('f', 'charge', -2), item('g', 'charge', 0),
    item('h', 'refund', -3), item('i', 'achievement', 10)]);
  assert.deepEqual(rows.map(row => [row.amount, row.count]), [[10, 2], [-2, 1], [-2, 1], [-3, 1], [10, 1]]);
  assert.equal(badge.amount, 5);
});

test('local checkout accepts hosted sandbox sessions only, including Stripe g/pay', () => {
  assert.equal(isStripeCheckoutUrl('https://checkout.stripe.com/c/pay/cs_live_example', true), true);
  assert.equal(isStripeCheckoutUrl('https://checkout.stripe.com/c/pay/cs_test_example', true), false);
  for (const prefix of ['c', 'g']) {
    assert.equal(isStripeCheckoutUrl('https://checkout.stripe.com/' + prefix + '/pay/cs_test_example#details'), true);
  }
  for (const url of [null, 'invalid', 'http://checkout.stripe.com/c/pay/cs_test_example',
    'https://checkout.stripe.com/g/pay/cs_live_example', 'https://checkout.stripe.com.evil.example/c/pay/cs_test_example',
    'https://checkout.stripe.com@evil.example/g/pay/cs_test_example']) {
    assert.equal(isStripeCheckoutUrl(url), false);
  }
});

test('billing management opens only Stripe hosted portal sessions', () => {
  assert.equal(isStripePortalUrl('https://billing.stripe.com/p/session/test_example'), true);
  assert.equal(isStripePortalUrl('https://billing.stripe.com/p/test_example'), true);
  for (const value of [null, 'bad', 'https://billing.stripe.com/p/session/',
    'https://billing.stripe.com/p/login/abc', 'http://billing.stripe.com/p/session/abc',
    'https://billing.stripe.com.other.example/p/session/abc', 'https://billing.stripe.com@other.example/p/session/abc']) {
    assert.equal(isStripePortalUrl(value), false);
  }
});

test('Stripe-only checkout skips unavailable defaults without hiding native plans', () => {
  const plans = [{ key: 'annual' }, { key: 'monthly' }];
  const offers = [{ sku: 'starter' }, { sku: 'monthly' }];
  const selected = checkoutChoices(plans, 'annual', offers, true);
  assert.deepEqual(selected.visible, [plans[1]]);
  assert.equal(selected.current, 'monthly');
  assert.equal(selected.offer, offers[1]);
  assert.equal(checkoutChoices(plans, 'annual', [], false).current, 'annual');
  assert.equal(checkoutChoices(plans, 'annual', [offers[0]], true).offer, undefined);
  assert.equal(checkoutChoices(plans, 'annual', [], true).visible.length, 0);
});

test('only a confirmed purchase resumes the interrupted editor, with or without a wallet deep link', async () => {
  const { checkoutReturnDepth } = await import('../src/features/subscription/utils/checkoutOptions.ts');
  const course = ['education/word-list-import', 'buy-ai-credits', 'ai-credits'];
  assert.equal(checkoutReturnDepth(course, 'paid'), 2);
  assert.equal(checkoutReturnDepth(['palaces/create-room', 'premium'], 'paid'), 1);
  assert.equal(checkoutReturnDepth(['(tabs)', 'premium', 'ai-credits'], 'paid'), 0);
  assert.equal(checkoutReturnDepth(['ai-credits'], 'paid'), 0);
  assert.equal(checkoutReturnDepth(['profile', 'premium', 'ai-credits'], 'paid'), 2);
  assert.equal(checkoutReturnDepth(['profile', 'buy-ai-credits'], 'paid'), 1);
  assert.equal(checkoutReturnDepth(['profile', 'ai-credits', 'premium', 'ai-credits'], 'paid'), 2);
  assert.equal(checkoutReturnDepth(['profile', 'premium'], 'pending'), 0);
  for (const status of ['pending', 'open', 'refunded', 'payment_failed']) {
    assert.equal(checkoutReturnDepth(course, status), 0);
  }
});

test('plan summary distinguishes billing problems, trials, nonrenewing members and an unknown plan', async () => {
  const { planSummary, membershipChanging } = await import('../src/features/subscription/utils/planSummary.ts');
  assert.equal(membershipChanging({ isPremium: false }, true), true);
  assert.equal(membershipChanging({ isPremium: true }, false), true);
  assert.equal(membershipChanging({ isPremium: true }, true), false);
  assert.equal(planSummary(), 'unknown');
  assert.equal(planSummary(undefined, false), 'free');
  assert.equal(planSummary({ isPremium: true, autoRenew: false, status: 'canceled' }), 'active');
  assert.equal(planSummary({ isPremium: true, autoRenew: false, expiresAt: '2027-02-28', status: 'canceled' }), 'ending');
  assert.equal(planSummary({ isPremium: true, autoRenew: true, expiresAt: '2027-02-28' }), 'active');
  assert.equal(planSummary({ isPremium: true, status: 'trialing' }), 'trial');
  assert.equal(planSummary({ isPremium: false, status: 'expired' }, true), 'free');
  assert.equal(planSummary({ isPremium: false, status: 'past_due' }), 'payment');
  assert.equal(planSummary({ isPremium: false, status: 'disputed' }), 'payment');
});
