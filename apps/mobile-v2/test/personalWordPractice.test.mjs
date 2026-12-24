import assert from 'node:assert/strict';
import { reviewLearningRoute } from '../src/features/practice-attempts/utils/reviewLearningRoute.ts';
import test from 'node:test';
import { integratesAllPersonalQuestions, personalWordGameRevision, personalWordPractice, personalWordQuestionPrompt, supportsPersonalWordPractice } from '../src/features/education/utils/personalWordPractice.ts';
import { normalizeWrittenWord } from '../src/features/onboarding/utils/writtenWord.ts';
import { androidSpeechSetup, androidWordOptions, matchesSpokenWord, speechLanguage, spokenVerdict, speechErrorKey, speechPackAction } from '../src/features/onboarding/utils/spokenWord.ts';
import { shuffleLetterTiles } from '../src/features/onboarding/utils/shuffleLetterTiles.ts';
import { checkPersonalWordAnswer, parsePendingPersonalWordCheck } from '../src/features/education/utils/personalWordCheck.ts';
import { nextPublicStudyStep, restorePublicGameStep, shouldShowPublicStudyPrelude } from '../src/features/education/utils/publicWordStudyFlow.ts';

test('review opens the linked public lesson, private unit, or the memory import', () => {
  const review = { memorySetId: 'memory' };
  assert.deepEqual(reviewLearningRoute(review), { pathname: '/education/import-memory', params: { memorySetId: 'memory' } });
  assert.deepEqual(reviewLearningRoute({ ...review, courseId: 'private', objectiveId: 'unit' }),
    { pathname: '/education/my-courses/[courseId]', params: { courseId: 'private', reviewMemoryId: 'memory', start: '1', reviewObjectiveId: 'unit' } });
  assert.deepEqual(reviewLearningRoute({ ...review, courseId: 'public', courseIsPublic: true, assessmentId: 'lesson' }),
    { pathname: '/community/education/[courseId]', params: { courseId: 'public', reviewMemoryId: 'memory', resume: '1', lesson: 'lesson' } });
});

test('completed public lessons repeat discovery while active assessments resume in place', () => {
  assert.equal(shouldShowPublicStudyPrelude({ isStarted: false, isComplete: false }, false), true);
  assert.equal(shouldShowPublicStudyPrelude({ isStarted: true, isComplete: false }, false), false);
  assert.equal(shouldShowPublicStudyPrelude({ isStarted: true, isComplete: false }, false, true), true);
  assert.equal(shouldShowPublicStudyPrelude({ isStarted: true, isComplete: false }, true, true), false);
  assert.equal(shouldShowPublicStudyPrelude({ isStarted: true, isComplete: true }, false), true);
  assert.equal(shouldShowPublicStudyPrelude({ isStarted: true, isComplete: true }, true), false);
  assert.equal(shouldShowPublicStudyPrelude(undefined, false), false);
});

test('public study runs each language game before the next objective and preserves the scored assessment', () => {
  assert.equal(nextPublicStudyStep('discovery', true, false, true), 'games');
  assert.equal(nextPublicStudyStep('games', true, false, true), 'nextObjective');
  assert.equal(nextPublicStudyStep('discovery', false, false, true), 'nextObjective');
  assert.equal(nextPublicStudyStep('games', true, false, false), 'assessment');
  assert.equal(nextPublicStudyStep('games', true, true, false), 'room');
});

test('public game restoration requires the same content revision and a valid step', () => {
  assert.equal(restorePublicGameStep(2, 'v1', 'v1', 4), 2);
  assert.equal(restorePublicGameStep(2, 'v1', 'v2', 4), null);
  assert.equal(restorePublicGameStep(4, 'v1', 'v1', 4), null);
  assert.equal(restorePublicGameStep(-1, 'v1', 'v1', 4), null);
});

function card(id, position, primary, secondary = null, languageCode = 'en') {
  return { id, position, primary, secondary, languageCode, kind: 'LanguageItem' };
}

test('uses listening as the clue when a saved word has no usable meaning', () => {
  assert.equal(personalWordQuestionPrompt('en', 'apple', ''), 'Listen and write the word.');
  assert.equal(personalWordQuestionPrompt('zh-Hans', '苹果', '苹果的意思'), '听录音并写出词语。');
  assert.equal(personalWordQuestionPrompt('en', 'apple', 'fruit'), 'Write the word for this clue: fruit');
});

