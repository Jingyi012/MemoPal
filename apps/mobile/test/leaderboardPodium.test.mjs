import test from 'node:test';
import assert from 'node:assert/strict';
import { rankedEntries } from '../src/features/leaderboard/utils/leaderboardPodium.ts';

const peer = { rank: 1, alias: 'Bee', score: 5, isCurrentUser: false };

test('standings preserve tied aliases and show the learner first among equals', () => {
  const entries = Object.freeze([peer, { ...peer, alias: 'Sky' }]);
  const rows = rankedEntries(entries, 1, 5);
  assert.deepEqual(rows.map(row => row.alias), ['', 'Bee', 'Sky']);
  assert.equal(rows[0].isCurrentUser, true);
});

test('standings include an absent learner outside the leading ranks exactly once', () => {
  const rows = rankedEntries([peer], 42, 1);
  assert.deepEqual(rankedEntries(rows, 42, 1).map(row => row.rank), [1, 42]);
});

test('standings do not invent scores or empty podium slots', () => {
  assert.deepEqual(rankedEntries([], null, 0), []);
  assert.deepEqual(rankedEntries([peer], null, 0), [peer]);
});
