import type { PredefinedMemoryLesson } from '../types/predefinedMemoryLesson.types';
import { saveOcrDraft } from '../../memory-composer/utils/ocrDraftStore.ts';

export function predefinedLessonRoute(lesson: PredefinedMemoryLesson, language: 'en' | 'zh') {
  const wordEntries = lesson.items.slice().sort((a, b) => a.position - b.position).map(item => {
    const text = language === 'zh' ? item.contentZh : item.contentEn;
    const translation = language === 'zh' ? item.contentEn : item.contentZh;
    return { text, meaning: translation?.trim() && translation.trim() !== text.trim() ? translation : null };
  });
  const ocrDraftId = saveOcrDraft(wordEntries.map(item => item.text), {
    title: language === 'zh' ? lesson.titleZh : lesson.titleEn,
    languageCode: language === 'zh' ? 'zh-Hans' : 'en', source: 'predefined-lesson', wordEntries,
  });
  return {
    pathname: '/education/word-list-import',
    params: {
      ocrDraftId,
      ...(lesson.techniqueKey === 'palace' && lesson.palaceSceneId ? { roomId: lesson.palaceSceneId } : {}),
    },
  };
}
