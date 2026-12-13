import test from 'node:test';
import { appendScannedWords, parseMemoWordImport, scannedListPreparationDecision, serializeMemoWordEntries } from '../src/features/education/utils/memoWordImport.ts';

test('scan preparation waits for a valid estimate and never starts over an unfinished request', () => {
  const ready = { requested: true, editing: true, valid: true, recoveryReady: true, hasRecovery: false,
    recoveryError: false, hasResult: false, estimatePending: false,
    estimate: { available: true, maxCredits: 5, availableCredits: 5 } };
  assert.equal(scannedListPreparationDecision(ready), 'start');
  assert.equal(scannedListPreparationDecision({ ...ready, recoveryReady: false }), 'wait');
  assert.equal(scannedListPreparationDecision({ ...ready, estimatePending: true }), 'wait');
  assert.equal(scannedListPreparationDecision({ ...ready, hasRecovery: true }), 'skip');
  assert.equal(scannedListPreparationDecision({ ...ready, recoveryError: true }), 'skip');
  assert.equal(scannedListPreparationDecision({ ...ready, estimate: { ...ready.estimate, availableCredits: 4 } }), 'skip');
  assert.equal(scannedListPreparationDecision({ ...ready, estimate: undefined }), 'skip');
});

test('quoted line breaks survive editing and do not create extra words', () => {
  const entries = [{ text: 'first line\nsecond line', meaning: 'meaning\ncontinued' },
    { text: 'a "quoted" word', meaning: '含义' }];
  assert.deepEqual(parseMemoWordImport(serializeMemoWordEntries(entries)), entries);
  assert.deepEqual(parseMemoWordImport('say "hello"\nnext'), [
    { text: 'say "hello"', meaning: null }, { text: 'next', meaning: null },
  ]);
  assert.equal(parseMemoWordImport('"unfinished\nnext').length, 2);
});

test('imports MemoPal word pairs from CSV and tab-separated text', () => {
  assert.deepEqual(parseMemoWordImport('\uFEFF"kuala, lumpur","city, capital"\r\napple\t苹果\n\n"a ""quote""",a meaning\nbook'), [
    { text: 'kuala, lumpur', meaning: 'city, capital' },
    { text: 'apple', meaning: '苹果' },
    { text: 'a "quote"', meaning: 'a meaning' },
    { text: 'book', meaning: null },
  ]);
});
test('keeps quoted scanned items intact when they contain commas, tabs or quotes', () => {
  assert.deepEqual(parseMemoWordImport('"hello, world"\n"a ""quote"", here"\n"a\tb"\n"with, comma"\tmeaning'), [
    { text: 'hello, world', meaning: null },
    { text: 'a "quote", here', meaning: null },
    { text: 'a\tb', meaning: null },
    { text: 'with, comma', meaning: 'meaning' },
  ]);
});
test('appends scanned words without replacing an existing word list and meanings', () => {
  const result = appendScannedWords('apple\t苹果\nbook,书\n', ['hello, world', 'a "quote"']);
  assert.deepEqual(parseMemoWordImport(result), [
    { text: 'apple', meaning: '苹果' },
    { text: 'book', meaning: '书' },
    { text: 'hello, world', meaning: null },
    { text: 'a "quote"', meaning: null },
  ]);
  assert.equal(appendScannedWords('apple', []), 'apple');
});
test('returning from preview preserves edited words, meanings and deleted rows', () => {
  const edited = [
    { text: 'hello, world', meaning: 'a "greeting"' },
    { text: 'book', meaning: null },
    { text: '', meaning: 'needs a word' },
  ];
  assert.deepEqual(parseMemoWordImport(serializeMemoWordEntries(edited)), edited);
});
import assert from 'node:assert/strict';
import { parseEducationStudyList, isValidEducationStudyList, groupEducationStudyList } from '../src/features/education/utils/educationStudyList.ts';

test('pasted words and spreadsheet meanings remain intact without inventing clues', () => {
  const entries = parseEducationStudyList('ice-cream\t冰淇淋\r\nbook\n\n');
  assert.deepEqual(entries, [{ text: 'ice-cream', meaning: '冰淇淋' }, { text: 'book', meaning: null }]);
  assert.equal(isValidEducationStudyList(entries), true);
});
test('invalid or oversized lists remain available for correction but cannot be submitted', () => {
  assert.equal(isValidEducationStudyList(parseEducationStudyList('Book\nbook')), false);
  assert.equal(isValidEducationStudyList(parseEducationStudyList('\tmeaning without a word')), false);
  assert.equal(isValidEducationStudyList(parseEducationStudyList('')), false);
  assert.equal(isValidEducationStudyList(parseEducationStudyList('字'.repeat(501))), false);
  assert.equal(isValidEducationStudyList(Array.from({ length: 51 }, (_, i) => ({ text: String(i), meaning: null }))), false);
});

test('explicit word and meaning separators preserve phrases and the rest of the clue', () => {
  assert.deepEqual(parseEducationStudyList('school = 学校\nsun：太阳\nrun | move quickly\nbook: something to read\nice-cream\nNew York\nratio = 1: 2'), [
    { text: 'school', meaning: '学校' },
    { text: 'sun', meaning: '太阳' },
    { text: 'run', meaning: 'move quickly' },
    { text: 'book', meaning: 'something to read' },
    { text: 'ice-cream', meaning: null },
    { text: 'New York', meaning: null },
    { text: 'ratio', meaning: '1: 2' },
  ]);
});

test('word lists stay together by default and split only at the chosen size', () => {
  const entries = parseEducationStudyList('学校\n铅笔\n书包\n太阳\n小鸟\nschool\nbook');
  assert.deepEqual(groupEducationStudyList(entries, null), [entries]);
  assert.deepEqual(groupEducationStudyList(entries, 3).map(group => group.length), [3, 3, 1]);
  assert.deepEqual(groupEducationStudyList(entries, 3).flat(), entries);
  assert.deepEqual(groupEducationStudyList(entries, 50), [entries]);
  assert.deepEqual(groupEducationStudyList([], null), []);
  for (const size of [0, -1, 51, 1.5, NaN]) assert.deepEqual(groupEducationStudyList(entries, size), []);
});
