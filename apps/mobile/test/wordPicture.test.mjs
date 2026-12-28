import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { pictureNames } from '../../../shared/assets/wordArt/names.ts';
import { wordPictureKey } from '../src/features/education/utils/wordPicture.ts';
import { personalWordPractice } from '../src/features/education/utils/personalWordPractice.ts';

test('reuses the same local picture for equivalent words across languages', () => {
  const banana = wordPictureKey('  ＢＡＮＡＮＡ  ', 'en-US');
  assert.ok(banana);
  assert.equal(wordPictureKey('香蕉', 'zh-Hans'), banana);
  assert.equal(wordPictureKey('pisang', 'ms-MY'), banana);
  assert.equal(wordPictureKey('banana', 'en'), banana);
  assert.equal(wordPictureKey('  ice   cream ', 'en'), wordPictureKey('ice cream', 'en'));
  for (const word of ['constructor', '__proto__', 'unidentified fruit', 'banana bread']) {
    assert.equal(wordPictureKey(word, 'en'), undefined);
  }
  assert.equal(wordPictureKey('pisang', 'en'), undefined);
});

test('every indexed illustration is packaged as a WebP and registered with Metro', () => {
  const assets = new URL('../../../shared/assets/wordArt/', import.meta.url);
  const manifest = readFileSync(new URL('images.ts', assets), 'utf8');
  const ids = new Set(Object.values(pictureNames).flatMap(names => Object.values(names)));
  for (const id of ids) {
    const data = readFileSync(new URL(id + '.webp', assets));
    assert.equal(data.toString('ascii', 8, 12), 'WEBP');
    assert.ok(manifest.includes(`'${id}': () => require('./${id}.webp')`));
  }
});

test('catalog art enables picture practice without any upload or generation', () => {
  const items = ['fox', 'rocket'].map((primary, position) => ({
    id: String(position), primary, secondary: null, languageCode: 'en', position,
  }));
  const lesson = personalWordPractice(items, 'en', (text, locale) => !!wordPictureKey(text, locale));
  assert.equal(lesson.activities.find(activity => activity.kind === 'picture')?.wordId, '0');
});