test('linked questions become word games without repeating existing spelling activities', () => {
  const cards = [card('a', 0, 'apple', 'fruit'), card('b', 1, 'pear', 'fruit'), card('c', 2, 'plum', 'fruit')];
  const games = personalWordPractice(cards, 'en', () => false, ['a', 'b', 'c']);
  assert.deepEqual(games.activities.filter(item => item.kind === 'spell' || item.kind === 'write').map(item => item.wordId), ['a', 'b', 'c']);
  const links = cards.map(item => ({ studyItemId: item.id, questionId: `question-${item.id}` }));
  assert.equal(integratesAllPersonalQuestions(3, links, games.activities), true);
  assert.equal(integratesAllPersonalQuestions(4, links, games.activities), false);
  assert.equal(integratesAllPersonalQuestions(undefined, links, games.activities), false);
  assert.equal(integratesAllPersonalQuestions(2, [links[0], links[0]], games.activities), false);
  const longCards = [card('long', 0, 'x'.repeat(121), 'clue')];
  const longGames = personalWordPractice(longCards, 'en', () => false, ['long']);
  assert.equal(integratesAllPersonalQuestions(1, [{ studyItemId: 'long', questionId: 'q' }], longGames.activities), false);
});

test('unreadable pending answers are retained for an explicit user decision', () => {
  assert.equal(parsePendingPersonalWordCheck(null), null);
  const pending = { sessionId: 's', questionId: 'q', requestId: 'r', expectedVersion: 1, text: 'answer' };
  assert.deepEqual(parsePendingPersonalWordCheck(JSON.stringify(pending)), pending);
  for (const raw of ['', '{', '[]', JSON.stringify({ ...pending, expectedVersion: 0 }), JSON.stringify({ ...pending, questionId: 4 })]) {
    assert.throws(() => parsePendingPersonalWordCheck(raw), error => error.code === 'pending-answer-unreadable');
  }
});

test('personal word checks persist and replay the same request after a lost response', async () => {
  const session = { sessionId: 'session', courseId: 'course', assessmentId: 'assessment', version: 1,
    questions: [{ question: { id: 'question', type: 'fill-blank', fillMode: 'text' } }] };
  let pending = null;
  let loseResponse = true;
  const sent = [];
  const deps = { read: async () => pending, write: async value => { pending = value; }, clear: async () => { pending = null; },
    start: async () => session, refresh: async () => session, createId: () => 'stable-id', isCurrent: () => true,
    send: async value => { sent.push(value); if (loseResponse) { loseResponse = false; throw new Error('offline'); }
      return { isCorrect: false, sessionVersion: 2 }; } };
  const input = { courseId: 'course', assessmentId: 'assessment', questionId: 'question', text: 'wrong answer' };
  await assert.rejects(checkPersonalWordAnswer(input, deps), /offline/);
  assert.equal(pending.requestId, 'stable-id');
  const result = await checkPersonalWordAnswer(input, deps);
  assert.equal(result.isCorrect, false);
  assert.deepEqual(sent[0], sent[1]);
  assert.equal(pending, null);
  await assert.rejects(checkPersonalWordAnswer(input, { ...deps, write: async () => { throw new Error('storage failed'); },
    send: async () => { throw new Error('must not send'); } }), /storage failed/);
});

test('personal word check keeps its request identity across a version conflict', async () => {
  const session = { sessionId: 's', courseId: 'c', assessmentId: 'a', version: 1,
    questions: [{ question: { id: 'q', type: 'fill-blank', fillMode: 'text', objectiveId: 'o', prompt: 'clue' } }] };
  let pending = null;
  const sent = [];
  const deps = { read: async () => pending, write: async value => { pending = value; }, clear: async () => { pending = null; },
    start: async () => session, refresh: async () => ({ ...session, version: 4 }), createId: () => 'same-id', isCurrent: () => true,
    send: async value => { sent.push(value); if (sent.length === 1) throw { response: { status: 409 } };
      return { isCorrect: true, sessionVersion: 5 }; } };
  const input = { courseId: 'c', assessmentId: 'a', questionId: 'q', objectiveId: 'o', prompt: 'clue', text: 'apple' };
  assert.equal((await checkPersonalWordAnswer(input, deps)).isCorrect, true);
  assert.equal(sent[0].requestId, sent[1].requestId);
  assert.equal(sent[1].expectedVersion, 4);
  assert.equal(pending, null);
  await assert.rejects(checkPersonalWordAnswer({ ...input, prompt: 'changed' }, deps), /question changed/);
  await assert.rejects(checkPersonalWordAnswer(input, { ...deps, start: async () => { throw { response: { status: 404 } }; } }),
    error => error.code === 'learning-content-changed');
  await assert.rejects(checkPersonalWordAnswer(input, { ...deps, isCurrent: () => false }), /session changed/);
});

