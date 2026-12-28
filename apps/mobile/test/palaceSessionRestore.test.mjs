import assert from 'node:assert/strict';
import test from 'node:test';
import { resolvePalaceSessionRestore } from '../src/features/palace-scenes/utils/resolvePalaceSessionRestore.ts';
import { buildNextPalaceRecallOrder, getPalaceQuestionHintCount, initialWordRecallItems } from '../src/features/palace-scenes/utils/palaceRecallQueue.ts';

test('initial word recall selects up to five items in lesson order without changing the full memory', () => {
  const items = [6, 2, 5, 1, 4, 3].map(position => ({ position }));
  assert.deepEqual(initialWordRecallItems(items).map(item => item.position), [1, 2, 3, 4, 5]);
  assert.deepEqual(items.map(item => item.position), [6, 2, 5, 1, 4, 3]);
  assert.equal(initialWordRecallItems(items.slice(0, 2)).length, 2);
});
import { canAdvancePalaceRecall, canCheckPalaceRecallAnswer, isCurrentPalaceSessionCompletion, isPalaceSessionReadyForRoute } from '../src/features/palace-scenes/utils/palaceSessionConcurrency.ts';

const memorySet = {
  id: 'memory-1',
  version: 4,
  items: [
    { id: 'item-1', answer: 'Apple' },
    { id: 'item-2', answer: 'Pear' },
  ],
};

