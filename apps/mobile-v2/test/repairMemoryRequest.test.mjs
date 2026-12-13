import test from 'node:test';
import assert from 'node:assert/strict';
import { repairMemoryRequest } from '../src/features/education/utils/repairMemoryRequest.ts';

const base = { id: 'memory', title: 'Saved', goalType: 'spelling', techniqueKey: 'palace', status: 'draft', visibility: 'private', version: 4, items: [], techniquePlan: null };

test('adds words to an empty draft without changing its identity or version', () => {
  const request = repairMemoryRequest(base, {}, 'apple\npear');
  assert.equal(request.expectedVersion, 4);
  assert.deepEqual(request.items.map(item => [item.position, item.answer]), [[1, 'apple'], [2, 'pear']]);
  assert.equal(repairMemoryRequest(base, {}, ' \n'), null);
});

test('fills only missing answers and preserves item positions and room associations', () => {
  const memory = { ...base, items: [{ id: 'one', position: 2, prompt: 'fruit', answer: '', hint: 'red' },
    { id: 'two', position: 5, prompt: 'animal', answer: 'cat' }], techniquePlan: { schemaVersion: 1, palaceSceneId: 'room', pegBindings: [],
      palaceBindings: [{ memoryItemId: 'one', locusId: 'chair', associationText: 'on chair', isCustomScene: true, sceneAssetUrl: '/asset' }] } };
  assert.equal(repairMemoryRequest(memory, {}, ''), null);
  const request = repairMemoryRequest(memory, { one: 'apple' }, 'ignored');
  assert.deepEqual(request.items.map(item => [item.position, item.answer]), [[2, 'apple'], [5, 'cat']]);
  assert.equal(request.items[0].hint, 'red');
  assert.deepEqual(request.techniquePlan.palaceBindings[0], { itemPosition: 2, locusId: 'chair', associationText: 'on chair', isCustomScene: true, sceneAssetUrl: '/asset' });
  assert.equal(repairMemoryRequest({ ...memory, techniquePlan: { ...memory.techniquePlan, palaceBindings: [{ memoryItemId: 'missing' }] } }, { one: 'apple' }, ''), null);
});
