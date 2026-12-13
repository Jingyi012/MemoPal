import test from 'node:test';
import assert from 'node:assert/strict';
import { getCrossObjectiveLessons, groupCourseObjectives, mapCourseAssessments } from '../src/features/education/utils/educationCourseUnits.ts';

test('shared practice across units is listed once, while single-objective lessons stay in the path', () => {
  const lessons = [
    { assessmentId: 'lesson-a', objectives: [{ objectiveId: 'a' }] },
    { assessmentId: 'challenge', objectives: [{ objectiveId: 'a' }, { objectiveId: 'b' }] },
    { assessmentId: 'stale', objectives: [{ objectiveId: 'a' }, { objectiveId: 'missing' }] },
    { assessmentId: 'duplicate', objectives: [{ objectiveId: 'a' }, { objectiveId: 'a' }] },
  ];
  assert.deepEqual(getCrossObjectiveLessons(lessons, ['a', 'b']).map(lesson => lesson.assessmentId), ['challenge']);
  assert.deepEqual(getCrossObjectiveLessons(lessons, []), []);
});

test('unit and objective ordering follow author outline and preserve ungrouped material', () => {
  const result = groupCourseObjectives({ objectives: [{ id: 'a' }, { id: 'b' }, { id: 'c' }], units: [
    { id: 'second', title: 'Second', position: 2, objectiveIds: ['b', 'a'] },
    { id: 'first', title: 'First', position: 1, objectiveIds: [] },
  ] });
  assert.deepEqual(result.map(g => g.id), ['first', 'second', 'ungrouped']);
  assert.deepEqual(result[1].objectives.map(o => o.id), ['b', 'a']);
  assert.deepEqual(result[2].objectives.map(o => o.id), ['c']);
});
test('legacy courses and empty courses retain a visible path', () => {
  assert.deepEqual(groupCourseObjectives({ objectives: [{ id: 'a' }] })[0].objectives, [{ id: 'a' }]);
  assert.equal(groupCourseObjectives({ objectives: [] }).length, 1);
});
test('stale references do not lose or duplicate real learning content', () => {
  const groups = groupCourseObjectives({ objectives: [{ id: 'a' }, { id: 'b' }], units: [
    { id: 'u', title: 'Unit', position: 1, objectiveIds: ['missing', 'a', 'a'] },
  ] });
  assert.deepEqual(groups.flatMap(group => group.objectives.map(item => item.id)), ['a', 'b']);
});

test('the V2 course map keeps cross-unit and unassigned published lessons accessible', () => {
  const course = {
    objectives: [{ id: 'a' }, { id: 'b' }],
    units: [
      { id: 'b-unit', title: 'B', position: 2, objectiveIds: ['b'] },
      { id: 'a-unit', title: 'A', position: 1, objectiveIds: ['a'] },
    ],
    assessments: [{ id: 'shared' }, { id: 'unassigned' }, { id: 'unit-b' }],
  };
  const progress = [
    { assessmentId: 'shared', objectives: [{ objectiveId: 'b' }, { objectiveId: 'a' }] },
    { assessmentId: 'unit-b', objectives: [{ objectiveId: 'b' }] },
  ];
  const result = mapCourseAssessments(course, progress);
  assert.deepEqual(result.units.map((unit) => unit.assessments.map(({ id }) => id)), [['shared'], ['unit-b']]);
  assert.deepEqual(result.unassigned.map(({ id }) => id), ['unassigned']);
  assert.deepEqual(mapCourseAssessments(course, []).unassigned, course.assessments);
});
