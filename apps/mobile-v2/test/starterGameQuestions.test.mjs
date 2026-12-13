import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { bindStarterGameQuestions, nextStarterGameStep, reconcileSavedStarterGameStep, starterGameAnswer } from '../src/features/education/utils/starterGameQuestions.ts';

test('binds every packaged scored activity to its shuffled server question and preserves the learner response', () => {
  const catalog = JSON.parse(readFileSync(new URL('../src/features/onboarding/assets/starter-curriculum.json', import.meta.url), 'utf8'));
  let count = 0;
  for (const course of catalog.courses) for (const unit of course.units) for (const lesson of unit.lessons) {
    const assessmentId = `system-v2-${course.id}-${lesson.id}`;
    const scored = lesson.activities.filter(activity => activity.kind === 'spell' || activity.kind === 'meaning');
    const questions = scored.map((activity, index) => {
      const word = lesson.words.find(item => item.id === activity.wordId);
      const id = `${assessmentId}-q${String(index + 1).padStart(2, '0')}`;
      const question = activity.kind === 'spell'
        ? { id, type: 'fill-blank', fillMode: 'text', prompt: course.language === 'ms' ? `Eja perkataan ini: ${word.meaning}` : `Spell the word for this meaning: ${word.meaning}` }
        : { id, type: 'single-choice', prompt: course.language === 'zh-Hans' ? `哪一个词符合这个意思？${word.meaning}` : course.language === 'ms' ? `Perkataan manakah yang sepadan dengan maksud ini? ${word.meaning}` : `Which word matches this meaning? ${word.meaning}`,
          options: activity.options.map(optionId => ({ id: optionId, label: lesson.words.find(item => item.id === optionId).name })) };
      return { question };
    });
    const session = { assessmentId, assessmentVersion: 2, questions: questions.reverse() };
    const bindings = bindStarterGameQuestions(session, lesson.words, lesson.activities, course.language);
    assert(bindings, assessmentId);
    assert.equal(bindings.length, scored.length);
    const next = bindings[bindings.length - 1];
    assert.equal(nextStarterGameStep({ ...session, isComplete: false, nextQuestionId: next.questionId }, lesson.words, lesson.activities, course.language), next.activityIndex);
    assert.equal(nextStarterGameStep({ ...session, isComplete: true, nextQuestionId: next.questionId }, lesson.words, lesson.activities, course.language), null);
    assert.equal(nextStarterGameStep({ ...session, isComplete: false, nextQuestionId: 'unknown' }, lesson.words, lesson.activities, course.language), null);
    const first = bindings[0];
    const solved = { ...session, questions: session.questions.map(item => ({ ...item,
      progress: { latestCorrect: item.question.id === first.questionId } })) };
    if (first.activityIndex < lesson.activities.length - 1) {
      assert.equal(reconcileSavedStarterGameStep(first.activityIndex, solved, lesson.words, lesson.activities, course.language), first.activityIndex + 1);
      assert.equal(reconcileSavedStarterGameStep(first.activityIndex, session, lesson.words, lesson.activities, course.language), first.activityIndex);
      assert.equal(reconcileSavedStarterGameStep(first.activityIndex, { ...solved, assessmentVersion: 3 }, lesson.words, lesson.activities, course.language), first.activityIndex);
    }
    const last = bindings.find(item => item.activityIndex === lesson.activities.length - 1);
    if (last) {
      const lastSolved = { ...session, questions: session.questions.map(item => ({ ...item,
        progress: { latestCorrect: item.question.id === last.questionId } })) };
      assert.equal(reconcileSavedStarterGameStep(last.activityIndex, lastSolved, lesson.words, lesson.activities, course.language), lesson.activities.length);
      assert.equal(reconcileSavedStarterGameStep(last.activityIndex, session, lesson.words, lesson.activities, course.language), last.activityIndex);
    }
    for (const binding of bindings) {
      if (binding.activity.kind === 'meaning') {
        const other = binding.activity.options.find(id => id !== binding.word.id);
        assert.deepEqual(starterGameAnswer(binding, other), { type: 'single-choice', optionId: other });
        assert.equal(starterGameAnswer(binding, 'unknown'), null);
      } else {
        const compact = binding.word.name.replace(/\s/g, '');
        assert.deepEqual(starterGameAnswer(binding, compact), { type: 'text', textValue: binding.word.name });
        assert.equal(starterGameAnswer(binding, ''), null);
      }
    }
    assert.equal(bindStarterGameQuestions({ ...session, assessmentVersion: 3 }, lesson.words, lesson.activities, course.language), null);
    assert.equal(bindStarterGameQuestions({ ...session, questions: session.questions.slice(1) }, lesson.words, lesson.activities, course.language), null);
    const altered = session.questions.map((item, index) => index === 0 ? { question: { ...item.question, prompt: 'Changed' } } : item);
    assert.equal(bindStarterGameQuestions({ ...session, questions: altered }, lesson.words, lesson.activities, course.language), null);
    count++;
  }
  assert.equal(count, 11);
});

test('spelling restores spaces without replacing a wrong answer with the correct word', () => {
  const binding = { activity: { kind: 'spell' }, word: { name: 'ice cream' } };
  assert.deepEqual(starterGameAnswer(binding, 'icecreem'), { type: 'text', textValue: 'ice creem' });
});
