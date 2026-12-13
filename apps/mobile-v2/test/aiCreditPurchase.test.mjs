import assert from 'node:assert/strict';
import test from 'node:test';
import { isValidCustomCreditAmount } from '../src/features/ai-credits/utils/aiCreditPurchase.ts';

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
