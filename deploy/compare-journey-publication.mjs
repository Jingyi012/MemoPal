import { readFileSync } from 'node:fs';
import { isDeepStrictEqual, parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';

const wordRoot = new URL('../shared/assets/journey/words/', import.meta.url);
const bundledRoot = new URL('../apps/mobile-v2/src/features/onboarding/assets/', import.meta.url);
const catalogFields = ['brand', 'rules', 'learners', 'subjects', 'difficulties', 'techniques', 'badges'];
const activityKinds = ['listen', 'speak', 'spell', 'picture', 'meaning'];
const validId = /^[a-z0-9][a-z0-9_-]{0,63}$/;

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function indexed(rows) {
  if (!Array.isArray(rows)) throw new Error('Expected a catalog array.');
  const records = new Map();
  for (const row of rows) {
    if (!isRecord(row) || typeof row.id !== 'string' || !validId.test(row.id) || records.has(row.id)) {
      throw new Error('The catalog has an invalid or duplicate identifier.');
    }
    records.set(row.id, row);
  }
  return records;
}

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (!isRecord(value)) return value ?? null;
  return Object.fromEntries(Object.entries(value).filter(([, entry]) => entry != null)
    .map(([key, entry]) => [key, canonical(entry)]));
}

function matches(left, right) {
  return isDeepStrictEqual(canonical(left), canonical(right));
}

function select(record, fields) {
  return Object.fromEntries(fields.map(field => [field, record[field]]));
}

function lessons(catalog) {
  const rows = [...indexed(catalog.courses).values()].flatMap(course =>
    [...indexed(course.units).values()].flatMap(unit => [...indexed(unit.lessons).values()]));
  return indexed(rows);
}

function assertLegacyShape(catalog) {
  if (!isRecord(catalog) || !isRecord(catalog.brand) || !isRecord(catalog.rules) ||
      !Number.isInteger(catalog.rules.recallQuestions) || !catalog.courses?.length) {
    throw new Error('The snapshot does not contain a Journey catalog.');
  }
  for (const field of ['learners', 'subjects', 'difficulties', 'techniques', 'badges']) indexed(catalog[field]);
  const rooms = indexed(catalog.rooms);
  for (const room of rooms.values()) indexed(room.spots);
  for (const lesson of lessons(catalog).values()) {
    const words = indexed(lesson.words);
    if (!rooms.has(lesson.roomId) || !words.size || !Array.isArray(lesson.activities) || !lesson.activities.length ||
        lesson.activities.some(activity => !isRecord(activity) || !words.has(activity.wordId))) {
      throw new Error('The catalog has an incomplete lesson or room reference.');
    }
  }
}

function unwrap(input) {
  if (isRecord(input) && 'success' in input) {
    if (input.success !== true || !('data' in input)) throw new Error('The snapshot is an unsuccessful API response.');
    if (input.data === null) return { catalog: null, inputKind: 'unpublished-api-response' };
    if (!isRecord(input.data) || !('catalog' in input.data)) throw new Error('Expected a published Journey response.');
    input = input.data;
  }
  const publication = isRecord(input) && 'catalog' in input;
  const catalog = publication ? input.catalog : input;
  assertLegacyShape(catalog);
  return { catalog, inputKind: publication ? 'publication' : 'catalog-snapshot' };
}

function diffEntries(before, after, scope, changes, compare) {
  const previous = indexed(before);
  const current = indexed(after);
  for (const [id, row] of current) {
    const entry = [...scope, id];
    if (!previous.has(id)) changes.push({ entry, change: 'added' });
    else compare(previous.get(id), row, entry);
  }
  for (const id of previous.keys()) {
    if (!current.has(id)) changes.push({ entry: [...scope, id], change: 'removed' });
  }
  const sharedOrder = (first, second) => [...first.keys()].filter(id => second.has(id));
  if (!matches(sharedOrder(previous, current), sharedOrder(current, previous))) {
    changes.push({ entry: scope, change: 'reordered' });
  }
}

function reportFields(before, after, entry, fields, changes) {
  const changed = fields.filter(field => !matches(before[field], after[field]));
  if (changed.length) changes.push({ entry, change: 'modified', fields: changed });
}

function catalogChanges(reference, current) {
  const changes = [];
  reportFields(reference, current, [], catalogFields, changes);
  diffEntries(reference.rooms, current.rooms, ['rooms'], changes, (before, after, entry) =>
    reportFields(before, after, entry, ['name', 'image', 'aspectRatio', 'unlockXp', 'spots'], changes));
  diffEntries(reference.courses, current.courses, ['courses'], changes, (oldCourse, course, courseEntry) => {
    reportFields(oldCourse, course, courseEntry, ['title', 'description', 'language', 'image', 'subjectId', 'difficultyId'], changes);
    diffEntries(oldCourse.units, course.units, [...courseEntry, 'units'], changes, (oldUnit, unit, unitEntry) => {
      reportFields(oldUnit, unit, unitEntry, ['title'], changes);
      diffEntries(oldUnit.lessons, unit.lessons, [...unitEntry, 'lessons'], changes, (oldLesson, lesson, lessonEntry) => {
        reportFields(oldLesson, lesson, lessonEntry, ['title', 'description', 'roomId'], changes);
        if (!matches(oldLesson.activities, lesson.activities)) {
          const kindOf = activity => activityKinds.includes(activity.kind) ? activity.kind : 'other';
          changes.push({ entry: lessonEntry, change: 'modified', fields: ['activities'],
            activityKinds: [...activityKinds, 'other'].filter(kind => !matches(
              oldLesson.activities.filter(activity => kindOf(activity) === kind),
              lesson.activities.filter(activity => kindOf(activity) === kind))),
            activityKindOrderChanged: !matches(oldLesson.activities.map(kindOf), lesson.activities.map(kindOf)),
          });
        }
        diffEntries(oldLesson.words, lesson.words, [...lessonEntry, 'words'], changes, (before, after, entry) =>
          reportFields(before, after, entry, ['name', 'meaning', 'image', 'audio'], changes));
      });
    });
  });
  return changes;
}

