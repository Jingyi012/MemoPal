import assert from 'node:assert/strict';
import test from 'node:test';
import { isRepeatedCourseMeaning, wordListGenerationPayload } from '../src/features/education/utils/wordListGeneration.ts';

const input = { title: 'Words', languageCode: 'en', meaningLanguageCode: 'zh-Hans', difficulty: 'basic', units: [{ id: 'u1', title: 'Unit', entries: [
  { id: 'a', text: 'school', meaning: '学校' }, { id: 'b', text: 'sun', meaning: '太阳' }, { id: 'c', text: 'book', meaning: null },
] }] };
test('flags meanings that only repeat the source word', () => {
  assert.equal(isRepeatedCourseMeaning('book', 'book'), true);
  assert.equal(isRepeatedCourseMeaning('School!', 'school'), true);
  assert.equal(isRepeatedCourseMeaning('book', '书本'), false);
});

test('word list adoption discards legacy questions and rejects stale structure', () => {
  const generated = { input: { ...input, units: [{ id: 'u1', title: 'Unit', entries: [
    { id: 'word-0', text: 'school', meaning: '学校' }, { id: 'word-1', text: 'sun', meaning: '太阳' },
  ] }] }, value: { generationId: 'gen', output: { suggestions: [], questions: [
    { unitId: 'u1', entryId: 'word-0', prompt: 'school', type: 'single-choice', options: ['学校', '太阳'], correctOptionIndex: 0 },
    { unitId: 'u1', entryId: 'word-1', prompt: 'sun', type: 'fill-blank', options: [], correctOptionIndex: 0, answer: 'sun' },
  ] } } };
  const entries = [{ id: 0, text: 'school', meaning: '学校' }, { id: 1, text: 'sun', meaning: '太阳' }];
  assert.deepEqual(wordListGenerationPayload(generated, 'Words', 'en', entries).includedQuestionIndexes, []);
  assert.deepEqual(wordListGenerationPayload(generated, 'Words', 'en', [entries[0], { ...entries[1], meaning: '阳光' }]).includedQuestionIndexes, []);
  assert.equal(wordListGenerationPayload(generated, 'Words', 'en', entries.slice(0, 1)), null);
  assert.equal(wordListGenerationPayload(generated, 'Words', 'zh-Hans', entries), null);
  assert.equal(wordListGenerationPayload(generated, 'Different', 'en', entries), null);
});

test('the new AI response only needs meanings and always uses course grading', () => {
  const entries = [{ id: 0, text: 'book', meaning: '书', imagePath: '/content/course-cover/book_0123456789abcdef.webp' }];
  const source = { ...input, units: [{ id: 'u', title: 'Unit', entries: [{ id: 'word-0', text: 'book', meaning: null }] }] };
  const draft = wordListGenerationPayload({ input: source, value: { generationId: 'id', output: {
    suggestions: [{ entryId: 'word-0', meaning: '书', needsReview: false }],
  } } }, 'Words', 'en', entries);
  assert.equal(draft.units[0].entries[0].imagePath, entries[0].imagePath);
  assert.equal(draft.ensureWordPractice, true);
  assert.deepEqual(draft.confirmedSuggestionIds, ['word-0']);
  assert.deepEqual(draft.includedQuestionIndexes, []);
});
