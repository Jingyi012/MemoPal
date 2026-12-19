import { recallPlaces } from '../src/features/education/utils/recallPlaces.ts';
import { writingClue } from '../src/features/onboarding/utils/writtenWord.ts';
import { guestTrialLesson } from '../src/features/onboarding/utils/guestTrialLesson.ts';
import { wordPictureKey } from '../src/features/education/utils/wordPicture.ts';
import { starterLessonActivities } from '../src/features/onboarding/utils/guestStarter.ts';
import { courseProgressPercent, courseProgressValue, resumeWordStep, showScheduledWords } from '../src/features/education/utils/courseLessonProgress.ts';
import { shuffledChoices, clearSlot, placeTile, spellingRetrySlots } from '../src/features/onboarding/utils/wordGameBoard.ts';
import { personalLessonGroups } from '../src/features/education/utils/personalLessonGroups.ts';
import { displayAssociation, displayStarterRoom, placementCue } from '../src/features/palace-scenes/utils/roomAssociation.ts';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { courseRoomGroups, matchesRoomPlacement, savedPublicPlacement, savePublicRoomWithIdentity } from '../src/features/education/utils/publicRoomSave.ts';
import { findGuestStarter, findPublishedStarterPractice, guestActivityOptions, guestRecallOptions } from '../src/features/onboarding/utils/guestStarter.ts';
import { guestCourseLanguage, buildGuestMemoryRequest, buildGuestPracticeAttempt, saveGuestStarterDraft } from '../src/features/onboarding/utils/guestStarterSave.ts';

const words = [
  { id: 'a', name: 'Apple', meaning: '苹果' },
  { id: 'b', name: 'Book', meaning: '书' },
  { id: 'c', name: 'Chair', meaning: '椅子' },
];
const lesson = { id: 'words', roomId: 'room', words, activities: [] };
const course = { id: 'basic', subjectId: 'english', difficultyId: 'beginner', units: [{ lessons: [lesson] }] };
const room = { id: 'room', spots: [{ id: 'seat' }, { id: 'door' }, { id: 'window' }] };
const catalog = { courses: [course], rooms: [room], rules: { recallQuestions: 5 } };

test('ships a playable first lesson and local media for every guest goal and level', () => {
  const content = JSON.parse(readFileSync(new URL('../src/features/onboarding/assets/starter-curriculum.json', import.meta.url), 'utf8'));
  const asset = path => new URL(`../../../shared/assets/journey/words/${path}`, import.meta.url);
  assert(existsSync(new URL('../../../shared/assets/palaces/cozy-living-room.webp', import.meta.url)));
  const englishStarters = new Set();
  for (const subject of ['english', 'chinese', 'malay']) {
    for (const level of ['beginner', 'some', 'confident']) {
      const starter = findGuestStarter(content, subject, level);
      assert(starter, `${subject} · ${level}`);
      if (subject === 'english') englishStarters.add(starter.lesson.id);
      assert.equal(starter.room.palaceSceneId, 'palace-guest-living-room');
      assert.equal(starter.room.imageUrl, '/assets/palace-scenes/cozy-living-room.webp');
      assert.equal(starter.room.aspectRatio, 3 / 2);
      assert.deepEqual(starter.room.spots.map(({ name, x, y }) => [name, x, y]), [
        ['Armchair', 0.15, 0.64], ['Bookshelf', 0.87, 0.37], ['Window', 0.44, 0.27],
        ['Plant', 0.79, 0.79], ['Table', 0.48, 0.77], ['Clock', 0.73, 0.12],
        ['Cushion', 0.14, 0.54], ['Rug', 0.37, 0.93], ['Picture', 0.1, 0.35],
        ['Wall shelf', 0.14, 0.21],
      ]);
      const spots = starter.room.spots;
      assert.equal(new Set(spots.map(spot => spot.id)).size, spots.length);
      assert(spots.every(spot => spot.x > 0 && spot.x < 1 && spot.y > 0 && spot.y < 1));
      const words = new Map(starter.lesson.words.map(word => [word.id, word]));
      assert.equal(words.size, starter.lesson.words.length);
      assert([...words.values()].every(word => !word.image || existsSync(asset(`${word.image}.webp`))));
      assert(starter.lesson.activities.length > 0);
      for (const activity of starter.lesson.activities) {
        assert(words.has(activity.wordId));
        if (activity.kind === 'spell') {
          const letters = value => Array.from(value.replace(/\s/gu, '').toLocaleLowerCase()).sort();
          assert.deepEqual(letters(activity.letters.join('')), letters(words.get(activity.wordId).name));
        } else if (activity.kind !== 'speak') {
          assert(activity.options.includes(activity.wordId));
          assert(activity.options.every(id => words.has(id)));
        }
      }
    }
  }
  assert.equal(englishStarters.size, 3);
  assert.equal(findGuestStarter(content, 'memory', 'beginner'), null);
});

