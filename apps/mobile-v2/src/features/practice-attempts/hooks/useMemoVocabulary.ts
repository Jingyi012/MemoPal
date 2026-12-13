import { useTranslation } from '@/core/i18n/useTranslation';
import { getPalaceSceneName } from '@/features/palace-scenes/utils/palaceLocalization';
import { getPersonalStudyCourse, personalStudyKeys } from '@/features/education/api/personalStudy.api';
import { usePersonalStudyCourses } from '@/features/education/hooks/usePersonalStudy';
import { useEducationPublicVocabulary } from '@/features/education/hooks/useEducationPracticeItems';
import { useInfiniteMemorySets } from '@/features/memory-sets/hooks/useMemorySets';
import { usePalaceScenes } from '@/features/palace-scenes/hooks/usePalaceScenes';
import { useQueries } from '@tanstack/react-query';
import { practiceAttemptApi } from '../api/practiceAttempt.api';
import { PRACTICE_KEYS } from '../queryKeys';
import { collectVocabulary, type VocabularyFilter } from '../utils/memoVocabulary';

export const VOCABULARY_LIST_PAGE = 8;

export function useMemoVocabulary(userId: string, filter: VocabularyFilter, listLimit: number) {
  const memories = useInfiniteMemorySets();
  const { language } = useTranslation('reviewDashboard');
  const rooms = usePalaceScenes();
  const lists = usePersonalStudyCourses();
  const courses = useEducationPublicVocabulary(userId);
  const memorySets = (memories.data?.pages ?? []).flatMap(page => page.items)
    .filter(memory => memory.status !== 'archived' && memory.status !== 'draft');
  const availableLists = (lists.data ?? []).filter(list => list.readyToLearn && list.studyItemCount > 0);
  const study = useQueries({ queries: availableLists.slice(0, listLimit).map(({ id }) => ({
    queryKey: personalStudyKeys.course(userId, id),
    queryFn: () => getPersonalStudyCourse(id),
  })) });
  const checksStages = filter === 'strong' || filter === 'learning';
  const progress = useQueries({ queries: (checksStages ? memorySets : []).map(({ id }) => ({
    queryKey: PRACTICE_KEYS.progress(id),
    queryFn: () => practiceAttemptApi.getReviewProgress(id),
    staleTime: 30_000,
  })) });

  const knownLists = study.flatMap(query => query.data ?? []);
  const knownProgress = new Map(progress.flatMap(query => query.data ? [[query.data.memorySetId, query.data] as const] : []));
  const roomNames = new Map(rooms.data?.map(room => [room.id, getPalaceSceneName(room, language)] as const));
  return {
    words: collectVocabulary(memorySets, knownLists, knownProgress, roomNames, courses.data?.pages.flatMap(page => page.items)),
    hasMoreLists: availableLists.length > listLimit,
    memories,
    courses,
    loading: memories.isPending || lists.isPending || courses.isPending || [...study, ...progress].some(query => query.isPending),
    failed: memories.isError || lists.isError || courses.isError || [...study, ...progress].some(query => query.isError),
    retry: () => {
      const failedDetails = [...study, ...progress].filter(query => query.isError);
      void Promise.allSettled([memories.refetch(), lists.refetch(), courses.refetch(), ...failedDetails.map(query => query.refetch())]);
    },
  };
}
