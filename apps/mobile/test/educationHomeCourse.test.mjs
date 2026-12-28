import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyPracticeGoal, chooseEducationHomeCourse, getEducationHomeLesson } from '../src/features/education/utils/educationHomeCourse.ts';

const courses = [
  { id: 'starter-a', isMemoPalStarter: true },
  { id: 'starter-b', isMemoPalStarter: true },
];

test('Home honors the server-selected started incomplete course', () => {
  const progress = { courseId: 'starter-b', lessons: [{ isStarted: true, isComplete: false }] };
  assert.equal(chooseEducationHomeCourse(courses, progress)?.id, 'starter-b');
});

test('Home honors the server-selected latest course when all its lessons are complete', () => {
  const progress = { courseId: 'starter-b', lessons: [{ isStarted: true, isComplete: true }] };
  assert.equal(chooseEducationHomeCourse(courses, progress)?.id, 'starter-b');
});

test('Home offers a starter only when the server reports no course progress', () => {
  assert.equal(chooseEducationHomeCourse(courses, null)?.id, 'starter-a');
});

test('Home can continue a public started course outside the first catalog page', () => {
  const progress = { courseId: 'older-public-course', courseTitle: 'Older public course', lessons: [{ isStarted: true, isComplete: false }] };
  assert.equal(chooseEducationHomeCourse(courses, progress)?.id, 'older-public-course');
});

test('Home presents the actual server-recommended lesson with its position', () => {
  const lessons = [
    { assessmentId: 'first-words', assessmentTitle: 'Everyday Words', isComplete: true },
    { assessmentId: 'at-home', assessmentTitle: 'At Home', isComplete: false },
  ];
  assert.deepEqual(getEducationHomeLesson({ nextRecommendedAssessmentId: 'at-home', lessons }), { lesson: lessons[1], number: 2 });
  assert.deepEqual(getEducationHomeLesson({ nextRecommendedAssessmentId: 'first-words', lessons }), { lesson: lessons[0], number: 1 });
  assert.equal(getEducationHomeLesson({ nextRecommendedAssessmentId: 'unavailable', lessons }), undefined);
  assert.equal(getEducationHomeLesson({ nextRecommendedAssessmentId: null, lessons }), undefined);
});

test('daily goal shares UTC session counts without carrying yesterday into today', () => {
  const today = new Date('2026-12-19T00:00:01Z');
  const days = [{ date: '2026-12-18', sessions: 5 }, { date: '2026-12-19T00:00:00Z', sessions: 2 }];
  assert.deepEqual(dailyPracticeGoal(days, 3, today), { goal: 3, count: 2, ready: true, done: false });
  assert.deepEqual(dailyPracticeGoal(days, 1, today), { goal: 1, count: 2, ready: true, done: true });
  assert.equal(dailyPracticeGoal([], 1, today).count, 0);
  assert.equal(dailyPracticeGoal(undefined, 1, today).ready, false);
});
