import assert from 'node:assert/strict';
import test from 'node:test';
import { createPersonalWordCursorWriter } from '../src/features/education/utils/personalWordCursorWriter.ts';

const position = gameStep => ({ objectiveId: 'objective', readingPosition: 0, readingFinished: true, gameStep, gameVersion: 1, items: [{ id: 'word', position: 1, contentVersion: 1 }] });
const tick = () => new Promise(resolve => setImmediate(resolve));

test('retries the same uncertain write before sending the newest position with the returned version', async () => {
  const requests = []; const statuses = []; let fail = true;
  const writer = createPersonalWordCursorWriter(4, async request => {
    requests.push(request);
    if (fail) { fail = false; throw new Error('connection lost'); }
    return { ...request, version: request.expectedVersion + 1, contentCurrent: true };
  }, status => statuses.push(status));
  writer.update(position(1));
  await tick();
  writer.update(position(2));
  assert.equal(requests.length, 1);
  writer.retry();
  await tick();
  assert.deepEqual(requests.map(({ gameStep, expectedVersion }) => [gameStep, expectedVersion]), [[1, 4], [1, 4], [2, 5]]);
  assert.deepEqual(statuses, ['saving', 'error', 'saving', 'saving', 'idle']);
});

test('does not overwrite another device after a version conflict', async () => {
  const requests = []; const statuses = [];
  const writer = createPersonalWordCursorWriter(1, async request => {
    requests.push(request);
    throw { response: { status: 409 } };
  }, status => statuses.push(status));
  writer.update(position(1)); await tick();
  writer.update(position(2)); writer.retry(); await tick();
  assert.equal(requests.length, 1);
  assert.equal(statuses.at(-1), 'conflict');
  writer.dispose();
});
