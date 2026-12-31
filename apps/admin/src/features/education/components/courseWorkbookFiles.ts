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