test('an uncertain previous answer is reconciled before a different question is submitted', async () => {
  const session = { sessionId: 's', courseId: 'c', assessmentId: 'a', version: 3,
    questions: [{ question: { id: 'q1', type: 'fill-blank', fillMode: 'text' } }, { question: { id: 'q2', type: 'fill-blank', fillMode: 'text' } }] };
  let pending = { sessionId: 's', questionId: 'q1', requestId: 'old-id', expectedVersion: 2, text: 'old answer' };
  const sent = [];
  const deps = { read: async () => pending, write: async value => { pending = value; }, clear: async () => { pending = null; },
    start: async () => session, refresh: async () => session, createId: () => 'new-id', isCurrent: () => true,
    send: async value => { sent.push(value); return { isCorrect: true, sessionVersion: sent.length === 1 ? 4 : 5 }; } };
  await checkPersonalWordAnswer({ courseId: 'c', assessmentId: 'a', questionId: 'q2', text: 'new answer' }, deps);
  assert.deepEqual(sent.map(value => [value.questionId, value.requestId, value.expectedVersion]), [['q1', 'old-id', 2], ['q2', 'new-id', 4]]);
  assert.equal(pending, null);
  pending = { sessionId: 's', questionId: 'removed', requestId: 'old-id', expectedVersion: 2, text: 'old answer' };
  await assert.rejects(checkPersonalWordAnswer({ courseId: 'c', assessmentId: 'a', questionId: 'q2', text: 'new answer' }, deps), /session changed/);
  assert.equal(sent.length, 2);
});

test('account changes and failed cleanup keep the recorded request recoverable', async () => {
  const session = { sessionId: 's', courseId: 'c', assessmentId: 'a', version: 1,
    questions: [{ question: { id: 'q', type: 'fill-blank', fillMode: 'text' } }] };
  const input = { courseId: 'c', assessmentId: 'a', questionId: 'q', text: 'answer' };
  let pending = null, active = true, failClear = false;
  const sent = [];
  const deps = { read: async () => pending, write: async value => { pending = value; },
    clear: async () => { if (failClear) throw new Error('storage failed'); pending = null; },
    start: async () => session, refresh: async () => session, createId: () => 'request', isCurrent: () => active,
    send: async value => { sent.push(value); return { isCorrect: true, sessionVersion: 2 }; } };
  await assert.rejects(checkPersonalWordAnswer(input, { ...deps, write: async value => { pending = value; active = false; } }), /session changed/);
  assert.equal(sent.length, 0);
  active = true; failClear = true;
  await assert.rejects(checkPersonalWordAnswer(input, deps), /storage failed/);
  assert.equal(pending.requestId, 'request');
  failClear = false;
  await checkPersonalWordAnswer(input, deps);
  assert.deepEqual(sent[0], sent[1]);
  assert.equal(pending, null);
});

test('a rejected answer is cleared for editing, while uncertain failures remain recoverable', async () => {
  const session = { sessionId: 's', courseId: 'c', assessmentId: 'a', version: 1,
    questions: [{ question: { id: 'q', type: 'fill-blank', fillMode: 'text' } }] };
  let pending = null;
  const deps = { read: async () => pending, write: async value => { pending = value; }, clear: async () => { pending = null; },
    start: async () => session, refresh: async () => session, createId: () => 'request', isCurrent: () => true,
    send: async () => { throw { response: { status: 400 } }; } };
  const input = { courseId: 'c', assessmentId: 'a', questionId: 'q', text: 'answer' };
  await assert.rejects(checkPersonalWordAnswer(input, deps), error => error.code === 'answer-rejected');
  assert.equal(pending, null);
  await assert.rejects(checkPersonalWordAnswer(input, { ...deps, send: async () => { throw new Error('offline'); } }), /offline/);
  assert.equal(pending.requestId, 'request');
});

