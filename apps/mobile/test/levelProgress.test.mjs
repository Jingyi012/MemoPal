import test from 'node:test';
import assert from 'node:assert/strict';
import { getLevelProgressMetrics, xpProgress } from '../src/features/gamification/shared/utils/levelProgress.ts';

test('calculates level progress within the current XP window', () => {
  assert.deepEqual(getLevelProgressMetrics(30, 70), {
    isMaxLevel: false,
    levelWindowXp: 100,
    progress: 30,
  });
});

test('clamps invalid negative inputs and treats a completed level as full progress', () => {
  assert.deepEqual(getLevelProgressMetrics(-5, 20), {
    isMaxLevel: false,
    levelWindowXp: 20,
    progress: 0,
  });
  assert.deepEqual(getLevelProgressMetrics(12, 0), {
    isMaxLevel: true,
    levelWindowXp: 12,
    progress: 100,
  });
});

test('changing the XP target refreshes both level and remaining XP without awarding points', () => {
  assert.equal(xpProgress(595, 101).remaining, 11);
  assert.equal(xpProgress(610, 101).currentLevel, 7);
  assert.equal(xpProgress(610, 101).remaining, 97);
  assert.equal(xpProgress(610, 100).remaining, 90);
  assert.equal(xpProgress(600, 100).earned, 0);
  assert.equal(xpProgress(600, 0), null);
});
