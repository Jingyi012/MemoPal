import assert from 'node:assert/strict';
import test from 'node:test';
import { gardenPreview, plantStage, roomGrowth } from '../src/features/palace-scenes/utils/roomGrowth.ts';
import { roomWordPlacements } from '../src/features/palace-scenes/utils/roomWordPlacements.ts';
import { associationRequest, roomRequest } from '../src/features/palace-scenes/utils/memoRoomRequest.ts';
import { roomQualifier } from '../src/features/palace-scenes/utils/roomQualifier.ts';
import { latestPalaceRoomSummary } from '../src/features/memory-sets/utils/palaceRoomSummary.ts';
import { roomGalleryGroups } from '../src/features/palace-scenes/utils/roomGalleryGroups.ts';

test('room gallery groups owned rooms and used templates ahead of unused templates', () => {
  const own = { scene: { isTemplate: false } };
  const used = { scene: { isTemplate: true }, summary: { memoryCount: 2 } };
  const unused = { scene: { isTemplate: true } };
  const groups = roomGalleryGroups([unused, own, used]);
  assert.deepEqual(groups.yours, [own, used]);
  assert.deepEqual(groups.templates, [unused]);
});

test('finds the latest room without changing the returned list, including timestamp ties', () => {
  const rows = [{ sceneId: 'one', latestMemoryId: 'a', latestUpdatedAt: '2026-01-01T00:00:00Z' },
    { sceneId: 'two', latestMemoryId: 'b', latestUpdatedAt: '2026-01-01T00:00:00Z' }];
  assert.equal(latestPalaceRoomSummary(rows).sceneId, 'two');
  assert.equal(rows[0].sceneId, 'one');
  assert.equal(latestPalaceRoomSummary([]), undefined);
});

test('distinguishes personal rooms and same-name templates regardless of list order', () => {
  const starter = { id: 'palace-guest-living-room', name: 'Living Room', isTemplate: true };
  const other = { id: 'room-other', name: 'Living Room', isTemplate: true };
  const own = { id: 'my-room', name: 'Living Room', isTemplate: false };
  assert.equal(roomQualifier(own, [starter, other, own], 'en').key, 'roomsPersonal');
  assert.equal(roomQualifier(starter, [starter, other, own], 'en').key, 'roomCreatorStarterTemplate');
  assert.deepEqual(roomQualifier(other, [other, own, starter], 'en'), roomQualifier(other, [starter, other, own], 'en'));
  assert.equal(roomQualifier(other, [starter, other, own], 'en').key, 'roomCreatorTemplateNumber');
  assert.equal(roomQualifier(other, [other], 'en').key, 'roomsTemplate');
});

test('copying a template retains the landmark geometry and drops the original locus identity', () => {
  const locus = { id: 'source-location', position: 3, name: 'Desk', nameZh: '书桌', xPercent: 26, yPercent: 30, radiusPercent: 6 };
  const template = { imageUrl: '/assets/room.webp', description: 'Office', isPremium: true, loci: [locus] };
  const result = roomRequest(template, ' My room ', 'stable-room-request');
  assert.equal(result.name, 'My room');
  assert.equal(result.clientCreateId, 'stable-room-request');
  assert.equal(result.isPremium, false);
  assert.equal(result.imageUrl, template.imageUrl);
  assert.equal(result.loci[0].id, undefined);
  assert.equal(result.loci[0].nameZh, '书桌');
  assert.deepEqual([result.loci[0].position, result.loci[0].xPercent, result.loci[0].yPercent, result.loci[0].radiusPercent], [3, 26, 30, 6]);
});

test('copying the cropped starter maps landmarks to the same image position in a 4:3 room', () => {
  const template = { id: 'palace-guest-living-room', imageUrl: '/assets/palace-scenes/cozy-living-room.webp',
    description: '', loci: [{ id: 'spot', position: 1, name: 'Armchair', xPercent: 15, yPercent: 64, radiusPercent: 6 }] };
  const spot = roomRequest(template, 'My room', 'id').loci[0];
  assert.equal(spot.xPercent, 15);
  assert.ok(Math.abs(spot.yPercent - (100 / 18 + 64 * 8 / 9)) < 0.000001);
});

test('editing one association keeps item positions, media, visibility and the base version', () => {
  const memory = {
    title: 'Words', description: 'Example', version: 8, visibility: 'unlisted', techniqueKey: 'palace', status: 'ready',
    items: [{ id: 'first', position: 5, prompt: 'Fruit', answer: 'Apple', pronunciationAudioUrl: '/audio/apple.wav' },
      { id: 'second', position: 8, prompt: 'Animal', answer: 'Cat' }],
    techniquePlan: { schemaVersion: 1, palaceSceneId: 'room', palaceBindings: [
      { id: 'target', memoryItemId: 'second', associationText: 'Old cat', locusId: 'door', isCustomScene: true, sceneAssetUrl: '/assets/cat.webp' },
      { id: 'kept', memoryItemId: 'first', associationText: 'Apple story', locusId: 'desk', isCustomScene: false },
    ] },
  };
  const result = associationRequest(memory, 'target', ' New cat ');
  assert.equal(result.expectedVersion, 8);
  assert.equal(result.visibility, 'unlisted');
  assert.equal(result.items[0].pronunciationAudioUrl, '/audio/apple.wav');
  assert.deepEqual(result.techniquePlan.palaceBindings.map(({ itemPosition, associationText }) => [itemPosition, associationText]),
    [[8, 'New cat'], [5, 'Apple story']]);
  assert.equal(result.techniquePlan.palaceBindings[0].sceneAssetUrl, '/assets/cat.webp');
  assert.throws(() => associationRequest(memory, 'missing', 'Ignored'), /unavailable/);
});
import { roomMemorySelection, roomWordSets } from '../src/features/palace-scenes/utils/roomMemorySelection.ts';

