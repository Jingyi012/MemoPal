import assert from 'node:assert/strict';
import test from 'node:test';
import { achievementShareCopy } from '../src/features/gamification/shared/utils/achievementShare.ts';
import { interpolateTranslation, translations } from '../src/core/i18n/i18n.ts';

const translator = language => (key, values) => interpolateTranslation(translations[language].achievements[key], values);

test('guest sharing keeps the explored-word and recall counts and leaves XP absent', () => {
  const result = achievementShareCopy({ kind: 'guest', words: 4, recalled: 2, total: 3 }, translator('en'));
  assert.equal(result.heading, 'I explored 4 words!');
  assert.equal(result.ratio, '2/3');
  assert.equal(result.xp, undefined);
  assert.doesNotMatch(result.summary, /XP/);
  assert.equal(result.madeWith, 'Made with MemoPal');
});

test('share copy uses saved XP for a signed-in round and excludes unrelated activity data', () => {
  const result = achievementShareCopy({
    kind: 'review', recalled: 0, total: 2, xp: 0,
    accountName: 'PRIVATE_NAME', title: 'PRIVATE_SET', answer: 'PRIVATE_ANSWER',
    }, translator('en'));
  assert.equal(result.ratio, '0/2');
  assert.equal(result.xp, 0);
  assert.match(result.summary, /I earned 0 XP/);
  assert.match(result.summary, /First try: 0\/2\./);
  assert.doesNotMatch(JSON.stringify(result), /PRIVATE_/);
});

test('guided lesson cards label solved questions without repurposing account XP', () => {
  const result = achievementShareCopy({ kind: 'lesson', solved: 3, total: 4 }, translator('zh'));
  assert.equal(result.metricLabel, '答对');
  assert.equal(result.heading, '我完成了一节课！');
  assert.equal(result.madeWith, '使用 MemoPal 生成');
  assert.equal(result.ratio, '3/4');
  assert.equal(result.xp, undefined);
});

import { achievementInvite, courseInvite } from '../src/features/gamification/shared/utils/courseInvite.ts';

test('public course QR and caption use the same HTTPS URL in both languages', () => {
  for (const zh of [true, false]) {
    const invite = courseInvite('https://example.org/', 'ab-123', '10/10', zh);
    assert.equal(invite.url, 'https://example.org/course.html?id=ab-123');
    assert.ok(invite.caption.endsWith('\n' + invite.url));
    assert.match(invite.caption, /10\/10/);
  }
});

test('no invitation for private lessons, malformed identifiers or insecure origins', () => {
  for (const id of [undefined, '', '../bad', 'x&token=private']) {
    assert.equal(courseInvite('https://example.org', id, '1/2', false), undefined);
  }
  assert.equal(courseInvite('http://example.org', '1', '1/2', false), undefined);
});

test('scheduled review retains a safe invitation when the course is unavailable', () => {
  for (const id of [undefined, '', '../private']) {
    const result = achievementInvite('https://example.org/', id, '2/3', false);
    assert.equal(result.url, 'https://example.org/course.html?invite=1');
    assert.equal(result.publicCourse, false);
    assert.equal(result.caption, 'I scored 2/3 on MemoPal! Learn with me!\n' + result.url);
  }
  assert.equal(achievementInvite('https://example.org', 'public1', '2/3', true).url,
    'https://example.org/course.html?id=public1');
});
