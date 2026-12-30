import type { CourseWorkbookInput, EducationCourseUnitDto, WorkbookPreview } from '../../../types/educationAuthoring';
import { inspectBatch } from './courseBatch';
import { unpack } from './pictureImport';

type Book = CourseWorkbookInput;
type Unit = EducationCourseUnitDto;
type Service = {
  previewWorkbooks: (books: Book[]) => Promise<WorkbookPreview>;
  queueWorkbooks: (batches: Book[][]) => Promise<unknown>;
  getCourseOutline: (id: string) => Promise<{ units: Unit[] }>;
};
const origin = 'https://memopal-admin-uat.cheehong.cloud';
const digest = 'f4b6edccc01cfea6339ee6dbbf372027585b94a5e53a242641f01405ddabdad3';
const subjects = [
  ['English Year 3', 'en', 10],
  ['Bahasa Melayu Tahun 3', 'ms', 24],
  ['三年级华文', 'zh-Hans', 20],
] as const;

function check(ok: unknown, reason: string): asserts ok {
  if (!ok) throw Error(reason);
}
function guard() {
  check(window.location.origin === origin, 'UAT only');
}

async function readPack(file: File) {
  check(file.size < 25000000, 'File too large');
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', await file.arrayBuffer()));
  check(Array.from(bytes, x => x.toString(16).padStart(2, '0')).join('') === digest, 'Use the original Year 3 ZIP');
  const archives = await unpack(file, /\.zip$/);
  const art = new Map<string, Blob>();
  const batches: Book[][] = [];
  for (const [name, blob] of archives) {
    const part = new File([blob], name);
    if (name.startsWith('art-')) {
      for (const [path, image] of await unpack(part, /\.webp$/)) art.set(path.slice(0, -5), image);
    } else {
      const plans = await inspectBatch([part]);
      batches.push(plans.map(({ input, subjectCode, learningStage }) => ({
        title: input.title, languageCode: input.languageCode, units: input.units, subjectCode, learningStage,
      })));
    }
  }
  check(art.size === 84 && batches.length === 5 && batches.flat().length === 30, 'Incomplete package');
  return { batches, art };
}

async function outline(api: Service, id: string) {
  const { units } = await api.getCourseOutline(id);
  return [...units].sort((a, b) => a.position - b.position);
}

export async function previewYear(file: File, api: Service) {
  guard();
  const { batches, art } = await readPack(file);
  const missing = new Set<string>();
  const destinations = new Map<string, string>();
  for (const books of batches) {
    const preview = await api.previewWorkbooks(books);
    check(preview.targets.length === books.length, 'Incomplete preview');
    for (const key of preview.missingPictures) {
      check(art.has(key), 'Missing earlier illustration: ' + key);
      missing.add(key);
    }
    books.forEach((book, i) => {
      const target = preview.targets[i];
      const [title, number] = book.title.split(' · ');
      check(target?.courseId && target.title === title && target.number === Number(number), 'Wrong destination: ' + book.title);
      check(!destinations.has(title) || destinations.get(title) === target.courseId, 'Ambiguous course');
      destinations.set(title, target.courseId);
      book.destinationId = target.courseId;
    });
  }
  check(new Set(destinations.values()).size === 3, 'Check course IDs');
  const before = new Map<string, Unit[]>();
  const summary: string[] = [];
  for (const [name, lang, last] of subjects) {
    const id = destinations.get(name);
    check(id, 'Missing course: ' + name);
    const units = await outline(api, id);
    check(units.length >= 8 && units.length <= last && units.every(u => u.objectiveIds.length), 'Check earlier units: ' + name);
    const books = batches.flat().filter(b => b.destinationId === id);
    check(books.length === last - 8, 'Incomplete course');
    books.forEach((book, i) => {
      const title = book.units[0].unitTitle;
      check(book.languageCode === lang && book.title === name + ' · ' + (9 + i) + ' · ' + title, 'Wrong sequence');
      if (units[i + 8]) check(units[i + 8].title === title && units[i + 8].objectiveIds.length === book.units.length, 'Existing unit differs: ' + title);
    });
    before.set(id, units);
    summary.push(name + ' · ' + units.length + ' → ' + last);
  }
  return { batches, before, missing, art, summary };
}

export type YearPlan = Awaited<ReturnType<typeof previewYear>>;
const fingerprint = (units: Unit[]) => JSON.stringify(units.map(u => [u.id, u.position, u.title, u.objectiveIds]));

export async function runYear(plan: YearPlan, api: Service, upload: (key: string, file: Blob) => Promise<void>, status: (s: string) => void) {
  guard();
  const snapshots = new Map(plan.before);
  for (const [id, units] of snapshots) check(fingerprint(await outline(api, id)) === fingerprint(units), 'Course changed');
  let count = 0;
  for (const key of plan.missing) {
    status('🖼 ' + (++count) + '/' + plan.missing.size);
    await upload(key, plan.art.get(key)!);
  }

  for (const [index, books] of plan.batches.entries()) {
    const id = books[0].destinationId!;
    const previous = snapshots.get(id)!;
    status(books[0].title + ' … ' + books[books.length - 1].title + ' (' + (index + 1) + '/5)');
    const preview = await api.previewWorkbooks(books);
    check(!preview.missingPictures.length && preview.targets.length === books.length && books.every((b, i) =>
      b.destinationId === id && preview.targets[i]?.courseId === id && preview.targets[i]?.number === Number(b.title.split(' · ')[1])), 'Preview changed');
    check(fingerprint(await outline(api, id)) === fingerprint(previous), 'Outline changed');
  }
  await api.queueWorkbooks(plan.batches);
}
