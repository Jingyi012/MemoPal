import test from 'node:test';
import assert from 'node:assert/strict';
import { activityCountsByDay, calendarWeeks, localDayKey } from '../src/features/gamification/achievements/utils/learningCalendar.ts';

test('the calendar places leap days in a Monday-first grid', () => {
  const weeks = calendarWeeks(new Date(2024, 1, 1));
  assert.deepEqual(weeks[0], [null, null, null, 1, 2, 3, 4]);
  assert.deepEqual(weeks.at(-1), [26, 27, 28, 29, null, null, null]);
  assert.equal(calendarWeeks(new Date(2026, 2, 1)).length, 6);
});

test('the calendar groups completed activities by the device date and preserves distinct kinds', () => {
  const before = new Date(2026, 9, 31, 23, 59);
  const after = new Date(2026, 10, 1, 0, 1);
  const counts = activityCountsByDay([
    { completedAt: before.toISOString(), kind: 'lesson', durationMs: null },
    { completedAt: after.toISOString(), kind: 'review', durationMs: 200 },
    { completedAt: after.toISOString(), durationMs: 100 },
    { completedAt: 'invalid', kind: 'review', durationMs: 100 },
  ]);
  assert.deepEqual(counts.get(localDayKey(before)), { lesson: 1, review: 0, practice: 0 });
  assert.deepEqual(counts.get(localDayKey(after)), { lesson: 0, review: 1, practice: 1 });
});

