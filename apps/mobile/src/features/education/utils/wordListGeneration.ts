import type { EducationCourseAiInput, StudyCourseGenerationResult } from '../api/educationCourseDraft.api';

function normalize(value: string | null | undefined): string {
  return (value ?? '').normalize('NFKC').toLocaleLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

export function isRepeatedCourseMeaning(word: string, meaning: string | null | undefined): boolean {
  const normalizedWord = normalize(word);
  return !!normalizedWord && normalizedWord === normalize(meaning);
}

type WordEntry = { imagePath?: string; id: number; text: string; meaning: string | null };
type GeneratedWordList = { input: EducationCourseAiInput; value: StudyCourseGenerationResult };

/** Return null if a changed list no longer matches the units used for generation. */
export function wordListGenerationPayload(generated: GeneratedWordList | null, title: string, language: string, entries: WordEntry[]) {
  const output = generated?.value.output;
  if (!generated || !output || generated.input.title !== title.trim() || generated.input.languageCode !== language) return null;
  const original = generated.input.units.flatMap(unit => unit.entries);
  if (entries.length !== original.length || entries.some((entry, index) => `word-${entry.id}` !== original[index].id)) return null;
  return {
    generationId: generated.value.generationId, ensureWordPractice: true, meaningLanguageCode: generated.input.meaningLanguageCode,
    difficulty: generated.input.difficulty,
    confirmedSuggestionIds: output.suggestions.filter(suggestion => !isRepeatedCourseMeaning(original.find(item => item.id === suggestion.entryId)?.text ?? '', suggestion.meaning)).map(item => item.entryId),
    includedQuestionIndexes: [],
    units: generated.input.units.map(unit => ({ stableId: unit.id, title: unit.title, entries: unit.entries.map(item => {
      const current = entries.find(entry => `word-${entry.id}` === item.id)!;
      return { ...(current.imagePath ? { imagePath: current.imagePath } : {}), stableId: item.id, text: current.text.trim(), meaning: current.meaning?.trim() || null };
    }) })),
  };
}