test('selects a published course for the requested level or falls back within the subject', () => {
  const advanced = { ...course, id: 'advanced', difficultyId: 'confident' };
  assert.equal(findGuestStarter({ ...catalog, courses: [course, advanced] }, 'english', 'confident').course.id, 'advanced');
  assert.equal(findGuestStarter(catalog, 'english', 'confident').course.id, 'basic');
  assert.equal(findGuestStarter(catalog, 'english', 'beginner').recallCount, words.length);
  assert.equal(findGuestStarter(catalog, 'malay', 'beginner'), null);
  assert.equal(findGuestStarter({ ...catalog, rooms: [{ ...room, spots: [] }] }, 'english', 'beginner'), null);
});

test('activity and recall choices are unique and use published words', () => {
  assert.deepEqual(guestActivityOptions(words, { options: ['b', 'missing', 'b', 'a'] }), [words[1], words[0]]);
  assert.deepEqual(guestRecallOptions(words, 1, 2), [words[0], words[1]]);
  assert.equal(new Set(guestRecallOptions(words, 2, 4).map(word => word.id)).size, 3);
});

test('packaged study games cover each guest lesson and reject revised assessments or cards', () => {
  const content = JSON.parse(readFileSync(new URL('../src/features/onboarding/assets/starter-curriculum.json', import.meta.url), 'utf8'));
  const packaged = content;
  let matched = 0;
  for (const course of packaged.courses) {
    for (const unit of course.units) {
      for (const lesson of unit.lessons) {
        const courseId = `system-v2-${course.id}`;
        const assessmentId = `${courseId}-${lesson.id}`;
        const items = lesson.words.map((word, index) => ({ position: index + 1, primary: word.name, secondary: word.meaning }));
        const practice = findPublishedStarterPractice(content, courseId, assessmentId, 2, [...items].reverse());
        assert(practice, assessmentId);
        assert.deepEqual(practice.activities, lesson.activities);
        assert.equal(practice.language, course.language);
        assert.equal(practice.starterRoom.room.palaceSceneId, 'palace-guest-living-room');
        assert.equal(practice.starterRoom.recallCount, Math.min(5, lesson.words.length));
        assert.equal(findPublishedStarterPractice(content, courseId, assessmentId, 3, items), undefined);
        assert.equal(findPublishedStarterPractice(content, courseId, assessmentId, 2, items.slice(1)), undefined);
        assert.equal(findPublishedStarterPractice(content, courseId, assessmentId, 2, [{ ...items[0], secondary: 'Edited' }, ...items.slice(1)]), undefined);
        matched++;
      }
    }
  }
  assert.equal(matched, 11);
});

