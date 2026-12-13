import assert from 'node:assert/strict';
import test from 'node:test';
import { roomSpotCenter } from '../src/features/palace-scenes/utils/roomSpotPosition.ts';

test('room edge landmarks keep their entire touch target inside the displayed room', () => {
  assert.equal(roomSpotCenter(0, 300), 22);
  assert.equal(roomSpotCenter(1, 300), 278);
  assert.equal(roomSpotCenter(0.5, 300), 150);
  assert.equal(roomSpotCenter(0.1, 30), 15);
});
import { hasValidWordRoomPrefix, resolveWordRoomLoci, selectedWordRoom, wordRoomRevision } from '../src/features/education/utils/wordRoomPlacement.ts';
import { buildPalaceMemorySetRequest } from '../src/features/palace-scenes/utils/palaceMemorySetRequest.ts';
import { wordRoomSaveError } from '../src/features/education/utils/wordRoomSaveError.ts';
import { parseWordRoomDraft, saveWithRecoverableWordRoomIdentity } from '../src/features/education/utils/wordRoomDraft.ts';
import { createWordRoomWriteQueue } from '../src/features/education/utils/wordRoomWriteQueue.ts';

test('saves the landmarks selected for each word in word order', () => {
  const loci = [{ id: 'door', name: 'Door' }, { id: 'table', name: 'Table' }];
  const ordered = resolveWordRoomLoci(['apple', 'cat'], { apple: 'table', cat: 'door' }, loci);
  const request = buildPalaceMemorySetRequest({ title: 'Words', goalType: 'custom', sceneId: 'room',
    items: [{ answer: 'Apple', hint: 'Fruit' }, { answer: 'Cat', hint: 'Animal' }], loci: ordered,
    associations: ['Imagine Apple at the Table!', 'Imagine Cat at the Door!'] });
  assert.deepEqual(request.techniquePlan.palaceBindings.map(binding => [binding.itemPosition, binding.locusId]), [[1, 'table'], [2, 'door']]);
  assert.deepEqual(request.items.map(item => [item.answer, item.hint]), [['Apple', 'Fruit'], ['Cat', 'Animal']]);
  assert.deepEqual(request.techniquePlan.palaceBindings.map(binding => binding.associationText),
    ['Imagine Apple at the Table!', 'Imagine Cat at the Door!']);
});

test('rejects incomplete, stale and duplicate landmark selections', () => {
  const loci = [{ id: 'door' }, { id: 'table' }];
  assert.equal(resolveWordRoomLoci(['a', 'b'], { a: 'door' }, loci), undefined);
  assert.equal(resolveWordRoomLoci(['a', 'b'], { a: 'door', b: 'gone' }, loci), undefined);
  assert.equal(resolveWordRoomLoci(['a', 'b'], { a: 'door', b: 'door' }, loci), undefined);
});

test('does not silently switch an unavailable selected room', () => {
  const rooms = [{ id: 'room-a' }, { id: 'room-b' }];
  assert.equal(selectedWordRoom(rooms)?.id, 'room-a');
  assert.equal(selectedWordRoom(rooms, 'room-b')?.id, 'room-b');
  assert.equal(selectedWordRoom(rooms, 'removed-or-too-small'), undefined);
  assert.equal(selectedWordRoom([], 'room-a'), undefined);
});

test('placement errors suggest a safe next step without exposing server content', () => {
  assert.match(wordRoomSaveError({ code: 'ERR_NETWORK' }, true), /网络/);
  assert.match(wordRoomSaveError({ response: { status: 404 } }, false), /room or folder/);
  assert.doesNotMatch(wordRoomSaveError({ response: { status: 500, data: { message: 'private content' } } }, false), /private content/);
});

test('placement revision changes when a word or room version changes', () => {
  const scene = { id: 'room', version: 1 };
  const words = [{ id: 'a', position: 1, primary: 'apple', secondary: 'fruit' }];
  const revision = wordRoomRevision(scene, words);
  assert.equal(revision, wordRoomRevision({ ...scene }, words.map(word => ({ ...word }))));
  assert.notEqual(revision, wordRoomRevision({ ...scene, version: 2 }, words));
  assert.notEqual(revision, wordRoomRevision(scene, [{ ...words[0], primary: 'pear' }]));
  assert.notEqual(revision, wordRoomRevision(scene, [{ ...words[0], secondary: 'tree' }]));
});

