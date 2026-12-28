import { courseStudyTarget, publicStudyTarget } from '../src/features/education/utils/courseStudyTarget.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLearningActivity, updateLearningActivity, learningResumeRoute, personalCourseRoomId, personalWordCursorNeedsChoice, reconcilePersonalWordCursor } from '../src/features/education/utils/learningActivity.ts';

test('public word-game cursors survive reload and reset for a different lesson', () => {
  const original = { source: 'public', courseId: 'course', lessonId: 'lesson-a', sectionId: 'shared',
    position: 2, finished: true, gameStep: 3, gameRevision: 'revision', updatedAt: '2026-11-09T00:00:00Z' };
  const restored = parseLearningActivity(JSON.stringify([original]));
  assert.deepEqual(restored, [original]);
  const changed = updateLearningActivity(restored, { source: 'public', courseId: 'course', lessonId: 'lesson-b', sectionId: 'shared' }, '2026-11-09T00:01:00Z')[0];
  assert.equal(changed.gameStep, undefined);
  assert.equal(changed.position, undefined);
  assert.equal(changed.finished, undefined);
});

test('completed lesson replay state survives a reload and clears when switching lessons', () => {
  const row = { source: 'public', courseId: 'course', lessonId: 'a', sectionId: 'unit', repeatInProgress: true, gameStep: 2, updatedAt: '2026-11-09T00:00:00Z' };
  assert.deepEqual(parseLearningActivity(JSON.stringify([row])), [row]);
  const next = updateLearningActivity([row], { source: 'public', courseId: 'course', lessonId: 'b' }, '2026-11-09T00:01:00Z')[0];
  assert.equal(next.repeatInProgress, undefined);
  assert.equal(next.gameStep, undefined);
});

test('keeps a personal lesson room when reading progress updates and allows clearing it', () => {
  const initial = { courseId: 'words', source: 'personal', roomId: 'library', updatedAt: '2026-11-09T00:00:00Z' };
  const parsed = parseLearningActivity(JSON.stringify([initial, { ...initial, source: 'public' }, { ...initial, roomId: 7 }]));
  assert.deepEqual(parsed, [initial]);
  const progress = { courseId: 'words', source: 'personal', sectionId: 'first', position: 2 };
  const afterReading = updateLearningActivity(parsed, progress, '2026-11-09T00:01:00Z');
  assert.equal(afterReading[0].roomId, 'library');
  assert.equal(updateLearningActivity(afterReading, { ...progress, roomId: null }, '2026-11-09T00:02:00Z')[0].roomId, null);
});
test('a later room selection or explicit clearing supersedes the initial route', () => {
  assert.equal(personalCourseRoomId('first', undefined), 'first');
  assert.equal(personalCourseRoomId('first', { roomId: 'second' }), 'second');
  assert.equal(personalCourseRoomId('first', { roomId: null }), null);
  assert.equal(personalCourseRoomId(undefined, {}), undefined);
});

test('reading history accepts only valid local positions and known content sources', () => {
  assert.deepEqual(parseLearningActivity(null), []);
  assert.deepEqual(parseLearningActivity('broken'), []);
  const valid = { courseId: 'a', source: 'personal', updatedAt: '2026-11-09T00:00:00Z', position: 2, finished: false };
  assert.deepEqual(parseLearningActivity(JSON.stringify([valid, { ...valid, position: -1 }, { ...valid, source: 'other' }, { ...valid, sectionId: 2 }, { ...valid, updatedAt: 'bad' }])), [valid]);
});
test('returning to a course retains its real reading position without changing other courses', () => {
  const original = [{ courseId: 'a', source: 'personal', updatedAt: '2026-11-08T00:00:00Z', sectionId: 'unit', position: 3, finished: true }];
  const rows = updateLearningActivity(original, { source: 'public', courseId: 'a' }, '2026-11-09T00:00:00Z');
  const touched = updateLearningActivity(rows, { source: 'personal', courseId: 'a' }, '2026-11-09T01:00:00Z');
  assert.equal(touched.length, 2);
  assert.equal(touched[0].position, 3);
  assert.equal(touched[0].finished, true);
  assert.equal(touched[1].source, 'public');
  assert.equal(original[0].updatedAt, '2026-11-08T00:00:00Z');
});
test('reading a different section replaces the position and recent history stays bounded', () => {
  let rows = [];
  for (let n = 0; n < 14; n++) rows = updateLearningActivity(rows, { courseId: `${n}`, source: 'personal', sectionId: 'a', position: 4, finished: true }, '2026-11-09T00:00:00Z');
  rows = updateLearningActivity(rows, { courseId: '13', source: 'personal', sectionId: 'b', position: 0, finished: false }, '2026-11-09T00:00:01Z');
  assert.equal(rows.length, 12);
  assert.equal(rows[0].position, 0);
  assert.equal(rows[0].finished, false);
});
test('a local game cursor survives ordinary updates and resets when changing sections', () => {
  const initial = [{ courseId: 'words', source: 'personal', sectionId: 'a', position: 4, finished: true, gameStep: 3, gameRevision: 'v1', updatedAt: '2026-11-09T00:00:00Z' }];
  const touched = updateLearningActivity(initial, { source: 'personal', courseId: 'words', roomId: 'room' }, '2026-11-09T00:01:00Z');
  assert.equal(touched[0].gameStep, 3);
  const next = updateLearningActivity(touched, { source: 'personal', courseId: 'words', sectionId: 'b' }, '2026-11-09T00:02:00Z');
  assert.equal(next[0].gameStep, undefined);
  assert.equal(next[0].gameRevision, undefined);
  assert.equal(next[0].position, undefined);
  assert.equal(next[0].finished, undefined);
  assert.equal(next[0].roomId, 'room');
  assert.equal(parseLearningActivity(JSON.stringify([{ ...initial[0], gameStep: -1 }])).length, 0);
  assert.equal(parseLearningActivity(JSON.stringify([{ ...initial[0], gameStep: 110 }]))[0].gameStep, 110);
  assert.equal(parseLearningActivity(JSON.stringify([{ ...initial[0], gameStep: 201 }])).length, 0);
});
test('resume links enter study directly and encode content identifiers', () => {
  assert.equal(learningResumeRoute({ source: 'personal', courseId: 'a/b' }), '/education/my-courses/a%2Fb?start=1');
  assert.equal(learningResumeRoute({ source: 'public', courseId: 'x' }), '/community/education/x?resume=1');
});