test('saves guest choices using the published scene locus IDs and a stable create key', () => {
  const spot = { id: 'table', name: 'Table', x: 0.48, y: 0.77, story: 'Put {word} on the table.' };
  const draft = {
    starter: { lesson: { title: 'Everyday Words', words: [words[0]] }, room: { palaceSceneId: 'published-room', spots: [spot] } },
    placements: { a: 'table' },
    clientCreateId: 'one-trial',
  };
  const scene = { id: 'published-room', loci: [{ id: 'real-locus', name: 'Table', xPercent: 48, yPercent: 77 }] };
  const request = buildGuestMemoryRequest(draft, scene);
  assert.equal(request.clientCreateId, 'one-trial');
  assert.equal(request.visibility, 'private');
  assert.deepEqual(request.items, [{ position: 1, prompt: '苹果', answer: 'Apple' }]);
  assert.deepEqual(request.techniquePlan.palaceBindings, [{
    itemPosition: 1, locusId: 'real-locus', associationText: 'Put Apple on the table.', isCustomScene: false,
  }]);
  assert.throws(() => buildGuestMemoryRequest(draft, { ...scene, id: 'other-room' }), /could not be verified/);
  assert.throws(() => buildGuestMemoryRequest(draft, { ...scene, loci: [] }), /does not match/);
  assert.throws(() => buildGuestMemoryRequest({ ...draft, placements: {} }, scene), /does not match/);
});

test('builds a private Palace save request for all words in a starter lesson', () => {
  const content = JSON.parse(readFileSync(new URL('../src/features/onboarding/assets/starter-curriculum.json', import.meta.url), 'utf8'));
  const starter = findGuestStarter(content, 'english', 'beginner');
  const placements = Object.fromEntries(starter.lesson.words.map((word, index) => [word.id, starter.room.spots[index].id]));
  const scene = {
    id: starter.room.palaceSceneId,
    loci: starter.room.spots.map(spot => ({
      id: `locus-${spot.id}`,
      name: spot.name,
      xPercent: spot.x * 100,
      yPercent: spot.y * 100,
    })),
  };

  const request = buildGuestMemoryRequest({ starter, placements, clientCreateId: 'memory-skills-trial' }, scene);

  assert.equal(request.visibility, 'private');
  assert.equal(request.items.length, starter.lesson.words.length);
  assert.deepEqual(request.items.map(item => [item.position, item.answer]), starter.lesson.words.map((word, index) => [index + 1, word.name]));
  assert.deepEqual(request.techniquePlan.palaceBindings.map(binding => [binding.itemPosition, binding.locusId]), starter.lesson.words.map((_, index) => [index + 1, `locus-${starter.room.spots[index].id}`]));
  assert.equal(new Set(request.techniquePlan.palaceBindings.map(binding => binding.locusId)).size, starter.lesson.words.length);
  assert.deepEqual(request.techniquePlan.palaceBindings.map(binding => binding.associationText), starter.lesson.words.map((word, index) => starter.room.spots[index].story.replaceAll('{word}', word.name)));
});

test('guest recall maps answers to the saved memory and preserves its idempotency key', () => {
  const starter = { recallCount: 2, lesson: { words: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] } };
  const result = buildGuestPracticeAttempt({
    starter,
    recall: {
      clientAttemptId: 'attempt-1',
      startedAt: '2026-11-29T10:00:00.000Z',
      durationMs: 4700.9,
      responses: [
        { wordId: 'a', isCorrect: true, responseMs: 900.7 },
        { wordId: 'b', isCorrect: false, responseMs: 1200 },
      ],
    },
  }, { id: 'memory-1', items: [
    { id: 'item-a', position: 1 }, { id: 'item-b', position: 2 }, { id: 'item-c', position: 3 },
  ] });

  assert.deepEqual(result, {
    clientAttemptId: 'attempt-1', memorySetId: 'memory-1', mode: 'recall',
    startedAt: '2026-11-29T10:00:00.000Z', durationMs: 4700,
    responses: [
      { memoryItemId: 'item-a', isCorrect: true, attemptCount: 1, responseMs: 900, hintCount: 0 },
      { memoryItemId: 'item-b', isCorrect: false, attemptCount: 1, responseMs: 1200, hintCount: 0 },
    ],
  });
});