test('restores only structurally valid drafts and checks the placement prefix', () => {
  const draft = { revision: 'revision', placements: { a: 'door' }, associations: { a: 'A at door' },
    clientCreateId: 'attempt', requestFingerprint: 'a'.repeat(64) };
  assert.deepEqual(parseWordRoomDraft(JSON.stringify(draft)), draft);
  const items = [{ id: 'a' }, { id: 'b' }];
  const loci = [{ id: 'door' }, { id: 'table' }];
  assert.equal(hasValidWordRoomPrefix(items, draft.placements, loci), true);
  assert.equal(hasValidWordRoomPrefix(items, { b: 'door' }, loci), false);
  assert.equal(hasValidWordRoomPrefix(items, { a: 'missing' }, loci), false);
  assert.equal(parseWordRoomDraft(JSON.stringify({ ...draft, requestFingerprint: 'invalid' })), null);
  assert.equal(parseWordRoomDraft(JSON.stringify({ ...draft, placements: { a: 'door', b: 'door' }, associations: { a: 'x', b: 'y' } })), null);
});

test('draft writes finish in order, and a failed write does not block a later clear', async () => {
  const queue = createWordRoomWriteQueue();
  const events = [];
  let release;
  const first = queue.enqueue('draft', async () => {
    events.push('write-start');
    await new Promise(resolve => { release = resolve; });
    events.push('write-end');
  });
  const second = queue.enqueue('draft', async () => { events.push('clear'); });
  const other = queue.enqueue('other', async () => { events.push('other'); });
  await other;
  assert.deepEqual(events, ['write-start', 'other']);
  release();
  await Promise.all([first, second, queue.wait('draft')]);
  assert.deepEqual(events, ['write-start', 'other', 'write-end', 'clear']);
  await assert.rejects(queue.enqueue('draft', async () => { throw new Error('storage'); }));
  await queue.enqueue('draft', async () => { events.push('recovered'); });
  assert.equal(events.at(-1), 'recovered');
});

test('a failed draft write or account switch prevents creation; retry retains the same identity', async () => {
  const draft = { revision: 'v1', placements: { word: 'door' }, associations: { word: 'at door' }, clientCreateId: 'same-id', requestFingerprint: 'a'.repeat(64) };
  const events = [];
  const submit = async () => { events.push(`submit:${draft.clientCreateId}`); return 'created'; };
  await assert.rejects(saveWithRecoverableWordRoomIdentity(draft, { write: async () => { throw new Error('disk'); } }, () => true, submit));
  assert.deepEqual(events, []);
  assert.equal(await saveWithRecoverableWordRoomIdentity(draft, { write: async () => events.push('persist') }, () => false, submit), undefined);
  assert.deepEqual(events, ['persist']);
  assert.equal(await saveWithRecoverableWordRoomIdentity(draft, { write: async () => events.push('persist') }, () => true, submit), 'created');
  assert.deepEqual(events, ['persist', 'persist', 'submit:same-id']);
});

import { restoreCourseRoom } from '../src/features/education/utils/wordRoomPlacement.ts';

test('reuses course placements by saved position and rejects changed words or missing landmarks', () => {
  const room = { id: 'room', spots: [{ id: 'window' }] };
  const memory = { items: [{ id: 'm', position: 1, answer: 'sun' }],
    techniquePlan: { palaceSceneId: 'room', palaceBindings: [{ memoryItemId: 'm', locusId: 'window', associationText: 'light' }] } };
  const items = [{ id: 'word', primary: 'sun' }];
  assert.deepEqual(restoreCourseRoom(items, room, memory), { placements: { word: 'window' }, associations: { word: 'light' } });
  assert.equal(restoreCourseRoom(items, { ...room, spots: [] }, memory), undefined);
  assert.equal(restoreCourseRoom([{ id: 'word', primary: 'star' }], room, memory), undefined);
});
