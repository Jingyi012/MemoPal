import assert from 'node:assert/strict';
import test from 'node:test';
import { mapLocalhostForPlatform } from '../src/utils/network/localhostMapping.ts';
import { resolveMediaPath } from '../src/utils/mediaUrlResolver.ts';

test('Android maps a loopback Metro host to the emulator host bridge', () => {
  assert.equal(
    mapLocalhostForPlatform('http://localhost:5080/', 'android', '127.0.0.1', true),
    'http://10.0.2.2:5080',
  );
  assert.equal(
    mapLocalhostForPlatform('http://127.0.0.1:5080/', 'android', 'localhost', true),
    'http://10.0.2.2:5080',
  );
});

test('Android keeps an externally reachable Metro host for local development', () => {
  assert.equal(
    mapLocalhostForPlatform('http://localhost:5080/', 'android', '192.168.1.20', true),
    'http://192.168.1.20:5080',
  );
});

test('web, iOS, and production keep their existing localhost behavior', () => {
  assert.equal(mapLocalhostForPlatform('http://localhost:5080/', 'web', null, true), 'http://localhost:5080');
  assert.equal(mapLocalhostForPlatform('http://localhost:5080/', 'ios', 'localhost', true), 'http://localhost:5080');
  assert.equal(mapLocalhostForPlatform('http://localhost:5080/', 'android', null, false), 'http://localhost:5080');
});

test('room media keeps bundled asset paths and resolves uploaded images', () => {
  const resolve = path => resolveMediaPath(path, 'https://api.example', 'https://api.example/files', value => value);
  assert.equal(resolve('/assets/journey/bedroom.webp'), 'https://api.example/assets/journey/bedroom.webp');
  assert.equal(resolve('https://api.example/assets/journey/bedroom.webp?v=2'), 'https://api.example/assets/journey/bedroom.webp?v=2');
  assert.equal(resolve('/rooms/photo.jpg'), 'https://api.example/files/rooms/photo.jpg');
  assert.equal(resolve('https://api.example/files/files/rooms/photo.jpg'), 'https://api.example/files/rooms/photo.jpg');
  assert.equal(resolve('https://cdn.example/rooms/photo.jpg'), 'https://cdn.example/rooms/photo.jpg');
  assert.equal(resolve('file:///tmp/photo.jpg'), 'file:///tmp/photo.jpg');
});