test('builds ordered practice from saved words and uses available artwork and meanings', () => {
  const games = personalWordPractice([
    card('c', 2, 'radar', 'tracking system'), card('a', 0, 'apple', 'fruit'), card('b', 1, 'pear', 'Fruit'),
  ], 'en', word => word === 'apple');
  assert.deepEqual(games.words.map(word => word.id), ['a', 'b', 'c']);
  assert.deepEqual(games.activities.map(activity => activity.kind), [
    'listen', 'listen', 'listen', 'speak', 'speak', 'speak', 'spell', 'spell', 'picture', 'meaning',
  ]);
  for (const activity of games.activities.filter(activity => activity.options)) {
    assert.equal(new Set(activity.options).size, activity.options.length);
    assert(activity.options.includes(activity.wordId));
  }
  const meanings = games.activities.find(activity => activity.kind === 'meaning');
  assert.equal(meanings.options.length, 2);
});

test('creates a solvable mixed tile bank for palindromes and omits activities that lack a clue or distractor', () => {
  const get = (cards, language = 'en') => personalWordPractice(cards, language, () => false);
  const games = get([card('a', 0, 'Radar')]);
  assert.deepEqual(games.activities.map(activity => activity.kind), ['speak', 'spell']);
  const tiles = shuffleLetterTiles(games.activities[1].letters, 'Radar', () => 0);
  assert.notEqual(tiles.join('').toLowerCase(), 'radar');
  assert.deepEqual([...tiles].sort(), [...'Radar'].sort());
  const chinese = get([card('a', 0, '海岸', null, 'zh-Hans'), card('b', 1, '河流', null, 'zh-Hans')], 'zh-Hans');
  assert.deepEqual(chinese.activities.map(activity => activity.kind), ['listen', 'listen', 'speak', 'speak', 'write', 'write']);
  const long = get([card('a', 0, 'an unusually long phrase')]);
  assert.deepEqual(long.activities.map(activity => activity.kind), ['speak', 'write']);
});

test('spelling tiles shuffle on entry while preserving duplicates and avoiding obvious orders', () => {
  const word = 'apple';
  const letters = [...word];
  const seeded = seed => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
  const arrangements = new Set();
  for (let seed = 1; seed <= 20; seed++) {
    const tiles = shuffleLetterTiles(letters, word, seeded(seed));
    assert.deepEqual([...tiles].sort(), [...letters].sort());
    assert.notEqual(tiles.join(''), word);
    assert.notEqual(tiles.join(''), [...word].reverse().join(''));
    arrangements.add(tiles.join(''));
  }
  assert(arrangements.size > 1);
  assert.equal(shuffleLetterTiles(['a', 'b'], 'ab', () => 0).join(''), 'ba');
  assert.deepEqual(shuffleLetterTiles(['a', 'a'], 'aa', () => 0), ['a', 'a']);
  assert.deepEqual(letters, [...word]);
});

test('choice games exclude visually equivalent labels and skip a question without a distinct option', () => {
  const duplicate = [card('a', 0, 'Apple', 'fruit'), card('b', 1, 'Ａｐｐｌｅ', 'ＦＲＵＩＴ')];
  const onlyDuplicates = personalWordPractice(duplicate, 'en', () => true);
  assert(!onlyDuplicates.activities.some(activity => ['listen', 'picture', 'meaning'].includes(activity.kind)));

  const games = personalWordPractice([...duplicate, card('c', 2, 'Pear', 'pear fruit')], 'en', () => true);
  for (const activity of games.activities.filter(item => item.options)) {
    const labels = activity.options.map(id => {
      const word = games.words.find(item => item.id === id);
      return (activity.kind === 'meaning' ? word.meaning : word.name).normalize('NFKC').trim().toLowerCase();
    });
    assert.equal(new Set(labels).size, labels.length);
    assert(labels.length > 1);
  }
});

test('written answers accept keyboard width, case and spacing while rejecting other words', () => {
  assert.equal(normalizeWrittenWord(' Ａ p p l e '), normalizeWrittenWord('apple'));
  assert.equal(normalizeWrittenWord('海 岸'), normalizeWrittenWord('海岸'));
  assert.notEqual(normalizeWrittenWord('海安'), normalizeWrittenWord('海岸'));
});

