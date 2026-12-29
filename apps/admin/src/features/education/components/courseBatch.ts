import { normalize, plan, readBook } from './courseBook';
import { unpack } from './pictureImport';

export async function inspectBatch(files: File[]) {
  const plans: ReturnType<typeof plan>[] = [];
  const keys = new Set<string>();
  const titles = new Set<string>();
  async function add(file: File) {
    if (plans.length >= 12) throw Error('Choose up to 12 workbooks per batch.');
    const tables = await readBook(file);
    const draft = plan(tables);
    const key = normalize(tables.Courses[1][0]);
    const title = normalize(draft.input.title);
    if (keys.has(key) || titles.has(title)) throw Error('Repeated course key or title · ' + title);
    const ordered = tables.Units.slice(1).sort((a,b) => Number(a[2])-Number(b[2]));
    const seen = new Set<string>();
    ordered.forEach(([id,,order], i) => {
      if (Number(order) !== i+1 || (seen.has(id) && ordered[i-1][0] !== id))
        throw Error('Check lesson order and unit grouping · ' + key);
      seen.add(id);
    });
    keys.add(key);
    titles.add(title);
    plans.push(draft);
  }
  for (const file of files) {
    if (!/\.zip$/i.test(file.name)) await add(file);
    else {
      const books = await unpack(file, /\.xlsx$/i);
      if (!books.size) throw Error('No workbook in ZIP.');
      for (const [name, data] of books) await add(new File([data], name));
    }
  }
  if (!plans.length) throw Error('Choose at least one workbook.');
  return plans;
}
