import assert from 'node:assert/strict';
import test from 'node:test';
import { isValidPalaceSessionSnapshot } from '../src/features/palace-scenes/utils/isValidPalaceSessionSnapshot.ts';

const snapshot = (overrides = {}) => ({
  memorySetId: 'memory-1',
  memorySetVersion: 4,
  mode: 'recall',
  activeIndex: 0,
  recallOrder: ['item-1'],
  feedback: null,
  score: 0,
  clientAttemptId: 'attempt-1',
  startedAt: '2026-11-29T09:00:00.000Z',
  startedAtMs: 1000,
  questionStartedAtMs: 2000,
  responses: [],
  savedAt: '2026-11-29T09:01:00.000Z',
  ...overrides,
});

test('accepts a valid Palace session and optional legacy fields', () => {
  assert.equal(isValidPalaceSessionSnapshot(snapshot(), 'memory-1'), true);
  assert.equal(isValidPalaceSessionSnapshot(snapshot({ mode: 'browse', recallOrder: undefined, feedback: undefined }), 'memory-1'), true);
});

test('rejects malformed session state before restoration', () => {
  assert.equal(isValidPalaceSessionSnapshot(snapshot(), 'another-memory'), false);
  assert.equal(isValidPalaceSessionSnapshot(snapshot({ mode: 'unknown' }), 'memory-1'), false);
  assert.equal(isValidPalaceSessionSnapshot(snapshot({ activeIndex: -1 }), 'memory-1'), false);
  assert.equal(isValidPalaceSessionSnapshot(snapshot({ startedAt: 'yesterday' }), 'memory-1'), false);
  assert.equal(isValidPalaceSessionSnapshot(snapshot({ questionStartedAtMs: Number.NaN }), 'memory-1'), false);
  assert.equal(isValidPalaceSessionSnapshot(snapshot({ responses: [{ memoryItemId: 'item-1', isCorrect: true }] }), 'memory-1'), false);
  assert.equal(isValidPalaceSessionSnapshot(snapshot({ score: -1 }), 'memory-1'), false);
  assert.equal(isValidPalaceSessionSnapshot(null, 'memory-1'), false);
});