test('guest recall refuses incomplete, duplicate, or unmappable results', () => {
  const starter = { recallCount: 2, lesson: { words: [{ id: 'a' }, { id: 'b' }] } };
  const recall = { clientAttemptId: 'attempt-1', startedAt: '2026-11-29T10:00:00.000Z', durationMs: 1,
    responses: [{ wordId: 'a', isCorrect: true, responseMs: 1 }, { wordId: 'b', isCorrect: true, responseMs: 1 }] };
  const memorySet = { id: 'memory-1', items: [{ id: 'item-a', position: 1 }, { id: 'item-b', position: 2 }] };
  assert.throws(() => buildGuestPracticeAttempt({ starter, recall: { ...recall, responses: recall.responses.slice(0, 1) } }, memorySet), /incomplete/);
  assert.throws(() => buildGuestPracticeAttempt({ starter, recall: { ...recall, responses: [recall.responses[0], recall.responses[0]] } }, memorySet), /duplicate/);
  assert.throws(() => buildGuestPracticeAttempt({ starter, recall: { ...recall, responses: [recall.responses[0], { ...recall.responses[1], wordId: 'missing' }] } }, memorySet), /does not match/);
});

test('guest save retry reuses the same memory and recall identities after a partial failure', async () => {
  const spot = { id: 'table', name: 'Table', x: 0.48, y: 0.77, story: 'Put {word} on the table.' };
  const starter = {
    recallCount: 1,
    lesson: { title: 'Everyday Words', words: [{ id: 'apple', name: 'Apple', meaning: '苹果' }] },
    room: { palaceSceneId: 'published-room', spots: [spot] },
  };
  const draft = {
    starter, placements: { apple: 'table' }, clientCreateId: 'stable-create-id',
    recall: { clientAttemptId: 'stable-attempt-id', startedAt: '2026-11-29T10:00:00.000Z', durationMs: 500,
      responses: [{ wordId: 'apple', isCorrect: true, responseMs: 250 }] },
  };
  const scene = { id: 'published-room', loci: [{ id: 'real-locus', name: 'Table', xPercent: 48, yPercent: 77 }] };
  const memorySet = { id: 'saved-memory', items: [{ id: 'saved-item', position: 1 }] };
  const memoryRequests = [];
  const attemptRequests = [];
  let attemptFailed = false;
  const dependencies = [
    async request => { memoryRequests.push(request); return memorySet; },
    async request => {
      attemptRequests.push(request);
      if (!attemptFailed) { attemptFailed = true; throw new Error('temporary failure'); }
    },
  ];

  await assert.rejects(saveGuestStarterDraft(draft, scene, ...dependencies), /temporary failure/);
  const saved = await saveGuestStarterDraft(draft, scene, ...dependencies);

  assert.equal(saved.id, memorySet.id);
  assert.equal(memoryRequests.length, 2);
  assert.deepEqual(memoryRequests[0], memoryRequests[1]);
  assert.equal(memoryRequests[1].clientCreateId, 'stable-create-id');
  assert.equal(attemptRequests.length, 2);
  assert.deepEqual(attemptRequests[0], attemptRequests[1]);
  assert.equal(attemptRequests[1].clientAttemptId, 'stable-attempt-id');
});

test('public room save persists its identity before submitting and reuses it after an interrupted response', async () => {
  let stored = null;
  const store = { read: async () => stored, write: async value => { stored = value; } };
  const submitted = [];
  await assert.rejects(savePublicRoomWithIdentity('same-content', () => 'first', store, () => true,
    async identity => { submitted.push(identity.clientCreateId); throw new Error('response lost'); }), /response lost/);
  await savePublicRoomWithIdentity('same-content', () => 'second', store, () => true,
    async identity => { submitted.push(identity.clientCreateId); });
  assert.deepEqual(submitted, ['first', 'first']);
  await savePublicRoomWithIdentity('changed-content', () => 'third', store, () => true,
    async identity => { submitted.push(identity.clientCreateId); });
  assert.equal(submitted[2], 'third');
  await assert.rejects(savePublicRoomWithIdentity('changed-content', () => 'fourth', store, () => false,
    async () => { throw new Error('must not submit'); }), /Reopen/);
  await assert.rejects(savePublicRoomWithIdentity('changed-content', () => 'fourth',
    { ...store, write: async () => { throw new Error('storage unavailable'); } }, () => true,
    async () => { throw new Error('must not submit'); }), /storage unavailable/);
});