const snapshot = (overrides = {}) => ({
  memorySetId: memorySet.id,
  memorySetVersion: memorySet.version,
  mode: 'recall',
  activeIndex: 0,
  recallOrder: ['item-1', 'item-2'],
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

test('restores the saved Palace recall order, position, feedback and response history', () => {
  const savedResponses = [{ memoryItemId: 'item-1', isCorrect: true, attemptCount: 1, responseMs: 500 }];
  const result = resolvePalaceSessionRestore(
    memorySet,
    snapshot({ activeIndex: 1, feedback: 'wrong', responses: savedResponses }),
    { startInRecall: false },
  );

  assert.deepEqual(result, {
    kind: 'restored',
    session: {
      mode: 'recall',
      activeIndex: 1,
      recallOrder: ['item-1', 'item-2'],
      feedback: 'wrong',
      clientAttemptId: 'attempt-1',
      startedAt: '2026-11-29T09:00:00.000Z',
      startedAtMs: 1000,
      questionStartedAtMs: 2000,
      responses: savedResponses,
    },
  });
});

test('maps an older browse session to the current walk mode', () => {
  const result = resolvePalaceSessionRestore(memorySet, snapshot({ mode: 'browse' }), { startInRecall: false });
  assert.equal(result.kind, 'restored');
  if (result.kind === 'restored') assert.equal(result.session.mode, 'walk');
});

test('starts a fresh recall when a guided recall opens a saved walkthrough', () => {
  assert.deepEqual(
    resolvePalaceSessionRestore(memorySet, snapshot({ mode: 'walk' }), { startInRecall: true }),
    { kind: 'fresh', mode: 'recall', recallOrder: [] },
  );
});

test('discards a session from an older memory version or invalid queue position', () => {
  assert.deepEqual(
    resolvePalaceSessionRestore(memorySet, snapshot({ memorySetVersion: 3 }), { startInRecall: false }),
    { kind: 'fresh', mode: 'walk', recallOrder: [] },
  );
  assert.deepEqual(
    resolvePalaceSessionRestore(memorySet, snapshot({ activeIndex: 2 }), { startInRecall: false }),
    { kind: 'fresh', mode: 'walk', recallOrder: [] },
  );
});

test('repeats a correctly recalled Palace item once when its answer used a hint', () => {
  assert.deepEqual(
    buildNextPalaceRecallOrder(['item-1', 'item-2'], 0, {
      memoryItemId: 'item-1', isCorrect: true, attemptCount: 1, responseMs: 300, hintCount: 1,
    }),
    ['item-1', 'item-2', 'item-1'],
  );
  assert.deepEqual(
    buildNextPalaceRecallOrder(['item-1', 'item-2'], 0, {
      memoryItemId: 'item-1', isCorrect: true, attemptCount: 1, responseMs: 300,
    }),
    ['item-1', 'item-2'],
  );
});

test('initial word recall remains five questions after a miss or hint', () => {
  const order = ['one', 'two', 'three', 'four', 'five'];
  const missed = { memoryItemId: 'one', isCorrect: false, attemptCount: 1, responseMs: 300 };
  const hinted = { ...missed, isCorrect: true, hintCount: 1 };
  assert.deepEqual(buildNextPalaceRecallOrder(order, 0, missed, true), order);
  assert.deepEqual(buildNextPalaceRecallOrder(order, 0, hinted, true), order);
  assert.deepEqual(buildNextPalaceRecallOrder(order, 0, missed), ['one', 'two', 'three', 'one', 'four', 'five']);
});

test('restores the active Palace question hint count and resets it for unanswered items', () => {
  const responses = [
    { memoryItemId: 'item-1', isCorrect: false, attemptCount: 0, responseMs: 0, hintCount: 2 },
  ];
  assert.equal(getPalaceQuestionHintCount('item-1', responses), 2);
  assert.equal(getPalaceQuestionHintCount('item-2', responses), 0);
  assert.equal(getPalaceQuestionHintCount(undefined, responses), 0);
});

test('keeps a Palace route gated until that route key has finished hydration', () => {
  assert.equal(isPalaceSessionReadyForRoute('memory-a:4', 'memory-a:4', true), true);
  assert.equal(isPalaceSessionReadyForRoute('memory-b:1', 'memory-a:4', true), false);
  assert.equal(isPalaceSessionReadyForRoute('memory-a:4', 'memory-a:4', false), false);
  assert.equal(isPalaceSessionReadyForRoute(null, null, true), false);
});

test('ignores a completion callback after the Palace route changes sessions', () => {
  assert.equal(isCurrentPalaceSessionCompletion('memory-1:4', 'memory-1:4'), true);
  assert.equal(isCurrentPalaceSessionCompletion('memory-1:4', 'memory-2:1'), false);
  assert.equal(isCurrentPalaceSessionCompletion('memory-1:4', null), false);
  assert.equal(isCurrentPalaceSessionCompletion(null, null), false);
});

test('Palace answer checking rejects empty and duplicate submissions while allowing an explicit forget action', () => {
  const base = { hasActiveItem: true, isFinishing: false, answer: 'Apple', forgot: false, isChecking: false };
  assert.equal(canCheckPalaceRecallAnswer(base), true);
  assert.equal(canCheckPalaceRecallAnswer({ ...base, answer: '  ' }), false);
  assert.equal(canCheckPalaceRecallAnswer({ ...base, forgot: true, answer: '' }), true);
  assert.equal(canCheckPalaceRecallAnswer({ ...base, isChecking: true }), false);
  assert.equal(canCheckPalaceRecallAnswer({ ...base, isFinishing: true }), false);
  assert.equal(canCheckPalaceRecallAnswer({ ...base, hasActiveItem: false }), false);
});

test('Palace recall advances once only after feedback and a stored response exist', () => {
  const base = { hasFeedback: true, hasResponse: true, isFinishing: false, isAdvancing: false };
  assert.equal(canAdvancePalaceRecall(base), true);
  assert.equal(canAdvancePalaceRecall({ ...base, isAdvancing: true }), false);
  assert.equal(canAdvancePalaceRecall({ ...base, hasResponse: false }), false);
  assert.equal(canAdvancePalaceRecall({ ...base, hasFeedback: false }), false);
  assert.equal(canAdvancePalaceRecall({ ...base, isFinishing: true }), false);
});