test('speaking feedback matches complete words and phrases, not substrings', () => {
  assert.equal(matchesSpokenWord('I said APPLE!', 'apple'), true);
  assert.equal(matchesSpokenWord('New York.', 'new york'), true);
  assert.equal(matchesSpokenWord('hot tea', 'tea'), true);
  assert.equal(matchesSpokenWord('steam', 'tea'), false);
  assert.equal(matchesSpokenWord('catalog', 'cat'), false);
  assert.equal(matchesSpokenWord('the pear tree', 'pear'), true);
  assert.equal(matchesSpokenWord('海岸。', '海岸'), true);
  assert.equal(matchesSpokenWord('海 岸', '海岸'), true);
  assert.equal(matchesSpokenWord('海岸线', '海岸'), false);
  assert.equal(matchesSpokenWord('anything', ''), false);
});

test('uses word practice for text content with a consistent language', () => {
  assert.equal(personalWordPractice([], 'en', () => false), undefined);
  assert.ok(personalWordPractice([{ ...card('a', 0, 'concept'), kind: 'Concept' }], 'en', () => false));
  assert.equal(personalWordPractice([card('a', 0, '书', null, 'zh-Hans')], 'en', () => false).words[0].languageCode, 'zh-Hans');
  assert.equal(supportsPersonalWordPractice([card('a', 0, '书', null, 'zh-Hans')], 'zh-Hans'), true);
  assert.equal(supportsPersonalWordPractice([{ ...card('a', 0, 'concept'), kind: 'Concept' }], 'en'), true);
  assert.equal(supportsPersonalWordPractice([{ ...card('a', 0, 'concept', null, null), kind: 'Concept' }], null), false);
  assert.equal(supportsPersonalWordPractice([card('a', 0, '书', null, 'zh-Hans')], 'en'), true);
  const mixed = personalWordPractice([card('a', 0, 'apple', 'fruit', 'en'), card('b', 1, '书', 'book', 'zh-Hans')], null, () => false);
  assert.deepEqual(mixed.words.map(word => word.languageCode), ['en', 'zh-Hans']);
  assert.equal(supportsPersonalWordPractice([{ ...card('a', 0, 'apple', 'fruit'), kind: 'VocabularyPair' }], 'en'), true);
  assert.ok(personalWordPractice([{ ...card('a', 0, 'apple', 'fruit'), kind: 'VocabularyPair' }], 'en', () => false));
  const sentence = { ...card('a', 0, 'Plants need sunlight.', '植物需要阳光'), kind: 'VerbatimText' };
  assert.equal(supportsPersonalWordPractice([sentence], 'en'), true);
  assert.deepEqual(personalWordPractice([sentence], 'en', () => false).activities.map(activity => activity.kind), ['speak', 'write']);
});

test('spreads five listening questions across a ten-word lesson and keeps three speaking prompts', () => {
  const cards = Array.from({ length: 10 }, (_, index) => card(String(index), index, `word${index}`));
  const games = personalWordPractice(cards, 'en', () => false);
  const listening = games.activities.filter(activity => activity.kind === 'listen');
  assert.deepEqual(listening.map(activity => activity.wordId), ['0', '2', '4', '6', '8']);
  assert.equal(games.activities.filter(activity => activity.kind === 'speak').length, 3);
  assert(listening.every(activity => activity.options.length === 4 && activity.options.includes(activity.wordId)));
});

test('game cursor revision changes with content or question order without containing word text', () => {
  const items = [{ ...card('a', 0, 'private word'), contentVersion: 1 }, { ...card('b', 1, 'another'), contentVersion: 1 }];
  const games = personalWordPractice(items, 'en', () => false);
  const revision = personalWordGameRevision(items, games.activities);
  assert.doesNotMatch(revision, /private word|another/);
  assert.notEqual(revision, personalWordGameRevision([{ ...items[0], contentVersion: 2 }, items[1]], games.activities));
  assert.notEqual(revision, personalWordGameRevision(items, [...games.activities].reverse()));
});

test('adding meanings to a linked word list enables vocabulary choices without replacing listening or writing', () => {
  const words = ['apple', 'pear', 'grape'].map((primary, position) =>
    ({ id: String(position), position, primary, secondary: null, languageCode: 'en' }));
  const kinds = entries => personalWordPractice(entries, 'en', name => name === 'apple', entries.map(item => item.id))
    .activities.map(activity => activity.kind);
  const before = kinds(words);
  assert.deepEqual(before, ['listen', 'listen', 'listen', 'speak', 'speak', 'speak', 'spell', 'spell', 'write', 'picture']);
  const enriched = words.map((item, index) => ({ ...item, secondary: ['苹果', '梨', '葡萄'][index] }));
  assert.deepEqual(kinds(enriched), [...before, 'meaning']);
});