test('course map groups layouts from different lessons in the same room without losing distinct memories', () => {
  const a = { memorySetId: 'a', objectiveId: 'tea', palaceSceneId: 'room' };
  const b = { ...a, memorySetId: 'b' };
  const c = { ...a, memorySetId: 'c', objectiveId: 'fruit' };
  const d = { ...a, memorySetId: 'd', palaceSceneId: 'garden' };
  assert.deepEqual(courseRoomGroups([a, b, a, c, d]), [[a, b, c], [d]]);
});

test('public replay keeps the original memory when its hint or story differs from the current lesson', () => {
  const starter = { lesson: { words: [{ id: 'tea', name: 'tea', meaning: 'drink' }] },
    room: { palaceSceneId: 'room', spots: [{ id: 's', name: 'Lamp', x: 0.3, y: 0.2, story: 'initial' }] } };
  const scene = { id: 'room', loci: [{ id: 'lamp', name: 'Lamp', xPercent: 30, yPercent: 20 }] };
  const room = { items: [{ id: 'one', position: 1, answer: 'tea', prompt: 'old hint' }], techniquePlan: {
    palaceSceneId: 'room', palaceBindings: [{ memoryItemId: 'one', locusId: 'lamp', associationText: 'edited' }] } };
  const input = { starter, placements: { tea: 's' } };
  assert.equal(matchesRoomPlacement(room, scene, input), true);
  const attempt = buildGuestPracticeAttempt({
    starter: { ...starter, recallCount: 1 },
    recall: { clientAttemptId: 'retry', startedAt: '2026-12-14T00:00:00Z', durationMs: 800,
      responses: [{ wordId: 'tea', isCorrect: true, responseMs: 800 }] },
  }, { ...room, id: 'original-room' });
  assert.equal(attempt.memorySetId, 'original-room');
  assert.equal(attempt.responses[0].memoryItemId, 'one');
  assert.equal(room.items[0].prompt, 'old hint');
  assert.equal(room.techniquePlan.palaceBindings[0].associationText, 'edited');
  assert.equal(matchesRoomPlacement({ ...room, status: 'archived' }, scene, input), false);
  assert.equal(matchesRoomPlacement({ ...room, items: [{ ...room.items[0], answer: 'cup' }] }, scene, input), false);
  assert.equal(matchesRoomPlacement(room, scene, { ...input, placements: { tea: 'table' } }), false);
  assert.equal(matchesRoomPlacement(room, { ...scene, id: 'other' }, input), false);
});

test('public review restores the selected layout and personal association only for valid spots', () => {
  const starter = { lesson: { words: [{ id: 'tea', name: 'tea' }] },
    room: { palaceSceneId: 'r', spots: [{ id: 's', name: 'Window', x: 0.3, y: 0.2, story: 'default' }] } };
  const scene = { id: 'r', loci: [{ id: 'l', name: 'Window', xPercent: 30, yPercent: 20 }] };
  const memory = { items: [{ id: 't', position: 1, answer: 'tea' }], techniquePlan: {
    palaceSceneId: 'r', palaceBindings: [{ memoryItemId: 't', locusId: 'l', associationText: 'edited' }] } };
  const saved = savedPublicPlacement(starter, scene, memory);
  assert.deepEqual(saved.placements, { tea: 's' });
  assert.equal(saved.starter.room.spots[0].story, 'edited');
  assert.equal(starter.room.spots[0].story, 'default');
  scene.loci[0].xPercent = 70;
  assert.equal(savedPublicPlacement(starter, scene, memory), undefined);
});

