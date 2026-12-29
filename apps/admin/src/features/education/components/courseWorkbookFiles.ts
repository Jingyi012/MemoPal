import { educationAuthoringApi as api } from '../../../api/educationAuthoringApi';
import type { EducationCourseDto } from '../../../types/educationAuthoring';
import { archive, blank, normalize, plan, workbook } from './courseBook';
import { workbookFiles } from '../../../api/workbookFiles';

export function save(file: Blob, name: string) {
  const anchor = document.createElement('a');
  anchor.href = URL.createObjectURL(file);
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(anchor.href), 30000);
}
export async function exportCourse(course: EducationCourseDto, withPictures: boolean) {
  const t = blank(),
    files = new Map<string, Uint8Array>(),
    used = new Set<string>();
  const [outline, objectives, lib] = await Promise.all([
    api.getCourseOutline(course.id),
    api.listObjectives(course.id),
    workbookFiles.library(),
  ]);
  t.Courses.push([
    course.id,
    course.title,
    course.languageCode ?? '',
    course.subjectCode ?? '',
    course.learningStage ?? '',
  ]);
  let order = 0;
  for (const unit of [...outline.units].sort((a, b) => a.position - b.position)) {
    for (const id of unit.objectiveIds) {
      const obj = objectives.find((o) => o.id === id);
      if (!obj) throw Error('Refresh the course before exporting.');
      t.Units.push([unit.id, unit.title, String(++order), id, obj.title]);
      const rows = await api.listStudyItems(course.id, id);
      for (const row of [...rows].sort((a, b) => a.position - b.position)) {
        const match = lib.pictures.filter((p) =>
          p.names.some((n) => normalize(n) === normalize(row.primary)),
        );
        const key =
          lib.links.find((x) => x.itemId === row.id)?.key ?? (match.length === 1 ? match[0].key : '');
        if (key && key !== '-') used.add(key);
        t.Words.push([
          id,
          row.primary,
          row.secondary ?? '',
          key,
          row.phonetic ?? '',
          row.extra ?? '',
          row.hint ?? '',
        ]);
      }
    }
  }
  if (!order || t.Words.length === 1) throw Error('This course has no word lessons to export.');
  for (const p of lib.pictures.filter((p) => used.has(p.key))) {
    const name = 'images/' + p.key + '.webp';
    t.Images.push([p.key, p.names.join(', '), p.category, p.credit, name]);
    if (withPictures) {
      files.set(name, await workbookFiles.image(p.key, p.version));
    }
  }
  const book = workbook(t);
  if (!withPictures) return save(book, 'MemoPal-course.xlsx');
  files.set('MemoPal-course.xlsx', new Uint8Array(await book.arrayBuffer()));
  save(archive(files), 'MemoPal-course.zip');
}

export type Plan = ReturnType<typeof plan>;

const pilot = [
  ['English Year 3 · 2 · Every day', 'en', 8, 45, 33],
  ['Bahasa Melayu Tahun 3 SJK · 2 · Hubungan Erat', 'ms', 5, 32, 21],
  ['三年级华文 · 2 · 巧妙的道歉', 'zh-Hans', 6, 37, 21],
] as const;
export const isPilotHost = () => window.location.hostname === 'memopal-admin-uat.cheehong.cloud';
export async function readPilot() {
  if (!isPilotHost()) throw Error('UAT only');
  const courses = await api.listCourses(),
    lib = await workbookFiles.library();
  const result: Plan[] = [];
  for (const [title, language, n, count, pictures] of pilot) {
    const sources = courses.filter((c) => c.title === title);
    const source = sources[0];
    if (sources.length !== 1 || normalize(source.languageCode ?? '') !== normalize(language))
      throw Error('Check source · ' + title);
    const outline = await api.getCourseOutline(source.id);
    const objectives = await api.listObjectives(source.id);
    if (outline.units.length !== 1 || outline.units[0].objectiveIds.length !== n || objectives.length !== n)
      throw Error('Check original lesson count · ' + title);
    const t = blank();
    t.Courses.push([source.id, title, language, '', '']);
    const unit = outline.units[0];
    for (const [index, id] of unit.objectiveIds.entries()) {
      const obj = objectives.find((x) => x.id === id);
      if (!obj) throw Error('Missing lesson · ' + title);
      t.Units.push([unit.id, unit.title, String(index + 1), id, obj.title]);
      const words = await api.listStudyItems(source.id, id);
      for (const item of [...words].sort((a, b) => a.position - b.position)) {
        if (item.status !== 'Published') throw Error('Check source drafts · ' + title);
        const key = lib.links.find((x) => x.itemId === item.id)?.key ?? '';
        if (key && key !== '-' && !lib.pictures.some((x) => x.key === key))
          throw Error('Missing picture · ' + key);
        t.Words.push([
          id,
          item.primary,
          item.secondary ?? '',
          key,
          item.phonetic ?? '',
          item.extra ?? '',
          item.hint ?? '',
        ]);
      }
    }
    const d = plan(t);
    if (d.rows.length !== count || d.rows.filter((r) => r[3] && r[3] !== '-').length !== pictures)
      throw Error('Check cards or pictures · ' + title);
    result.push(d);
  }
  return result;
}
