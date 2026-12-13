import assert from 'node:assert/strict';
import test from 'node:test';
import { parseClientCreateIdentity, resolveClientCreateIdentity } from '../src/features/memory-sets/utils/clientCreateIdentity.ts';

test('a matching saved payload reuses its create identity after a failed save', () => {
  const identity = { clientCreateId: 'draft-id', requestFingerprint: 'a'.repeat(64) };
  const parsed = parseClientCreateIdentity(JSON.stringify(identity));

  assert.deepEqual(resolveClientCreateIdentity(parsed, identity.requestFingerprint, () => 'new-id'), identity);
});

test('a changed payload receives a new create identity', () => {
  const existing = { clientCreateId: 'old-id', requestFingerprint: 'a'.repeat(64) };

  assert.deepEqual(resolveClientCreateIdentity(existing, 'b'.repeat(64), () => 'new-id'), {
    clientCreateId: 'new-id',
    requestFingerprint: 'b'.repeat(64),
  });
});

test('invalid create identity storage is ignored safely', () => {
  assert.equal(parseClientCreateIdentity('{broken'), null);
  assert.equal(parseClientCreateIdentity(JSON.stringify({ clientCreateId: 'too-long'.repeat(20), requestFingerprint: 'a'.repeat(64) })), null);
  assert.equal(parseClientCreateIdentity(JSON.stringify({ clientCreateId: 'draft-id', requestFingerprint: 'not-a-fingerprint' })), null);
});
