import type { TranslationKey } from '@/core/i18n/i18n';
import { findPredefinedMemoryLessonItem } from '../../predefined-memory-lessons/utils/predefinedMemoryLessonLocalization.ts';
import type { PredefinedMemoryLesson } from '@/features/predefined-memory-lessons/types/predefinedMemoryLesson.types';
import { buildInitialSceneCandidates, type SceneAnchor } from './numberPegMovie.ts';
import type { SceneDraft } from './numberPegStudioDraft';

type BuildInitialNumberPegScenesOptions = {
  items: string[];
  unlockedPegCount: number;
  anchors: SceneAnchor[];
  translate: (key: TranslationKey<'numberPeg'>) => string;
  predefinedLesson?: PredefinedMemoryLesson;
  language: 'en' | 'zh';
  isPredefinedLesson: boolean;
};

export function buildInitialNumberPegScenes({
  items,
  unlockedPegCount,
  anchors,
  translate,
  predefinedLesson,
  language,
  isPredefinedLesson,
}: BuildInitialNumberPegScenesOptions): SceneDraft[] {
  return buildInitialSceneCandidates(
    items,
    anchors,
    unlockedPegCount,
    (key) => translate(key as TranslationKey<'numberPeg'>)
  ).map((candidate, index) => {
    const answer = items[index];
    const lessonItem = findPredefinedMemoryLessonItem(predefinedLesson, answer, index, language);
    const association = lessonItem
      ? (language === 'zh' ? lessonItem.associationZh : lessonItem.associationEn).trim()
      : '';
    const sceneText = association || (isPredefinedLesson ? '' : candidate.sceneText);

    return {
      answer,
      sceneText,
      source: association ? 'curated' : isPredefinedLesson ? 'curated' : undefined,
      recipe: association
        ? { ...candidate.recipe, caption: association, associationSource: 'customized' as const }
        : candidate.recipe,
    };
  });
}
