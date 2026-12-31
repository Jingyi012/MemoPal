import type { CourseWorkbookInput, WorkbookPreview } from '../../../types/educationAuthoring';
import { inspectBatch } from './courseBatch';
import { unpack } from './pictureImport';

type Book = CourseWorkbookInput;
type Service = {
  previewWorkbooks: (books: Book[]) => Promise<WorkbookPreview>;
  queueWorkbooks: (batches: Book[][]) => Promise<unknown>;
};

// A package may contain loose workbooks or nested ZIP batches and optional WebP files.
async function readBundle(file: File) {
  const art = new Map<string, Blob>();
  const books: File[] = [];
  let remaining = 32_000_000;
  async function collect(part: File, nested: boolean) {
    const files = await unpack(part, nested ? /\.(xlsx|webp)$/i : /\.(xlsx|webp|zip)$/i);
    if (!files.size) throw Error('Invalid archive');
    for (const [path, blob] of files) {
      remaining -= blob.size;
      if (remaining < 0) throw Error('Expanded archive too large');
      const name = path.split('/').pop()!;
      if (/\.webp$/i.test(name)) {
        const key = name.slice(0, -5);
        if (art.has(key)) throw Error('Duplicate picture · ' + key);
        art.set(key, blob);
      } else if (/\.zip$/i.test(name)) {
        await collect(new File([blob], name), true);
      } else {
        books.push(new File([blob], name));
        if (books.length > 30) throw Error('Choose up to 30 workbooks.');
      }
    }
  }
  await collect(file, false);
  if (!books.length) throw Error('No workbook in ZIP.');
  return { books, art };
}

export async function previewBundle(file: File, api: Service) {
  const { books, art } = await readBundle(file);
  const batches: Book[][] = [];
  const missing = new Set<string>();
  const summary: string[] = [];
  for (let i = 0; i < books.length; i += 12) {
    const plans = await inspectBatch(books.slice(i, i + 12));
    const inputs = plans.map(({ input, subjectCode, learningStage }) => ({
      title: input.title,
      languageCode: input.languageCode,
      units: input.units,
      subjectCode,
      learningStage,
    }));
    const preview = await api.previewWorkbooks(inputs);
    for (const key of preview.missingPictures) {
      if (!art.has(key)) throw Error('Missing picture · ' + key);
      missing.add(key);
    }
    batches.push(
      inputs.map((book, index) => {
        const target = preview.targets[index];
        if (!target) throw Error('workbook.destination');
        summary.push(book.title);
        return { ...book, destinationId: target.courseId };
      }),
    );
  }
  return { batches, missing, art, summary };
}

export type BundlePlan = Awaited<ReturnType<typeof previewBundle>>;

export async function queueBundle(
  plan: BundlePlan,
  api: Service,
  upload: (key: string, file: Blob) => Promise<void>,
  status: (s: string) => void,
) {
  let count = 0;
  for (const key of plan.missing) {
    status(++count + ' / ' + plan.missing.size);
    await upload(key, plan.art.get(key)!);
  }
  await api.queueWorkbooks(plan.batches);
}