test('unsynced personal positions survive recent-history eviction and require a choice when the server differs', () => {
  const local = { courseId: 'words', source: 'personal', sectionId: 'unit', position: 2, finished: true, gameStep: 3,
    syncPending: true, updatedAt: '2026-11-09T00:00:00Z' };
  let rows = [local];
  for (let index = 0; index < 15; index++) rows = updateLearningActivity(rows, { source: 'personal', courseId: String(index) }, '2026-11-09T00:01:00Z');
  assert(rows.some(row => row.courseId === 'words' && row.syncPending));
  assert(parseLearningActivity(JSON.stringify(rows)).some(row => row.courseId === 'words' && row.syncPending));
  const units = [{ id: 'unit', objectiveId: 'objective' }];
  const remote = { objectiveId: 'objective', readingPosition: 2, readingFinished: true, gameStep: 3, gameVersion: 1, contentCurrent: true };
  assert.equal(personalWordCursorNeedsChoice(local, remote, units), false);
  assert.equal(personalWordCursorNeedsChoice(local, { ...remote, gameStep: 1 }, units), true);
  assert.equal(personalWordCursorNeedsChoice(local, { ...remote, contentCurrent: false }, units), true);
  assert.equal(personalWordCursorNeedsChoice(local, null, units), false);
  assert.equal(personalWordCursorNeedsChoice({ ...local, syncPending: false }, { ...remote, gameStep: 1 }, units), false);
  assert.equal(parseLearningActivity(JSON.stringify([{ ...local, source: 'public' }])).length, 0);
  const opened = reconcilePersonalWordCursor(null, 'account:words', { ...local, syncPending: false }, remote, units);
  assert.equal(opened.conflict, false);
  assert.strictEqual(reconcilePersonalWordCursor(opened, 'account:words', local, { ...remote, gameStep: 1 }, units), opened);
  assert.equal(reconcilePersonalWordCursor(opened, 'other:words', local, { ...remote, gameStep: 1 }, units).conflict, true);
});

test('course continuation skips completed units and never substitutes another unit for explicit review', () => {
  const units = ['one', 'two', 'three'].map(id => ({ assessmentId: id, objectiveId: id }));
  const lessons = units.map(unit => ({ ...unit, isComplete: true }));
  assert.equal(courseStudyTarget(units, lessons.slice(0, 1), [0, 2]), 2);
  assert.equal(courseStudyTarget(units, lessons.slice(0, 1), [-1, 0]), 1);
  assert.equal(courseStudyTarget(units, lessons, [1]), -1);
  assert.equal(courseStudyTarget(units, lessons, [], 'two'), 1);
  assert.equal(courseStudyTarget(units, lessons, [0], 'gone'), -1);
});

test('public reading resumes before the first answer and respects completed or retired lessons', () => {
  const units = [{ id: 'a' }, { id: 'b' }];
  const completed = assessmentId => ({ assessmentId, isStarted: true, isComplete: true });
  assert.deepEqual(publicStudyTarget(units, [], 'b', 'a'), { assessment: units[1], started: true });
  assert.deepEqual(publicStudyTarget(units, [completed('old')], 'old', 'b'), { assessment: units[1], started: false });
  assert.deepEqual(publicStudyTarget(units, [completed('b')], 'b', 'b'), { assessment: units[0], started: true });
  assert.equal(publicStudyTarget(units, [completed('a'), completed('b')], 'b').assessment, undefined);
});
