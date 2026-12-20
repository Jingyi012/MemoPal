import test from 'node:test';
import assert from 'node:assert/strict';
import { rewardText } from '../src/features/referral/utils/rewards.ts';

test('invite rewards omit empty benefits and preserve historical XP', () => {
  assert.equal(rewardText(30, 0, false), '30 AI credits');
  assert.equal(rewardText(0, 0, true), '');
  assert.equal(rewardText(0, 1, false), '1 Premium day');
  assert.equal(rewardText(0, 2, true, 40), '40 XP + 2 天会员');
  assert.equal(rewardText(1, 3, true), '1 AI 积分 + 3 天会员');
});
