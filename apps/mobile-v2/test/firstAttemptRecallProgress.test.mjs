import assert from 'node:assert/strict';
import test from 'node:test';
import { countFirstAttemptRecalls } from '../src/features/practice-attempts/utils/countFirstAttemptRecalls.ts';

const response = (memoryItemId, overrides = {}) => ({
  memoryItemId,
  isCorrect: true,
  attemptCount: 1,
  hintCount: 0,
  ...overrides,
});

test('counts each correctly recalled item once when answered on the first try without hints', () => {
  assert.equal(countFirstAttemptRecalls([
    response('first'),
    response('first'),
    response('second'),
  ]), 2);
});

test('excludes incorrect, retried, and hinted responses', () => {
  assert.equal(countFirstAttemptRecalls([
    response('wrong', { isCorrect: false }),
    response('retried', { attemptCount: 2 }),
    response('hinted', { hintCount: 1 }),
    response('correct'),
  ]), 1);
});
