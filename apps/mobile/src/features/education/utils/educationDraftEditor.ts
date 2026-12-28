import { parseEducationStudyList, isValidEducationStudyList } from './educationStudyList';

export type DraftWord = { imagePath?: string; id: string; text: string; meaning: string | null };
export type DraftUnit = { groupId?: string; id: string; title: string; words: DraftWord[] };
export type DraftImportMode = 'manual' | 'paste' | 'scan';
export type StudyEditorSnapshot = { units: DraftUnit[]; targetUnitId: string; inputs: Record<string, string>; mode: DraftImportMode; contentType?: 'LanguageItem' | 'VocabularyPair' | 'ConceptUnderstanding' | 'VerbatimText' };
let sequence = 0;
export const draftId = () => `draft-${Date.now()}-${++sequence}`;
export const newDraftUnit = (title = ''): DraftUnit => ({ id: draftId(), title, words: [] });

export function addDraftWords(units: DraftUnit[], targetId: string, text: string): DraftUnit[] | null {
  const additions = parseEducationStudyList(text);
  if (!additions.length || !units.some(unit => unit.id === targetId)) return null;
  const all = [...units.flatMap(unit => unit.words), ...additions];
  if (!isValidEducationStudyList(all)) return null;
  return units.map(unit => unit.id === targetId ? { ...unit, words: [...unit.words, ...additions.map(word => ({ ...word, id: draftId() }))] } : unit);
}

export function changeDraftWord(units: DraftUnit[], wordId: string, targetId: string, text: string, meaning: string, imagePath?: string | null): DraftUnit[] | null {
  const word = units.flatMap(unit => unit.words).find(item => item.id === wordId);
  if (!word || !units.some(unit => unit.id === targetId)) return null;
  const edited = { ...word, ...(imagePath === undefined ? {} : { imagePath: imagePath ?? undefined }), text: text.normalize('NFC').trim(), meaning: meaning.normalize('NFC').trim() || null };
  const next = units.map(unit => ({ ...unit, words: unit.words.flatMap(item => item.id === wordId ? (unit.id === targetId ? [edited] : []) : [item]) }));
  if (!next.some(unit => unit.words.some(item => item.id === wordId))) {
    const target = next.find(unit => unit.id === targetId)!;
    target.words.push(edited);
  }
  return isValidEducationStudyList(next.flatMap(unit => unit.words)) ? next : null;
}

export function draftUnitsReady(units: DraftUnit[]): boolean {
  return units.length > 0 && units.length <= 50 && units.every(unit => unit.words.length > 0 && unit.title.trim().length <= 200)
    && isValidEducationStudyList(units.flatMap(unit => unit.words));
}

export function draftUnitsPayload(units: DraftUnit[], zh: boolean) {
  const positions = draftPositions(units);
  return units.map((unit, index) => ({ title: unit.title.trim() || (zh ? `单元 ${positions[index].group}` : `Unit ${positions[index].group}`),
    ...(positions[index].lesson > 1 ? { continueUnit: true } : {}),
    entries: unit.words.map(({ text, meaning }) => ({ text, meaning })) }));
}

export function insertDraftLesson(units: DraftUnit[], activeId: string, zh: boolean) {
  const active = units.find(item => item.id === activeId) ?? units[0];
  const groupId = active.groupId ?? active.id;
  const members = units.filter(item => (item.groupId ?? item.id) === groupId);
  const after = units.indexOf(members[members.length - 1]) + 1;
  const number = members.length + 1;
  const lesson = { ...newDraftUnit(zh ? `第 ${number} 课` : `Lesson ${number}`), groupId };
  return { lesson, units: [...units.slice(0, after), lesson, ...units.slice(after)] };
}

const parent = (item: DraftUnit) => item.groupId ?? item.id;

export function draftPositions(units: DraftUnit[]) {
  let group = 0;
  let lesson = 0;
  return units.map((unit, index) => {
    if (index === 0 || parent(unit) !== parent(units[index - 1])) {
      group++;
      lesson = 0;
    }
    return { group, lesson: ++lesson };
  });
}

// Drag within a unit to reorder lessons. Crossing a boundary moves the whole unit.
export function moveDraftLesson(units: DraftUnit[], from: number, to: number) {
  if (!units[from] || !units[to] || from === to) return units;
  if (parent(units[from]) === parent(units[to])) {
    const next = units.slice();
    next.splice(to, 0, ...next.splice(from, 1));
    return next;
  }
  const moving = units.filter(item => parent(item) === parent(units[from]));
  const rest = units.filter(item => parent(item) !== parent(units[from]));
  const targets = rest.filter(item => parent(item) === parent(units[to]));
  const position = from < to ? rest.indexOf(targets[targets.length - 1]) + 1 : rest.indexOf(targets[0]);
  rest.splice(position, 0, ...moving);
  return rest;
}
