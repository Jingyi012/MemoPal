import assert from 'node:assert/strict';
import test from 'node:test';
import { getMilestoneCopy, milestoneAccountProgress, lockedMilestoneIds, newlyEarned } from '../src/features/gamification/shared/utils/milestoneDisplay.ts';

test('uses the same account counters as milestone evaluation and bounds progress', () => {
  const user = { level: 4, totalXp: 650, stats: { lessonsCompleted: 3, wordsLearned: 9, currentStreak: 2, longestStreak: 7 } };
  for (const [conditionType, current] of Object.entries({
    level: 4, lessons_completed: 3, words_learned: 9, streak_days: 2, longest_streak: 7, xp_earned: 10, total_xp: 10,
  })) assert.deepEqual(milestoneAccountProgress({ conditionType, conditionValue: 10 }, user), { current, target: 10 });
});

test('keeps unavailable account progress distinct from zero', () => {
  const milestone = { conditionType: 'words_learned', conditionValue: 20 };
  assert.equal(milestoneAccountProgress(milestone, null), null);
  assert.equal(milestoneAccountProgress(milestone, { stats: undefined }), null);
  assert.deepEqual(milestoneAccountProgress(milestone, { stats: { wordsLearned: 0 } }), { current: 0, target: 20 });
});

test('uses translated built-in labels and keeps server-defined names for additional badges', () => {
  const translate = key => key;
  assert.equal(getMilestoneCopy({ key: 'first_recall' }, translate).title, 'firstRecallTitle');
  assert.deepEqual(getMilestoneCopy({ key: 'custom', title: 'Fox', description: 'Earn a fox badge' }, translate),
    { title: 'Fox', description: 'Earn a fox badge' });
});


test('administrator changes override the default translated badge', () => {
  const custom = { key: 'level_5', title: 'Pathfinder', description: 'Reach level 6.', conditionType: 'level', conditionValue: 6 };
  assert.deepEqual(getMilestoneCopy(custom, key => key), { title: 'Pathfinder', description: 'Reach level 6.' });
});

test('celebrates only server-confirmed changes from locked to earned', () => {
  const previous = [{ id: 'old', achievedAt: 'yesterday' }, { id: 'new' }, { id: 'removed' }, { id: 'pending' }];
  const current = [...previous.slice(0, 1), { id: 'new', achievedAt: 'today' },
    { id: 'removed', achievedAt: 'today', isDeleted: true }, { id: 'pending' }, { id: 'unknown', achievedAt: 'today' }];
  assert.deepEqual(newlyEarned(current, lockedMilestoneIds(previous)), [current[1]]);
  assert.deepEqual(newlyEarned(current, lockedMilestoneIds(current)), []);
  assert.deepEqual(newlyEarned(current, []), []);
});
