import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthProvider';
import { deletePersonalStudyCourse, getPersonalStudyCourse, getPersonalStudyCourses, personalStudyKeys, preparePersonalWordPractice, setPersonalCourseLanguage } from '../api/personalStudy.api';
import { educationPracticeApi } from '../api/educationPractice.api';
import { EDUCATION_PRACTICE_KEYS } from './useEducationPracticeItems';

export function useRemoveLearningLibraryItem() {
  const { user } = useAuth();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (item: { id: string; source: 'personal' | 'saved' }) => item.source === 'personal'
      ? deletePersonalStudyCourse(item.id) : educationPracticeApi.setCourseSaved(item.id, false),
    onSuccess: async (_, item) => {
      const userId = user?.id ?? '';
      if (item.source === 'personal') {
        // The overview stays mounted until the deletion finishes. Never refetch an archived course.
        for (const queryKey of [personalStudyKeys.course(userId, item.id), EDUCATION_PRACTICE_KEYS.guidedCourseProgress(userId, item.id)]) {
          await client.cancelQueries({ queryKey });
          client.removeQueries({ queryKey, type: 'inactive' });
          await client.invalidateQueries({ queryKey, refetchType: 'none' });
        }
        await Promise.all([
          client.invalidateQueries({ queryKey: personalStudyKeys.list(userId) }),
          client.invalidateQueries({ queryKey: EDUCATION_PRACTICE_KEYS.guidedHomeProgress(userId) }),
        ]);
      } else await Promise.all([
        client.invalidateQueries({ queryKey: EDUCATION_PRACTICE_KEYS.savedCourses(userId) }),
        client.invalidateQueries({ queryKey: EDUCATION_PRACTICE_KEYS.publicCourse(userId, item.id) }),
        client.invalidateQueries({ queryKey: ['education', 'public-practice', userId, 'courses'] }),
      ]);
    },
  });
}

export function usePersonalStudyCourses() {
  const { user } = useAuth();
  return useQuery({ queryKey: personalStudyKeys.list(user?.id ?? ''), queryFn: getPersonalStudyCourses,
    enabled: !!user?.id && user.accountMode !== 'RestrictedLearner', staleTime: 0 });
}
export function usePersonalStudyCourse(id: string, enabled = true) {
  const { user } = useAuth();
  return useQuery({ queryKey: personalStudyKeys.course(user?.id ?? '', id), queryFn: () => getPersonalStudyCourse(id),
    enabled: enabled && !!id && !!user?.id && user.accountMode !== 'RestrictedLearner', staleTime: 0 });
}

export function usePreparePersonalWordPractice(id: string) {
  const { user } = useAuth();
  const client = useQueryClient();
  return useMutation({ mutationFn: () => preparePersonalWordPractice(id), retry: false,
    onSuccess: async () => {
      const account = user?.id ?? '';
      await Promise.all([client.invalidateQueries({ queryKey: personalStudyKeys.course(account, id) }),
        client.invalidateQueries({ queryKey: EDUCATION_PRACTICE_KEYS.guidedCourseProgress(account, id) })]);
    } });
}

export function useSetPersonalCourseLanguage(id: string) {
  const { user } = useAuth();
  const client = useQueryClient();
  return useMutation({ mutationFn: (language: string) => setPersonalCourseLanguage(id, language), retry: false,
    onSuccess: async () => { await Promise.all([client.invalidateQueries({ queryKey: personalStudyKeys.course(user?.id ?? '', id) }),
      client.invalidateQueries({ queryKey: personalStudyKeys.list(user?.id ?? '') })]); } });
}
