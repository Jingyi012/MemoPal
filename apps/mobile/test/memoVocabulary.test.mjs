import assert from 'node:assert/strict';
import test from 'node:test';
import { collectVocabulary, filterVocabulary, isFavoriteWord } from '../src/features/practice-attempts/utils/memoVocabulary.ts';

test('vocabulary brings the same word together from a saved list and a memory room', () => {
  const list = { id: 'list', title: 'Travel study', languageCode: 'ms', readyToLearn: true, units: [{ studyItems: [
    { id: 'word', kind: 'LanguageItem', primary: 'Kopi', secondary: 'Coffee' },
    { id: 'concept', kind: 'ConceptUnderstanding', primary: 'Other concept' },
  ] }] };
  const memory = { id: 'set', status: 'ready', title: 'Cafe', techniquePlan: { palaceSceneId: 'room' }, items: [
    { id: 'one', answer: ' KOPI ', prompt: 'Recall locus 1', pronunciationAudioUrl: '/audio/kopi.mp3' },
    { id: 'two', answer: 'Café', prompt: 'A place' },
  ] };
  const room = new Map([['room', 'Living Room']]);
  const progress = new Map([['set', { items: [
    { memoryItemId: 'one', remainingRecalls: 0, needsRelearning: false },
    { memoryItemId: 'two', remainingRecalls: 0, needsRelearning: true },
  ] }]]);
  const words = collectVocabulary([memory], [list], progress, room);
  assert.deepEqual(words.map(item => item.word), ['Kopi', 'Café']);
  assert.deepEqual(words[0].meanings, ['Coffee']);
  assert.deepEqual(words[0].sources, ['Travel study', 'Living Room']);
  assert.equal(words[0].audioUrl, '/audio/kopi.mp3');
  assert.equal(words[0].language, 'ms');
  assert.equal(words[0].stage, 'strong');
  assert.equal(words[1].stage, 'learning');
  assert(isFavoriteWord(words[0], new Set(['memory:one'])));
  assert.deepEqual(filterVocabulary(words, 'cafe', 'all', new Set()).map(item => item.word), ['Café']);
  assert.deepEqual(filterVocabulary(words, 'living', 'favorites', new Set(['memory:one'])).map(item => item.word), ['Kopi']);
  assert.deepEqual(filterVocabulary(words, '', 'strong', new Set()).map(item => item.word), ['Kopi']);
});

test('unloaded review progress remains unknown, and hidden drafts do not enter vocabulary', () => {
  const item = { id: 'word', answer: 'Word', prompt: 'Meaning' };
  const words = collectVocabulary([{ id: 'live', status: 'ready', title: 'Set', items: [item] },
    { id: 'draft', status: 'draft', title: 'Draft', items: [{ ...item, answer: 'Draft' }] }], [], new Map(), new Map());
  assert.equal(words.length, 1);
  assert.equal(words[0].stage, undefined);
  assert.deepEqual(filterVocabulary(words, '', 'learning', new Set()), []);
});

test('vocabulary search matches a normalized word, its meaning, and returns no unrelated rows', () => {
  const words = [
    { id: 'book', aliases: ['book'], word: 'Book', meanings: ['A written story'], sources: ['Everyday English'] },
    { id: 'lamp', aliases: ['lamp'], word: 'Lamp', meanings: ['A light for a room'], sources: ['Home words'] },
  ];

  assert.deepEqual(filterVocabulary(words, '  BOOK  ', 'all', new Set()).map(item => item.word), ['Book']);
  assert.deepEqual(filterVocabulary(words, 'written story', 'all', new Set()).map(item => item.word), ['Book']);
  assert.deepEqual(filterVocabulary(words, 'pineapple', 'all', new Set()), []);
});

test('public course words retain course aliases and use recall mastery from a matching memory', () => {
  const course = { courseId: 'english', courseTitle: 'Everyday English', languageCode: 'en' };
  const items = [
    { ...course, studyItemId: 's1', word: 'APPLE', meaning: '水果' },
    { ...course, studyItemId: 's2', word: 'Table', meaning: '桌子' },
  ];
  const memory = { id: 'set', status: 'ready', title: 'Kitchen', items: [{ id: 'm1', answer: 'Apple', prompt: 'Fruit' }] };
  const progress = new Map([['set', { items: [{ memoryItemId: 'm1', remainingRecalls: 0, needsRelearning: false }] }]]);
  const words = collectVocabulary([memory], [], progress, new Map(), items);
  assert.deepEqual(words.map(item => item.word), ['Apple', 'Table']);
  assert.deepEqual(words[0].sources, ['Kitchen', 'Everyday English']);
  assert.deepEqual(words[0].meanings, ['Fruit', '水果']);
  assert.equal(words[0].id, 'memory:m1');
  assert.equal(words[0].stage, 'strong');
  assert.equal(words[1].stage, 'learning');
  assert(isFavoriteWord(words[0], new Set(['course:english:s1'])));
  assert.deepEqual(filterVocabulary(words, '桌子', 'learning', new Set()).map(item => item.word), ['Table']);
});

import { defaultCover, uploadedCoverPath } from '../src/features/education/utils/courseCover.ts';

test('course covers stay portable across API hosts and reject non-cover uploads', () => {
  assert.equal(defaultCover('At the Café'), '/assets/journey/kitchen.webp');
  assert.equal(defaultCover('Cat · dog'), '/assets/journey/words/cat.webp');
  assert.match(defaultCover('汉字'), /^\/assets\/journey\//);
  const path = '/content/course-cover/user123_0123456789abcdef.jpg';
  assert.equal(uploadedCoverPath('https://example.test/files' + path), path);
  assert.throws(() => uploadedCoverPath(path.replace('course-cover', 'other')));
  assert.throws(() => uploadedCoverPath(path + '/../file'));
});
