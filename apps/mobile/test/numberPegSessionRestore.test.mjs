import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveNumberPegSessionRestore } from '../src/features/number-peg/utils/resolveNumberPegSessionRestore.ts';
import { buildNumberPegMemorySetRequests } from '../src/features/number-peg/utils/buildNumberPegMemorySetRequests.ts';
import { isValidNumberPegSessionSnapshot } from '../src/features/number-peg/utils/isValidNumberPegSessionSnapshot.ts';

const memorySet = {
  id: 'memory-1',
  version: 4,
  goalType: 'ordered-list',
  items: [
    { id: 'item-1', answer: 'Apple' },
    { id: 'item-2', answer: 'Pear' },
  ],
};

const snapshot = (overrides = {}) => ({
  memorySetId: memorySet.id,
  memorySetVersion: memorySet.version,
  tab: 'recall',
  questionIndex: 0,
  questionOrder: ['item-1', 'item-2'],
  clientAttemptId: 'attempt-1',
  startedAt: '2026-11-28T09:00:00.000Z',
  startedAtMs: 1000,
  questionStartedAtMs: 2000,
  responses: [],
  score: 0,
  savedAt: '2026-11-28T09:01:00.000Z',
  ...overrides,
});

test('validates the complete persisted session shape before restoration', () => {
  assert.equal(isValidNumberPegSessionSnapshot(snapshot(), memorySet.id), true);
  assert.equal(isValidNumberPegSessionSnapshot(snapshot({ tab: 'unknown' }), memorySet.id), false);
  assert.equal(isValidNumberPegSessionSnapshot(snapshot({ startedAtMs: Number.NaN }), memorySet.id), false);
  assert.equal(isValidNumberPegSessionSnapshot(snapshot({ feedback: 'pending' }), memorySet.id), false);
  assert.equal(isValidNumberPegSessionSnapshot(snapshot({ responses: [{ memoryItemId: 'item-1' }] }), memorySet.id), false);
  assert.equal(isValidNumberPegSessionSnapshot(snapshot(), 'another-memory'), false);
});

test('starts a fresh ordered round when a saved session belongs to an old memory-set version', () => {
  const result = resolveNumberPegSessionRestore(
    memorySet,
    snapshot({ memorySetVersion: 3 }),
    { startInRecall: false },
  );

  assert.deepEqual(result, { kind: 'fresh', questionOrder: ['item-1', 'item-2'] });
});

test('resumes the saved queue and restores a correct answer awaiting continuation', () => {
  const result = resolveNumberPegSessionRestore(
    memorySet,
    snapshot({ responses: [{ memoryItemId: 'item-1', isCorrect: true, attemptCount: 1 }] }),
    { startInRecall: false },
  );

  assert.equal(result.kind, 'restored');
  if (result.kind !== 'restored') return;
  assert.deepEqual(result.session.questionOrder, ['item-1', 'item-2']);
  assert.equal(result.session.feedback, 'correct');
  assert.equal(result.session.answer, 'Apple');
});

test('a guided recall entry discards a saved scene tour and starts at recall', () => {
  const result = resolveNumberPegSessionRestore(
    memorySet,
    snapshot({ tab: 'scenes' }),
    { startInRecall: true },
  );

  assert.deepEqual(result, {
    kind: 'fresh',
    questionOrder: ['item-1', 'item-2'],
    tab: 'recall',
  });
});

const scene = (answer, associationSource = 'suggested') => ({
  answer,
  sceneText: `Story for ${answer}`,
  recipe: {
    schemaVersion: 1,
    associationSource,
    caption: `Story for ${answer}`,
    actionPreset: 'bounce',
    sensoryBoosters: [],
    anchorSnapshot: {
      pegNumber: 1,
      catalogueVersion: 'test-v1',
      keyword: 'candle',
      image: '🕯️',
      description: 'A candle',
    },
  },
});

test('splits memory requests at unlocked capacity and keeps each story with its answer', () => {
  const scenes = [scene('Apple'), scene('Pear', 'user-written'), scene('Plum')];
  const requests = buildNumberPegMemorySetRequests({
    title: 'Fruit',
    goalType: 'ordered-list',
    items: ['Apple', 'Pear', 'Plum'],
    scenes,
    unlockedPegCount: 2,
    memoryFolderId: 'folder-1',
    description: 'Study fruit',
    emoji: '🍎',
  });

  assert.equal(requests.length, 2);
  assert.deepEqual(requests.map((request) => request.title), ['Fruit · 1/2', 'Fruit · 2/2']);
  assert.deepEqual(requests.map((request) => request.items.map((item) => item.answer)), [
    ['Apple', 'Pear'],
    ['Plum'],
  ]);
  assert.deepEqual(requests.map((request) => request.techniquePlan.pegBindings.map((binding) => binding.itemPosition)), [
    [1, 2],
    [1],
  ]);
  assert.equal(requests[0].techniquePlan.pegBindings[1].sceneRecipe, scenes[1].recipe);
  assert.equal(requests[0].techniquePlan.pegBindings[1].isCustomScene, true);
  assert.equal(requests[0].memoryFolderId, 'folder-1');
  assert.equal(requests[0].description, 'Study fruit');
  assert.equal(requests[0].emoji, '🍎');
});

test('builds a single spelling request with a suggested title and edit version', () => {
  const [request] = buildNumberPegMemorySetRequests({
    title: ' ',
    goalType: 'spelling',
    items: ['planet'],
    scenes: [scene('planet')],
    unlockedPegCount: 0,
    expectedVersion: 7,
  });

  assert.equal(request.title, 'Spelling practice · planet');
  assert.equal(request.items[0].prompt, 'Spell item 1');
  assert.equal(request.expectedVersion, 7);
  assert.equal(request.techniquePlan.pegBindings[0].pegNumber, 1);
});

test('does not build an empty request batch', () => {
  assert.deepEqual(buildNumberPegMemorySetRequests({
    title: 'Empty',
    goalType: 'custom',
    items: [],
    scenes: [],
    unlockedPegCount: 10,
  }), []);
});