test('room selection never substitutes another memory while the requested one loads or fails', () => {
  const first = { id: 'first', techniqueKey: 'palace', status: 'active', techniquePlan: { palaceSceneId: 'room' } };
  const target = { ...first, id: 'target' };
  assert.equal(roomMemorySelection('room', '', [first], undefined, false).memory, first);
  assert.equal(roomMemorySelection('room', 'target', [first], undefined, true).state, 'loading');
  assert.equal(roomMemorySelection('room', 'target', [first], undefined, false).state, 'unavailable');
  assert.equal(roomMemorySelection('room', 'target', [first], target, false).memory, target);
  assert.equal(roomMemorySelection('room', 'target', [target], { ...target, status: 'archived' }, false).state, 'unavailable');
  assert.equal(roomMemorySelection('room', 'target', [first], { ...target, techniquePlan: { palaceSceneId: 'other' } }, false).state, 'unavailable');
  assert.equal(roomMemorySelection('room', 'target', [first], { ...target, status: 'archived' }, false, target).memory, target);
  assert.equal(roomMemorySelection('room', '', [first], undefined, true, target).memory, target);
});

test('the gallery preserves templates with duplicate names and more than four entries', () => {
  const templates = Array.from({ length: 7 }, (_, id) => ({ scene: { id, isTemplate: true, name: 'Home' } }));
  assert.deepEqual(roomGalleryGroups(templates).templates, templates);
});

test('room switcher retains an off-page selection and prefers paged data once loaded', () => {
  const first = { id: 'one' };
  const target = { id: 'two' };
  const updated = { ...target, title: 'Updated' };
  assert.deepEqual(roomWordSets([first], target), [target, first]);
  assert.deepEqual(roomWordSets([first, updated, updated], target), [first, updated]);
  assert.deepEqual(roomWordSets([]), []);
});

test('room maps number placed words in lesson order, skipping missing landmarks', () => {
  const loci = [{ id: 'door' }, { id: 'window' }];
  const items = [{ id: 'a', position: 3 }, { id: 'b', position: 1 }, { id: 'c', position: 2 }];
  const palaceBindings = [
    { memoryItemId: 'a', locusId: 'door' },
    { memoryItemId: 'b', locusId: 'window' },
    { memoryItemId: 'c', locusId: 'gone' },
  ];
  const placed = roomWordPlacements(loci, { items, techniquePlan: { palaceBindings } });
  assert.deepEqual(placed.map(({ locus }) => locus.id), ['window', 'door']);
  assert.equal(items[0].id, 'a');
  assert.deepEqual(roomWordPlacements(loci), []);
});

test('the garden follows the selected room and prioritizes due words needing another recall', () => {
  const bloom = { memoryItemId: 'a', remainingRecalls: 0, isDue: true };
  const missed = { memoryItemId: 'b', remainingRecalls: 2, needsRelearning: true, isDue: true };
  const other = { memoryItemId: 'c', remainingRecalls: 0 };
  const growth = roomGrowth([bloom, missed, other], ['a', 'b']);
  assert.equal(gardenPreview([...growth.byId.values()]).title, 'firstBloom');
  assert.equal(growth.focus, 'b');
  assert.equal(growth.byId.has('c'), false);
  assert.equal(roomGrowth([], ['a']).byId.size, 0);
});

test('garden growth follows confirmed stages, including missed and maintenance reviews', () => {
  const stage = (completedStages, remainingRecalls, needsRelearning = false) =>
    plantStage({ completedStages, remainingRecalls, needsRelearning, isDue: true });
  assert.deepEqual([1, 2, 3, 4, 5].map(n => stage(n, 5 - n)), ['sprout', 'bud', 'bud', 'bud', 'flower']);
  assert.equal(stage(5, 2, true), 'sprout');
  assert.equal(stage(5, 1), 'bud');
  assert.equal(stage(5, 0), 'flower');
});

test('a late flower stays visible in a long garden without reordering the lesson', () => {
  const items = Array.from({ length: 6 }, (_, index) => ({
    memoryItemId: String(index), completedStages: index, remainingRecalls: 5 - index,
  }));
  const preview = gardenPreview(items);
  assert.equal(preview.title, 'firstBloom');
  assert.equal(gardenPreview([]).title, null);
  assert.equal(gardenPreview(items.slice(0, 2)).title, 'planter');
  assert.equal(gardenPreview(items.slice(0, 4)).title, 'gardener');
  assert.equal(gardenPreview(items.slice(-1)).title, 'fullBloom');
  assert.deepEqual(preview.groups.map(group => [group.stage, group.count]), [['sprout', 2], ['bud', 3], ['flower', 1]]);
  assert.equal(gardenPreview(Array(100).fill(items[0])).groups.length, 1);
  assert.equal(items[0].memoryItemId, '0');
});