test('an uploaded word picture enables the same activity before and after saving', () => {
  const plan = ids => personalWordPractice(ids.map((id, position) => ({
    id, position, primary: ['book', 'water'][position], secondary: ['书', '水'][position], languageCode: 'en',
    imagePath: position === 0 ? '/content/course-cover/book_0123456789abcdef.webp' : null,
  })), 'en', () => false, ids);
  const preview = plan(['0', '1']);
  const saved = plan(['saved-a', 'saved-b']);
  assert.equal(saved.words[0].image, preview.words[0].image);
  assert.equal(saved.activities.find(activity => activity.kind === 'picture').wordId, 'saved-a');
  assert.deepEqual(saved.activities.map(activity => activity.kind), preview.activities.map(activity => activity.kind));
});

test('speaking accepts a closely ranked exact alternative but never an unrelated or uncertain guess', () => {
  const verdict = (confidence, transcript = 'rhythm') => spokenVerdict({
    isFinal: true, results: [{ transcript: 'written', confidence: 0.87 }, { transcript, confidence }],
  }, 'rhythm');
  assert.equal(verdict(0.84).correct, true);
  assert.equal(verdict(0.84, 'rhythmic').correct, false);
  assert.equal(verdict(0.3).correct, false);
  assert.equal(verdict(-1).correct, false);
  assert.equal(verdict(0.84, 'I like apples').correct, false);
});

test('speaking waits for a nonempty final transcript and checks the top result', () => {
  assert.equal(spokenVerdict({ isFinal: true, results: [
    { transcript: 'right', confidence: 0.87 }, { transcript: 'write', confidence: 0.84 },
  ] }, 'write', false).correct, false);
  assert.deepEqual(['ja', 'ko', 'fr', 'Spanish', 'zh_Hant', 'en-GB', 'xx'].map(speechLanguage),
    ['ja-JP', 'ko-KR', 'fr-FR', 'es-ES', 'zh-TW', 'en-GB', undefined]);
  const results = [{ transcript: 'star' }, { transcript: 'sun' }];
  assert.equal(spokenVerdict({ isFinal: false, results }, 'star'), undefined);
  assert.equal(spokenVerdict({ isFinal: true, results: [] }, 'star'), undefined);
  assert.equal(spokenVerdict({ isFinal: true, results }, 'sun').correct, false);
  assert.equal(spokenVerdict({ isFinal: true, results }, 'Star!').correct, true);
  assert.equal(spokenVerdict({ isFinal: true, results: [{ transcript: '猫。' }] }, '猫').correct, true);
  assert.deepEqual(['en', 'ms-MY', 'zh-Hans', 'zh-Hant'].map(speechLanguage), ['en-US', 'ms-MY', 'zh-CN', 'zh-TW']);
});

test('English retry examples still require the actual word in the final result', async () => {
  const { speakingExample } = await import('../src/features/onboarding/utils/spokenWord.ts');
  const check = (transcript, target) => spokenVerdict({ isFinal: true, results: [{ transcript }] }, target)?.correct;
  assert.equal(speakingExample('rhythm', 'en-US'), 'I can feel the rhythm.');
  assert.equal(check('I like apples', 'rhythm'), false);
  assert.equal(check('I can feel the system', 'rhythm'), false);
  assert.equal(check('rhythmic', 'rhythm'), false);
  for (const word of ['rhythm', 'apples', 'the', 'word', 'is', 'island']) {
    const example = speakingExample(word, 'English');
    assert.equal(check(example, word), true);
    assert.equal(check(example.replace(new RegExp('\\b' + word + '\\b', 'i'), ''), word), false);
  }
  assert.equal(speakingExample('猫', 'zh-CN'), undefined);
  assert.equal(speakingExample('buku', 'ms'), undefined);
  assert.equal(speakingExample('good morning', 'en'), undefined);
});

test('Android distinguishes a missing default, an installed engine and provider permission failures', () => {
  assert.equal(androidSpeechSetup('', ['assistant'], false), 'install');
  assert.equal(androidSpeechSetup('', ['com.google.android.tts'], false), 'choose');
  assert.equal(androidSpeechSetup('vendor.engine', ['vendor.engine'], false), null);
  assert.equal(androidSpeechSetup('', [], true), null);
  assert.equal(speechErrorKey('service-not-allowed', 200, true), 'guestRecognizerPermission');
  assert.equal(speechErrorKey('not-allowed', 200, true), 'guestMicrophoneOff');
});

