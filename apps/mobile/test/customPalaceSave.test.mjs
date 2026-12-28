import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCustomPalaceRequest } from '../src/features/palace-scenes/utils/customPalaceSave.ts';

const loci = [{ position: 1, name: 'Door', xPercent: 25, yPercent: 30, radiusPercent: 5 }];

test('custom Palace create requests trim text and carry the retry identity', () => {
  const request = buildCustomPalaceRequest({
    name: '  Home  ',
    description: '  A place  ',
    imageUrl: 'https://media.example/room.jpg',
    loci,
    clientCreateId: 'create-id',
  });

  assert.deepEqual(request, {
    name: 'Home',
    description: 'A place',
    imageUrl: 'https://media.example/room.jpg',
    status: 'published',
    isPremium: false,
    loci,
    clientCreateId: 'create-id',
  });
});

test('custom Palace update requests use the expected scene version', () => {
  const request = buildCustomPalaceRequest({
    sceneId: 'scene-1',
    name: 'Home',
    description: '',
    imageUrl: 'https://media.example/room.jpg',
    loci,
    sceneVersion: 7,
    clientCreateId: 'unused-create-id',
  });

  assert.equal(request.expectedVersion, 7);
  assert.equal(request.clientCreateId, undefined);
  assert.equal(request.name, 'Home');
});
