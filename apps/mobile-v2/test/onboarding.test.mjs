import assert from 'node:assert/strict';
import test from 'node:test';
import { spotlightCardPlacement, tourStorageKey } from '../src/features/onboarding/utils/spotlight.ts';
import { predefinedLessonRoute } from '../src/features/predefined-memory-lessons/utils/predefinedLessonRoute.ts';
import { consumeOcrDraft } from '../src/features/memory-composer/utils/ocrDraftStore.ts';
import { resolvePredefinedLessons } from '../src/features/predefined-memory-lessons/utils/resolvePredefinedLessons.ts';
import { parseMemoWordImport, serializeMemoWordEntries } from '../src/features/education/utils/memoWordImport.ts';

test('predefined entries open a localized word-list copy with their Palace room when available', () => {
  const lesson = { id: 'authored-lesson', titleEn: 'Planets', titleZh: '行星', emoji: '🪐',
    goalType: 'ordered-list', techniqueKey: 'palace', palaceSceneId: 'home-office',
    items: [{ position: 2, contentEn: 'Venus', contentZh: '金星' },
      { position: 1, contentEn: 'Mercury', contentZh: '水星' }] };
  const palace = predefinedLessonRoute(lesson, 'zh');
  assert.equal(palace.pathname, '/education/word-list-import');
  assert.equal(palace.params.roomId, 'home-office');
  const zh = consumeOcrDraft(palace.params.ocrDraftId);
  assert.deepEqual(zh.items, ['水星', '金星']);
  assert.deepEqual(zh.wordEntries, [{ text: '水星', meaning: 'Mercury' }, { text: '金星', meaning: 'Venus' }]);
  assert.equal(zh.title, '行星');
  assert.equal(zh.languageCode, 'zh-Hans');
  assert.equal(zh.source, 'predefined-lesson');
  const peg = predefinedLessonRoute({ ...lesson, techniqueKey: 'number-peg' }, 'en');
  assert.equal(peg.pathname, '/education/word-list-import');
  assert.equal(peg.params.roomId, undefined);
  const en = consumeOcrDraft(peg.params.ocrDraftId);
  assert.deepEqual(en.items, ['Mercury', 'Venus']);
  assert.deepEqual(en.wordEntries, [{ text: 'Mercury', meaning: '水星' }, { text: 'Venus', meaning: '金星' }]);
  assert.equal(en.languageCode, 'en');
  assert.equal(consumeOcrDraft(peg.params.ocrDraftId), null);
});

test('predefined entries do not invent a meaning for missing or identical translations', () => {
  const lesson = { titleEn: 'List', titleZh: '列表', techniqueKey: 'palace',
    items: [{ position: 1, contentEn: 'Apple', contentZh: '' },
      { position: 2, contentEn: 'Taxi', contentZh: 'Taxi' }] };
  const draft = consumeOcrDraft(predefinedLessonRoute(lesson, 'en').params.ocrDraftId);
  assert.deepEqual(draft.wordEntries, [{ text: 'Apple', meaning: null }, { text: 'Taxi', meaning: null }]);
});

test('predefined translations survive the editable import format', () => {
  const lesson = { titleEn: 'List', titleZh: '列表', techniqueKey: 'palace',
    items: [{ position: 1, contentEn: 'Hello, "world"', contentZh: '你好，世界' }] };
  const draft = consumeOcrDraft(predefinedLessonRoute(lesson, 'en').params.ocrDraftId);
  assert.deepEqual(parseMemoWordImport(serializeMemoWordEntries(draft.wordEntries)), draft.wordEntries);
});

test('legacy notifications can resolve a lesson or category to the intended items', () => {
  const lessons = [{ id: 'a', categoryId: 'category', sortOrder: 2 }, { id: 'b', categoryId: 'category', sortOrder: 1 }];
  assert.deepEqual(resolvePredefinedLessons(lessons, 'category').map(item => item.id), ['b', 'a']);
  assert.deepEqual(resolvePredefinedLessons(lessons, 'a').map(item => item.id), ['a']);
  assert.deepEqual(resolvePredefinedLessons(lessons, 'missing'), []);
});

test('page completion is isolated by account and page', () => {
  assert.notEqual(tourStorageKey('alice', 'practicePage'), tourStorageKey('bob', 'practicePage'));
  assert.notEqual(tourStorageKey('alice', 'practicePage'), tourStorageKey('alice', 'libraryPage'));
  assert.equal(tourStorageKey('alice', 'practicePage'), tourStorageKey('alice', 'practicePage'));
});

test('tooltip sits below a top target and above a bottom target', () => {
  const top = { x: 20, y: 90, width: 340, height: 60 };
  const bottom = { x: 20, y: 650, width: 340, height: 48 };
  const topPlacement = spotlightCardPlacement(top, 800, 44);
  assert.ok(topPlacement.top > top.y + top.height);
  const bottomPlacement = spotlightCardPlacement(bottom, 800, 44);
  assert.ok(800 - bottomPlacement.bottom < bottom.y);
  assert.ok(topPlacement.top >= 56);
  assert.ok(bottomPlacement.top >= 56);
});

test('small screens and unavailable target keep the close area and safe area usable', () => {
  for (const height of [360, 640, 844]) {
    const placement = spotlightCardPlacement(null, height, 24);
    assert.ok(placement.top >= 36);
    assert.ok(placement.top + placement.bottom < height);
  }
});