test('word recognition respects platform flags and ignores unranked alternatives', () => {
  assert.deepEqual(androidWordOptions(33, false), {});
  assert.deepEqual(androidWordOptions(36, true), {
    EXTRA_PREFER_OFFLINE: true, EXTRA_REQUEST_WORD_CONFIDENCE: false, EXTRA_REQUEST_WORD_TIMING: false,
  });
  assert.equal(spokenVerdict({ isFinal: true, results: [{ transcript: 'pear' }, { transcript: 'apple' }] }, 'apple').correct, false);
});

test('offer the provider language pack on repeated misses without forcing a download', () => {
  const google = 'com.google.android.tts';
  assert.equal(speechPackAction(google, false, 'guestCouldNotHear', 1), null);
  assert.equal(speechPackAction(google, false, 'guestCouldNotHear', 2), 'google');
  assert.equal(speechPackAction(google, true, 'guestSpeechLanguage', 0), 'native');
  assert.equal(speechPackAction('another', false, 'guestSpeechLanguage', 0), null);
  assert.equal(speechPackAction(google, true, 'guestRecognizerPermission', 2), null);
});

test('instant recognition failure and network errors are distinct from silence', () => {
  assert.equal(speechErrorKey('no-speech', 100), 'guestSpeechUnavailable');
  assert.equal(speechErrorKey('no-speech', 3200), 'guestCouldNotHear');
  assert.equal(speechErrorKey('network', 5000), 'guestSpeechNetwork');
  assert.equal(speechErrorKey('language-not-supported', 200), 'guestSpeechLanguage');
  assert.equal(speechErrorKey('not-allowed', 200), 'guestMicrophoneOff');
});

test('linked two-word lessons practice both tile spelling and independent dictation once', () => {
  const cards = [card('a', 0, 'tea', 'drink'), card('b', 1, 'cup', 'vessel')];
  const practice = personalWordPractice(cards, 'en', () => true, ['a', 'b']);
  const scored = practice.activities.filter(activity => ['write', 'spell'].includes(activity.kind));
  assert.deepEqual(scored.map(({ kind, wordId }) => [kind, wordId]), [['spell', 'a'], ['write', 'b']]);
  assert.ok(integratesAllPersonalQuestions(2, cards.map(item => ({ studyItemId: item.id, questionId: item.id })), scored));
});

test('long linked lessons alternate dictation and tiles while retaining every question', () => {
  const names = ['apple', 'cat', 'tea', 'cup', 'egg', 'bread', 'dog', 'fish', 'milk', 'water'];
  const cards = names.map((name, i) => card(name, i, name, name));
  const { activities } = personalWordPractice(cards, 'en', () => true, names);
  const scored = activities.filter(a => ['spell', 'write'].includes(a.kind));
  assert.deepEqual(scored.map(a => a.wordId), names);
  assert.deepEqual(scored.slice(2).map(a => a.kind), Array(4).fill(['write', 'spell']).flat());
  assert.ok(integratesAllPersonalQuestions(10, names.map(id => ({ studyItemId: id, questionId: id })), scored));
});

test('configured pacing keeps scored words, limits choices and omits disabled extras', () => {
  const names = ['cat', 'dog', 'egg', 'fish', 'cup', 'tea'];
  const cards = names.map((name, i) => card(name, i, name, String(i)));
  const rules = { listeningLimit: 2, speakingLimit: 1, listeningChoices: 2, matchingChoices: 2, initialSpellingWords: 1,
    dictationsBetweenTiles: 2, includePicture: false, includeMeaning: false };
  const { activities } = personalWordPractice(cards, 'en', () => true, names, rules);
  assert.deepEqual(activities.map(item => item.kind),
    ['listen', 'listen', 'speak', 'spell', 'write', 'write', 'spell', 'write', 'write']);
  assert.equal(activities[0].options.length, 2);
  assert.deepEqual(activities.slice(3).map(item => item.wordId), names);
  const extras = personalWordPractice(cards, 'en', () => true, names, { ...rules, includePicture: true, includeMeaning: true });
  assert.deepEqual(extras.activities.slice(-2).map(item => item.options.length), [2, 2]);
});
