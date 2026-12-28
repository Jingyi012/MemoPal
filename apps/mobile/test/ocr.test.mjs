import assert from 'node:assert/strict';
import test from 'node:test';

const { extractMemoryItems, MAX_OCR_ITEMS, mergeOcrPages, parseOcrReviewText } = await import('../src/features/memory-composer/utils/ocrParsing.ts');
const { saveOcrDraft, consumeOcrDraft } = await import('../src/features/memory-composer/utils/ocrDraftStore.ts');
const { reorderItems } = await import('../src/features/memory-composer/utils/reorderItems.ts');

const box = (x, y, width = 100, height = 20) => ({ x, y, width, height });
const line = (text, x, y) => ({ text, boundingBox: box(x, y), elements: [] });

test('merges another scanned page without losing reviewed entries or exceeding the limit', () => {
  const previous = [{ id: 'first', value: 'Apple', needsReview: true }, { id: 'second', value: 'pear', needsReview: false }];
  const next = [{ id: 'duplicate', value: ' apple ', needsReview: false }, { id: 'third', value: 'banana', needsReview: true }];
  assert.deepEqual(mergeOcrPages(previous, next, 3), [...previous, next[1]]);
  assert.equal(mergeOcrPages(previous, next, 2), null);
  assert.deepEqual(previous, [{ id: 'first', value: 'Apple', needsReview: true }, { id: 'second', value: 'pear', needsReview: false }]);
});

test('cleans, orders, and deduplicates photographed list lines', () => {
  const result = {
    text: '',
    blocks: [{
      text: '',
      boundingBox: box(0, 0, 300, 100),
      lines: [line('2. Banana', 0, 45), line('1) Apple', 0, 10), line('apple', 0, 80)],
    }],
  };

  assert.deepEqual(extractMemoryItems(result), [
    { value: 'Apple', needsReview: false },
    { value: 'Banana', needsReview: false },
  ]);
});

test('falls back to full OCR text and flags uncertain characters', () => {
  const result = { text: 'milk\n� bread\n\n• eggs', blocks: [] };

  assert.deepEqual(extractMemoryItems(result), [
    { value: 'milk', needsReview: false },
    { value: '� bread', needsReview: true },
    { value: 'eggs', needsReview: false },
  ]);
});

test('caps imported lists at the composer limit', () => {
  const lines = Array.from({ length: MAX_OCR_ITEMS + 4 }, (_, index) => line(`word ${index + 1}`, 0, index * 25));
  const result = { text: '', blocks: [{ text: '', boundingBox: box(0, 0), lines }] };

  assert.equal(extractMemoryItems(result).length, MAX_OCR_ITEMS);
  assert.equal(extractMemoryItems(result).at(-1)?.value, `word ${MAX_OCR_ITEMS}`);
});

test('quick review keeps one non-empty memory item per edited line and respects the item cap', () => {
  assert.deepEqual(parseOcrReviewText('  milk  \n\n eggs\r\nbread '), ['milk', 'eggs', 'bread']);
  assert.equal(parseOcrReviewText(Array.from({ length: MAX_OCR_ITEMS + 2 }, (_, index) => `item ${index}`).join('\n')).length, MAX_OCR_ITEMS);
});

test('hands scan results back once without putting text in route parameters', () => {
  const id = saveOcrDraft(['existing', 'scanned'], { title: 'Spelling', goalType: 'spelling' });

  assert.deepEqual(consumeOcrDraft(id), {
    items: ['existing', 'scanned'],
    title: 'Spelling',
    goalType: 'spelling',
  });
  assert.equal(consumeOcrDraft(id), null);
});

test('reorders scanned words without mutating the original list', () => {
  const original = ['first', 'second', 'third', 'fourth'];

  assert.deepEqual(reorderItems(original, 1, 3), ['first', 'third', 'fourth', 'second']);
  assert.deepEqual(original, ['first', 'second', 'third', 'fourth']);
});

test('scan hand-off preserves a custom study grouping for the returning editor', () => {
  const id = saveOcrDraft(['school', 'book'], { title: 'Spelling', languageCode: 'en', groupSize: 3 });
  assert.deepEqual(consumeOcrDraft(id), { items: ['school', 'book'], title: 'Spelling', languageCode: 'en', groupSize: 3 });
});

test('study scan recovery keeps named units, target and unfinished input intact', () => {
  const studyEditor = { units: [{ id: 'u1', title: 'Directions', words: [{ id: 'w1', text: 'North', meaning: '北' }] }], targetUnitId: 'u1', inputs: { u1: 'South' }, mode: 'scan' };
  const id = saveOcrDraft(['East'], { title: 'Earth', languageCode: 'en', studyEditor });
  assert.deepEqual(consumeOcrDraft(id), { items: ['East'], title: 'Earth', languageCode: 'en', studyEditor });
  assert.equal(consumeOcrDraft(id), null);
});
import { mergeScannedDraftItems } from '../src/features/memory-composer/utils/mergeScannedDraftItems.ts';

test('scanning preserves existing duplicate draft entries and appends only new results', () => {
  assert.deepEqual(mergeScannedDraftItems(['Apple', 'Apple', ' pear '], ['APPLE', 'Orange', 'orange', 'Book']),
    ['Apple', 'Apple', ' pear ', 'Orange', 'Book']);
});
