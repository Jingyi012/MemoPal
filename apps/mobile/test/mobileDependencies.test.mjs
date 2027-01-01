import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

// Resolve from the consumer so these checks also cover nested npm installs.
const require = createRequire(import.meta.url);
const router = createRequire(require.resolve('expo-router'));
const svg = createRequire(require.resolve('react-native-svg'));

test('Expo Router decodes multilingual deep links and preserves repeated parameters', () => {
  const queryString = router('query-string');
  const { query } = queryString.parseUrl('memopal://review?q=%E6%B0%B4+%26+tea&id=1&id=2');
  assert.equal(query.q, '水 & tea');
  assert.deepEqual(query.id, ['1', '2']);
  assert.equal(queryString.parse('q=%E0%A4%A').q, '%E0%A4%A');
});

test('SVG styles can select a path by tag and class', () => {
  const { default: select } = svg('css-select');
  const path = { type: 'tag', name: 'path', attribs: { class: 'accent' }, children: [] };
  const root = { type: 'tag', name: 'svg', attribs: {}, children: [path] };
  assert.deepEqual(select('path.accent', root, { xmlMode: true }), [path]);
  assert.deepEqual(select('path.muted', root, { xmlMode: true }), []);
});
