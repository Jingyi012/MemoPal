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

test('the course map keeps cross-unit and unassigned published lessons accessible', () => {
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

import { answerTokens, distinctPictureChoices } from '../src/features/onboarding/utils/answerTokens.ts';

test('listening retains the distinguishing word in every superlative', () => {
  const labels = ['the fastest', 'the tallest', 'the shortest', 'the heaviest', 'the coldest', 'di atas', '真正的友情'];
  assert.deepEqual(labels.map(label => answerTokens(label).join(' ')), labels);
  assert.deepEqual(answerTokens('the  tallest'), ['the', 'tallest']);
});

test('cached page titles cannot override authored lesson order or move completion', () => {
  const ids = ['95', '95-96', '96-97', '98-99', '99-100', '101', '102-104'];
  const course = { objectives: ids.map(id => ({ id })), units: [{id: 'unit10', position: 10, objectiveIds: ids}],
    assessments: [...ids].sort().map(id => ({ id })) };
  const lessons = ids.map(id => ({ assessmentId: id, isComplete: id === '101', objectives: [{ objectiveId: id }] }));
  const result = mapCourseAssessments(course, lessons);
  assert.deepEqual(result.units[0].assessments.map(item => item.id), ids);
  assert.equal(result.byAssessment.get('101').isComplete, true);
  assert.equal(course.assessments[0].id, '101');
});

test('replace distractors even when the entire initial set shares the picture', () => {
  const words = ['开学日', '周会', '告诉', '河流', '学校'].map((name, i) => ({ id: String(i), name, image: i < 3 ? 'assembly' : name }));
  const result = distinctPictureChoices(words.slice(0, 3), words, words[1], item => item.image);
  assert.deepEqual(result.map(x => x.name), ['河流', '周会', '学校']);
});