test('all built-in associations follow the interface without changing saved landmark identity', () => {
  const room = JSON.parse(readFileSync(new URL('../src/features/onboarding/assets/starter-curriculum.json', import.meta.url), 'utf8')).rooms[0];
  const localized = displayStarterRoom(room, 'zh');
  assert.equal(room.name, 'Cozy Living Room');
  for (const [index, spot] of localized.spots.entries()) {
    const original = room.spots[index];
    assert.notEqual(spot.name, original.name);
    assert.notEqual(spot.story, original.story);
    assert.equal(displayAssociation(spot.story.replace('{word}', 'tree'), 'tree', original.name, 'en'), original.story.replace('{word}', 'tree'));
  }
});

test('legacy placement cues can switch language and free text stays intact', () => {
  assert.equal(displayAssociation('Imagine tree at the Window!', 'tree', '窗户', 'zh', ['Window']), placementCue('tree', '窗户', 'zh'));
  assert.equal(displayAssociation('想象 tree 出现在窗户！', 'tree', 'Window', 'en', ['窗户']), placementCue('tree', 'Window', 'en'));
  assert.equal(displayAssociation('My own image', 'tree', '窗户', 'zh'), 'My own image');
});

test('shuffling changes display order without changing the grading order', () => {
  const ids = Object.freeze(['a', 'b', 'c']);
  assert.deepEqual(shuffledChoices(ids, () => 0), ['b', 'c', 'a']);
  assert.deepEqual(shuffledChoices(ids, () => 0.99), ['a', 'b', 'c']);
});

test('removing one repeated letter leaves every other tile in place', () => {
  const slots = clearSlot([0, 2, 1, 3], 1);
  assert.deepEqual(slots, [0, -1, 1, 3]);
  assert.deepEqual(placeTile(slots, 1), slots);
  assert.deepEqual(placeTile(slots, 2), [0, 2, 1, 3]);
});

test('personal course groups keep original lesson positions for resume and replay', () => {
  const groups = personalLessonGroups([
    { id: 'a', title: 'Walk', parentUnitId: 'park', parentUnitTitle: 'Park' },
    { id: 'b', title: 'Run', parentUnitId: 'park', parentUnitTitle: 'Park' },
    { id: 'c', title: 'Home' },
  ]);
  assert.deepEqual(groups.map(group => group.title), ['Park', 'Home']);
  assert.deepEqual(groups.map(group => group.lessons.map(lesson => lesson.index)), [[0, 1], [2]]);
});

test('course progress counts solved words even before the first completed lesson', () => {
  const lessons = [{ assessmentId: 'a', questionCount: 2, questionsSolved: 1, isComplete: false },
    { assessmentId: 'b', questionCount: 1, questionsSolved: 0, isComplete: false }];
  assert.equal(courseProgressValue(['a', 'b'], lessons), 33);
  assert.equal(courseProgressPercent(['a', 'b'], lessons), '33%');
  assert.equal(courseProgressPercent(['a', 'unknown'], lessons), '—');
  const activities = [{ kind: 'listen' }, { kind: 'write' }, { kind: 'write' }];
  assert.equal(resumeWordStep(3, activities, true), 1);
  assert.equal(resumeWordStep(2, activities, true), 2);
  assert.equal(resumeWordStep(3, activities, false), 3);
});

test('single word room recall borrows distinct options without changing the lesson', () => {
  const lesson = [words[0]];
  const result = guestRecallOptions(lesson, 0, 3, ['apple', 'Book', ' book ', 'Cat']);
  assert.deepEqual(result.map(item => item.name), ['Apple', 'Book', 'Cat']);
  assert.equal(lesson.length, 1);
  assert.deepEqual(guestRecallOptions(lesson, 0, 3), lesson);
});

