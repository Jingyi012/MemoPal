import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import {
  bindStarterGameQuestions,
  nextStarterGameStep,
  reconcileSavedStarterGameStep,
  starterGameAnswer,
} from '../src/features/education/utils/starterGameQuestions.ts';

import { configuredPublicPractice } from '../src/features/education/utils/configuredPublicPractice.ts';
import { personalWordQuestionPrompt } from '../src/features/education/utils/personalWordPractice.ts';

test('all production groups use dynamic practice, shuffled grading and a room with enough spots', () => {
  const catalog = JSON.parse(
    readFileSync(new URL('../src/features/onboarding/assets/starter-rooms.json', import.meta.url))
  );
  const directory = new URL('../../api/src/MemoPal.Api/Security/StarterCourses/', import.meta.url);
  let count = 0;
  for (const file of readdirSync(directory).filter((name) => name.endsWith('.json'))) {
    const course = JSON.parse(readFileSync(new URL(file, directory)));
    for (const unit of course.units)
      for (const group of unit.lessons) {
        const assessmentId = 'public-word-' + group.id;
        const studyItems = group.words.map((word, index) => ({
          id: word.id,
          primary: word.name,
          secondary: word.meaning,
          position: index + 1,
          languageCode: course.language,
        }));
        const lesson = configuredPublicPractice(
          catalog,
          { ...course, languageCode: course.language },
          { title: group.title, studyItems },
          assessmentId,
          () => true
        );
        assert.equal(lesson.starterRoom.recallCount, studyItems.length);
        const questions = lesson.words.map((word, index) => ({
          question: {
            id: `${assessmentId}-q${String(index + 1).padStart(2, '0')}`,
            type: 'fill-blank',
            fillMode: 'text',
            prompt: personalWordQuestionPrompt(course.language, word.name, word.meaning),
          },
        }));
        const session = { assessmentId, assessmentVersion: 2, questions: questions.reverse() };
        const bindings = bindStarterGameQuestions(session, lesson.words, lesson.activities, course.language);
        assert.equal(bindings.length, studyItems.length);
        const next = bindings[bindings.length - 1];
        assert.equal(
          nextStarterGameStep(
            { ...session, isComplete: false, nextQuestionId: next.questionId },
            lesson.words,
            lesson.activities,
            course.language
          ),
          next.activityIndex
        );
        assert.equal(
          nextStarterGameStep(
            { ...session, isComplete: true, nextQuestionId: next.questionId },
            lesson.words,
            lesson.activities,
            course.language
          ),
          null
        );
        assert.equal(
          nextStarterGameStep(
            { ...session, isComplete: false, nextQuestionId: 'unknown' },
            lesson.words,
            lesson.activities,
            course.language
          ),
          null
        );
        const first = bindings[0];
        const solved = {
          ...session,
          questions: session.questions.map((item) => ({
            ...item,
            progress: { latestCorrect: item.question.id === first.questionId },
          })),
        };
        if (first.activityIndex < lesson.activities.length - 1) {
          assert.equal(
            reconcileSavedStarterGameStep(
              first.activityIndex,
              solved,
              lesson.words,
              lesson.activities,
              course.language
            ),
            first.activityIndex + 1
          );
          assert.equal(
            reconcileSavedStarterGameStep(
              first.activityIndex,
              session,
              lesson.words,
              lesson.activities,
              course.language
            ),
            first.activityIndex
          );
          assert.equal(
            reconcileSavedStarterGameStep(
              first.activityIndex,
              { ...solved, assessmentVersion: 3 },
              lesson.words,
              lesson.activities,
              course.language
            ),
            first.activityIndex
          );
        }
        const last = bindings.find((item) => item.activityIndex === lesson.activities.length - 1);
        if (last) {
          const lastSolved = {
            ...session,
            questions: session.questions.map((item) => ({
              ...item,
              progress: { latestCorrect: item.question.id === last.questionId },
            })),
          };
          assert.equal(
            reconcileSavedStarterGameStep(
              last.activityIndex,
              lastSolved,
              lesson.words,
              lesson.activities,
              course.language
            ),
            lesson.activities.length
          );
          assert.equal(
            reconcileSavedStarterGameStep(
              last.activityIndex,
              session,
              lesson.words,
              lesson.activities,
              course.language
            ),
            last.activityIndex
          );
        }
        const altered = structuredClone(session.questions);
        altered[0].question.prompt = 'Changed';
        assert.equal(
          bindStarterGameQuestions(
            { ...session, questions: altered },
            lesson.words,
            lesson.activities,
            course.language
          ),
          null
        );
        assert.equal(
          bindStarterGameQuestions(
            { ...session, assessmentVersion: 3 },
            lesson.words,
            lesson.activities,
            course.language
          ),
          null
        );
        count++;
      }
  }
  assert.equal(count, 90);
});

test('spelling restores spaces without replacing a wrong answer with the correct word', () => {
  const binding = { activity: { kind: 'spell' }, word: { name: 'ice cream' } };
  assert.deepEqual(starterGameAnswer(binding, 'icecreem'), { type: 'text', textValue: 'ice creem' });
});