function bundledDifferences(reference, bundled, sameImage) {
  const changes = [];
  const bundledRooms = indexed(bundled.rooms);
  const courses = indexed(bundled.courses);
  if (!matches(reference.rules.recallQuestions, bundled.rules.recallQuestions)) changes.push('rules.recallQuestions');
  if (!matches(reference.courses.map(course => course.id), [...courses.keys()])) changes.push('courses.order');
  for (const source of reference.courses) {
    const course = courses.get(source.id);
    if (!course) continue;
    const fields = ['subjectId', 'difficultyId', 'language'];
    if (!matches(select(source, fields), select(course, fields))) changes.push(`${source.id}.metadata`);
    const publishedLessonOrder = units => units.map(unit => unit.lessons.map(lesson => lesson.id));
    if (!matches(publishedLessonOrder(source.units), publishedLessonOrder(course.units))) changes.push(`${source.id}.outline`);
    const sourceLessons = source.units.flatMap(unit => unit.lessons);
    const bundledLessons = indexed(course.units.flatMap(unit => unit.lessons));
    for (const lesson of sourceLessons) {
      const bundledLesson = bundledLessons.get(lesson.id);
      if (!bundledLesson) continue;
      const prefix = `${source.id}.${lesson.id}`;
      if (lesson.title !== bundledLesson.title) changes.push(`${prefix}.title`);
      if (!matches(lesson.activities, bundledLesson.activities)) changes.push(`${prefix}.activities`);
      const room = bundledRooms.get(bundledLesson.roomId);
      if (!room?.palaceSceneId || room.spots.length < bundledLesson.words.length || lesson.roomId !== room.id) {
        changes.push(`${prefix}.room`);
      }
      const fields = ['id', 'name', 'meaning'];
      if (!matches(lesson.words.map(word => select(word, fields)), bundledLesson.words.map(word => select(word, fields)))) {
        changes.push(`${prefix}.words`);
      } else {
        for (const [index, word] of lesson.words.entries()) {
          const image = bundledLesson.words[index].image;
          if (word.audio != null || ((word.image != null || image != null) && !sameImage(word.image, image))) {
            changes.push(`${prefix}.${word.id}.media`);
          }
        }
      }
    }
  }
  return changes;
}

export function compareJourneyPublication(input, reference, bundled, sameImage) {
  assertLegacyShape(reference);
  const { catalog, inputKind } = unwrap(input);
  const deploymentChanges = catalog ? catalogChanges(reference, catalog) : [];
  const bundleDifferences = bundledDifferences(reference, bundled, sameImage);
  return {
    inputKind,
    publishedCourses: catalog?.courses.length ?? 0,
    publishedLessons: catalog ? lessons(catalog).size : 0,
    bundledLessons: bundled.courses.flatMap(course => course.units.flatMap(unit => unit.lessons)).length,
    contentStatus: !catalog ? 'no-publication' :
      deploymentChanges.length || bundleDifferences.length ? 'review-required' : 'matches-starter-edition',
    deploymentChanges,
    bundleDifferences,
  };
}

function main() {
  try {
    const { positionals } = parseArgs({ allowPositionals: true });
    if (positionals.length !== 1) {
      process.stderr.write('Usage: node deploy/compare-journey-publication.mjs <snapshot.json | ->\n');
      process.exitCode = 1;
      return;
    }
    const readJson = path => JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
    const reference = readJson(new URL('./journey-vocabulary.audit.json', import.meta.url));
    const bundled = readJson(new URL('starter-curriculum.json', bundledRoot));
    const imageRegistry = readFileSync(new URL('starterImages.ts', bundledRoot), 'utf8');
    const registeredImages = new Set();
    for (const [, id, path] of imageRegistry.matchAll(/^\s*([a-z0-9_-]+)\s*:\s*require\(['"]([^'"]+)['"]\)/gm)) {
      const source = new URL(path, new URL('starterImages.ts', bundledRoot));
      if (source.href === new URL(id + '.webp', wordRoot).href && readFileSync(source).length) registeredImages.add(id);
    }
    const sameImage = (url, asset) => registeredImages.has(asset) && url === '/assets/journey/words/' + asset + '.webp';
    const report = compareJourneyPublication(readJson(positionals[0] === '-' ? 0 : positionals[0]), reference, bundled, sameImage);
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    if (report.contentStatus === 'review-required') process.exitCode = 2;
  } catch {
    // JSON parser and IO errors may include input text or local paths.
    process.stderr.write('Could not compare the publication. Provide a valid snapshot path or - for standard input.\n');
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
