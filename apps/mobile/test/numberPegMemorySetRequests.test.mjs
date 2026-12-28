import assert from 'node:assert/strict';
import test from 'node:test';
import { buildNumberPegMemorySetRequests } from '../src/features/number-peg/utils/buildNumberPegMemorySetRequests.ts';

test('split Number Peg creates receive a stable client ID per chunk', () => {
  const items = ['one', 'two', 'three'];
  const scenes = items.map((answer, index) => ({
    answer,
    sceneText: `scene ${index + 1}`,
    recipe: { associationSource: 'user-written' },
  }));

  const requests = buildNumberPegMemorySetRequests({
    title: 'Count',
    goalType: 'custom',
    items,
    scenes,
    unlockedPegCount: 2,
    clientCreateId: 'operation-id',
  });

  assert.deepEqual(requests.map(({ clientCreateId }) => clientCreateId), [
    'operation-id:1',
    'operation-id:2',
  ]);
  assert.deepEqual(requests.map(({ items: chunk }) => chunk.map(({ answer }) => answer)), [
    ['one', 'two'],
    ['three'],
  ]);
});