test('all nine trial lessons have distinct illustrated vocabulary, playable exercises and a real room', () => {
  const content = JSON.parse(readFileSync(new URL('../src/features/onboarding/assets/starter-curriculum.json', import.meta.url), 'utf8'));
  const original = JSON.stringify(content);
  for (const zh of [true, false]) for (const goal of ['english', 'chinese', 'malay']) {
    const used = new Set();
    for (const [index, level] of ['beginner', 'some', 'confident'].entries()) {
      const trial = guestTrialLesson(content, goal, level, zh);
      assert.ok(trial.room.palaceSceneId);
      assert.equal(trial.course.difficultyId, level);
      assert.equal(trial.lesson.words.length, index + 3);
      assert.equal(trial.lesson.title, trial.lesson.words.map(word => word.name).join(' · '));
      assert.equal(trial.recallCount, trial.lesson.words.length);
      assert.ok(trial.room.spots.length >= trial.recallCount);
      for (const word of trial.lesson.words) {
        assert.ok(wordPictureKey(word.name, trial.course.language), word.name);
        assert.notEqual(word.name, word.meaning);
        assert.ok(!used.has(word.name));
        used.add(word.name);
      }
      const activities = starterLessonActivities(trial.lesson);
      assert.deepEqual(activities, trial.lesson.activities);
      for (const kind of ['listen', 'speak', 'picture', 'write']) assert.ok(activities.some(a => a.kind === kind));
      for (const activity of activities.filter(a => a.options)) {
        assert.equal(guestActivityOptions(trial.lesson.words, activity).length, index + 2);
      }
    }
  }
  assert.equal(JSON.stringify(content), original);
});

test('spelling retries keep matching tiles and release only misplaced letters', () => {
  const letters = ['t', 'e', 'l', 't', 'r', 'e'];
  assert.deepEqual(spellingRetrySlots([2, 1, 0, 4, 5, 3], letters, 'LETTER'), [2, 1, 0, -1, 5, -1]);
  assert.deepEqual(spellingRetrySlots([0, 1], ['a', 'b'], 'a b'), [0, 1]);
  assert.deepEqual(spellingRetrySlots([0, 1], ['a', 'b'], 'abcd'), [-1, -1]);
});

test('writing hints identify the first difference using the same normalization as grading', () => {
  assert.deepEqual(writingClue('car', 'cat'), { position: 3, letter: 't' });
  assert.deepEqual(writingClue('自行', '自行车'), { position: 3, letter: '车' });
  assert.deepEqual(writingClue('cats', 'cat'), { position: 4, letter: '' });
  assert.equal(writingClue('Ｃ A T', 'cat'), undefined);
});


test('trial language tags map to supported private course languages', () => {
  assert.deepEqual(['zh-CN', 'ms-MY', 'en-US'].map(guestCourseLanguage), ['zh-Hans', 'ms', 'en']);
  assert.throws(() => guestCourseLanguage('xx'));
});

test('the completion card resolves places and missed words by ID rather than response order', () => {
  const content = JSON.parse(readFileSync(new URL('../src/features/onboarding/assets/starter-curriculum.json', import.meta.url), 'utf8'));
  const trial = guestTrialLesson(content, 'chinese', 'beginner', true);
  const words = trial.lesson.words;
  const spots = trial.room.spots.slice(0, words.length).reverse();
  const placements = Object.fromEntries(words.map((word, i) => [word.id, spots[i].id]));
  const responses = words.map((word, i) => ({ wordId: word.id, isCorrect: i !== 1 })).reverse();
  const rows = recallPlaces(trial, placements, { responses }, 'en');
  assert.deepEqual(rows.map(row => row.missed), [false, true, false]);
  assert.deepEqual(rows.map(row => row.place), spots.map(spot => spot.name));
});

test('a saved trial highlights scheduled words only before the first full lesson', () => {
  const lesson = { isStarted: false, isComplete: false, questionsSolved: 0 };
  assert.equal(showScheduledWords(3, [lesson]), true);
  assert.equal(showScheduledWords(0, [lesson]), false);
  assert.equal(showScheduledWords(3, []), false);
  for (const changed of [{ isStarted: true }, { isComplete: true }, { questionsSolved: 1 }]) {
    assert.equal(showScheduledWords(3, [lesson, { ...lesson, ...changed }]), false);
  }
});
