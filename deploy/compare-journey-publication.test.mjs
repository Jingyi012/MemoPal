import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { compareJourneyPublication } from './compare-journey-publication.mjs';

const baseline = JSON.parse(readFileSync(new URL('./journey-vocabulary.audit.json', import.meta.url)));
const firstLesson = catalog => catalog.courses[0].units[0].lessons[0];
const cli = input => spawnSync(process.execPath,
  [fileURLToPath(new URL('./compare-journey-publication.mjs', import.meta.url)), '-'], { input, encoding: 'utf8' });

test('checks the captured legacy catalog against its frozen audit baseline', () => {
  const catalog = structuredClone(baseline);
  catalog.rooms[0].palaceSceneId = 'published-room-123';
  firstLesson(catalog).activities[0].letters = null;
  const result = cli(JSON.stringify({ success: true, data: { version: 'fixture', catalog, lessonRevisions: {} } }));
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), {
    inputKind: 'publication', publishedCourses: 5, publishedLessons: 11,
    contentStatus: 'matches-starter-edition', deploymentChanges: [],
  });
});

test('still reports an unclassified extra lesson as course outline drift', () => {
  const changed = structuredClone(baseline);
  changed.courses[0].units[0].lessons.push({ ...changed.courses[0].units[0].lessons[0], id: 'unpublished-extra' });
  const report = compareJourneyPublication(changed, baseline);
  assert.equal(report.contentStatus, 'review-required');
  assert(report.deploymentChanges.some(({ entry }) => entry.at(-1) === 'unpublished-extra'));
});

test('reports changed activities, settings, room geometry, publication structure and media without echoing values', () => {
  const distinct = structuredClone(baseline);
  const sampleContent = 'example of an unpublished edit';
  distinct.rules.recallQuestions = 2;
  distinct.rooms[0].spots[0].x = 0.55;
  distinct.courses[0].units.reverse();
  distinct.courses.pop();
  const lesson = distinct.courses[0].units.at(-1).lessons[0];
  lesson.activities.reverse();
  lesson.words[0].audio = 'https://example.test/audio-sample';
  lesson.words[0].meaning = sampleContent;
  const result = cli(JSON.stringify(distinct));
  assert.equal(result.status, 2, result.stderr);
  const changes = JSON.parse(result.stdout).deploymentChanges;
  assert(changes.some(({ fields }) => fields?.includes('rules')));
  assert(changes.some(({ fields }) => fields?.includes('spots')));
  assert(changes.some(({ entry, change }) => entry.at(-1) === 'units' && change === 'reordered'));
  assert(changes.some(({ entry, change }) => entry.at(-1) === 'bahasa-basics' && change === 'removed'));
  const activityChange = changes.find(({ fields }) => fields?.includes('activities'));
  assert(activityChange.activityKinds.includes('listen'));
  assert.equal(activityChange.activityKindOrderChanged, true);
  assert(changes.some(({ fields }) => fields?.includes('audio') && fields.includes('meaning')));
  assert(!result.stdout.includes(sampleContent) && !result.stdout.includes('https://example.test'));
});

test('distinguishes confirmed absence of a publication from an invalid or unsuccessful response', () => {
  const empty = cli('{"success":true,"data":null}');
  assert.equal(empty.status, 0);
  assert.equal(JSON.parse(empty.stdout).contentStatus, 'no-publication');
  for (const input of ['null', '{"success":false,"data":null}', '{"unexpected":"private-value"}', '<html>gateway</html>']) {
    const failed = cli(input);
    assert.equal(failed.status, 1);
    assert.equal(failed.stdout, '');
    assert(!failed.stderr.includes('private-value'));
  }
});
