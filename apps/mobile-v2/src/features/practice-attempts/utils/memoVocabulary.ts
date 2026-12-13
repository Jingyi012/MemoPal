import type { PersonalStudyCourse } from '@/features/education/api/personalStudy.api';
import type { EducationPublicVocabularyItem } from '@/features/education/types/educationPractice.types';
import type { MemorySet } from '@/features/memory-sets';
import type { MemoryReviewProgress } from '../types/practiceAttempt.types';

export type VocabularyFilter = 'all' | 'learning' | 'strong' | 'favorites';

export type VocabularyWord = {
  id: string;
  aliases: string[];
  word: string;
  meanings: string[];
  sources: string[];
  language?: string | null;
  audioUrl?: string | null;
  stage?: 'learning' | 'strong';
};

type Source = {
  id: string;
  word: string;
  meaning?: string | null;
  source: string;
  language?: string | null;
  audioUrl?: string | null;
  stage?: VocabularyWord['stage'];
};

const wordKey = (value: string) => value.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLowerCase();
const searchKey = (value: string) => wordKey(value).normalize('NFD').replace(/\p{Diacritic}/gu, '');

export function collectVocabulary(sets: readonly MemorySet[], lists: readonly PersonalStudyCourse[],
  progress: ReadonlyMap<string, MemoryReviewProgress>, roomNames: ReadonlyMap<string, string>,
  courseItems: readonly EducationPublicVocabularyItem[] = []) {
  const words = new Map<string, VocabularyWord>();
  const add = (item: Source) => {
    const word = item.word.trim();
    if (!word) return;
    const key = wordKey(word);
    const meaning = item.meaning?.trim();
    const existing = words.get(key);
    const meanings = existing?.meanings ?? [];
    const sources = existing?.sources ?? [];
    if (meaning && wordKey(meaning) !== key && !meanings.includes(meaning)) meanings.push(meaning);
    if (item.source && !sources.includes(item.source)) sources.push(item.source);
    if (existing) {
      existing.aliases.push(item.id);
      existing.language ??= item.language;
      existing.audioUrl ??= item.audioUrl;
      if (item.stage === 'strong' || !existing.stage) existing.stage = item.stage;
    } else {
      words.set(key, { id: item.id, aliases: [item.id], word, meanings, sources, language: item.language, audioUrl: item.audioUrl, stage: item.stage });
    }
  };

  for (const list of lists) {
    if (!list.readyToLearn) continue;
    for (const unit of list.units) {
      for (const item of unit.studyItems) {
        if (item.kind !== 'LanguageItem' && item.kind !== 'VocabularyPair') continue;
        add({ id: `study:${list.id}:${item.id}`, word: item.primary, meaning: item.secondary, language: item.languageCode || list.languageCode,
          source: list.title, stage: 'learning' });
      }
    }
  }
  for (const memory of sets) {
    if (memory.status === 'archived' || memory.status === 'draft') continue;
    const statuses = new Map(progress.get(memory.id)?.items.map(item => [item.memoryItemId, item]));
    const source = roomNames.get(memory.techniquePlan?.palaceSceneId ?? '') ?? memory.title;
    for (const item of memory.items) {
      const status = statuses.get(item.id);
      const stage = status ? (status.remainingRecalls === 0 && !status.needsRelearning ? 'strong' : 'learning') : undefined;
      add({ id: `memory:${item.id}`, word: item.answer, meaning: /^Recall locus \d+$/u.test(item.prompt) ? null : item.prompt,
        source, audioUrl: item.pronunciationAudioUrl, stage });
    }
  }
  for (const item of courseItems) {
    add({ id: `course:${item.courseId}:${item.studyItemId}`, word: item.word, meaning: item.meaning,
      source: item.courseTitle, language: item.languageCode, stage: 'learning' });
  }
  return [...words.values()];
}

export function isFavoriteWord(word: VocabularyWord, favorites: ReadonlySet<string>) {
  return word.aliases.some(id => favorites.has(id));
}

export function filterVocabulary(words: readonly VocabularyWord[], search: string, filter: VocabularyFilter, favorites: ReadonlySet<string>) {
  const target = searchKey(search);
  return words.filter(word => {
    if (filter === 'favorites' && !isFavoriteWord(word, favorites)) return false;
    if ((filter === 'strong' || filter === 'learning') && word.stage !== filter) return false;
    return !target || [word.word, ...word.meanings, ...word.sources].some(value => searchKey(value).includes(target));
  });
}
