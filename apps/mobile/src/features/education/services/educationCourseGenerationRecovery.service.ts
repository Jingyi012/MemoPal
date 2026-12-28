import AsyncStorage from '@react-native-async-storage/async-storage';
import type { EducationCourseAiInput } from '../api/educationCourseDraft.api';

export type EducationCourseGenerationRecovery = { groups?: string[]; requestId: string; input: EducationCourseAiInput; createdAt: number; maxCredits: number };
const keyFor = (userId: string, source = 'editor') => `@memopal/education-course-generation${source === 'editor' ? '' : `-${source}`}/${userId}`;

function isInput(value: unknown): value is EducationCourseAiInput {
  if (!value || typeof value !== 'object') return false;
  const input = value as Partial<EducationCourseAiInput>;
  return typeof input.title === 'string' && input.title.length <= 200
    && typeof input.languageCode === 'string' && typeof input.meaningLanguageCode === 'string'
    && (input.difficulty === 'basic' || input.difficulty === 'advanced')
    && (input.contentType === undefined || ['LanguageItem', 'VocabularyPair', 'ConceptUnderstanding', 'VerbatimText'].includes(input.contentType))
    && Array.isArray(input.units) && input.units.length > 0 && input.units.length <= 50
    && input.units.every(unit => !!unit && typeof unit.id === 'string' && typeof unit.title === 'string'
      && Array.isArray(unit.entries) && unit.entries.length > 0 && unit.entries.length <= 50
      && unit.entries.every(entry => !!entry && typeof entry.id === 'string' && typeof entry.text === 'string'
        && (entry.meaning === null || typeof entry.meaning === 'string')));
}

export async function saveEducationCourseGenerationRecovery(userId: string, value: EducationCourseGenerationRecovery, source?: string): Promise<void> {
  const key = keyFor(userId, source);
  if (source === 'word-import') {
    const pending = await AsyncStorage.getItem(key);
    if (pending) {
      const previous = JSON.parse(pending);
      if (previous.requestId !== value.requestId) {
        await AsyncStorage.setItem(key, JSON.stringify({ ...value, previous }));
        return;
      }
      return;
    }
  }
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export async function getEducationCourseGenerationRecovery(userId: string, source?: string): Promise<EducationCourseGenerationRecovery | null> {
  const value = await AsyncStorage.getItem(keyFor(userId, source));
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== 'object') throw new Error('Invalid recovery data');
    const candidate = parsed as Partial<EducationCourseGenerationRecovery>;
    if (typeof candidate.requestId !== 'string' || !/^course-[\w-]{1,100}$/.test(candidate.requestId)
      || typeof candidate.createdAt !== 'number' || !Number.isFinite(candidate.createdAt)
      || typeof candidate.maxCredits !== 'number' || !Number.isSafeInteger(candidate.maxCredits) || candidate.maxCredits < 0
      || !isInput(candidate.input)) throw new Error('Invalid recovery data');
    if (candidate.groups && (!Array.isArray(candidate.groups) || candidate.groups.length !== candidate.input.units.length ||
      candidate.groups.some(id => typeof id !== 'string' || !id))) throw new Error('Invalid course groups');
    if (source === 'word-import' && candidate.input.units.some(unit => unit.entries.some(entry => !/^word-\d+$/.test(entry.id))))
      throw new Error('Invalid word list recovery data');
    return candidate as EducationCourseGenerationRecovery;
  }
  catch { throw new Error('Could not read saved course generation'); }
}

export async function clearEducationCourseGenerationRecovery(userId: string, source?: string): Promise<void> {
  const key = keyFor(userId, source);
  if (source === 'word-import') {
    const pending = await AsyncStorage.getItem(key);
    const previous = pending && JSON.parse(pending).previous;
    if (previous) return AsyncStorage.setItem(key, JSON.stringify(previous));
  }
  await AsyncStorage.removeItem(key);
}
