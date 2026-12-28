import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { QueryNotice } from '@/components/ui/QueryNotice';
import { useAuth } from '@/contexts/AuthProvider';
import { defaultPracticeRules, type PracticeRules } from '../../../../../../shared/learning/practiceRules.ts';
import { getPracticeRules } from '../api/practiceRules';
import { useEducationCopy } from '../i18n';

type Props = { children: (rules: PracticeRules) => ReactNode };

export function PracticeRulesBoundary({ children }: Props) {
  const { user } = useAuth();
  const copy = useEducationCopy();
  const query = useQuery({
    queryKey: ['practice-rules'],
    queryFn: () => getPracticeRules(user?.accountMode === 'RestrictedLearner'),
    enabled: !!user,
    // A newly opened course should pick up the latest settings.
    gcTime: 0,
    staleTime: 0,
    retry: 1,
    refetchOnWindowFocus: false,
  });
  if (!user) return children(defaultPracticeRules);
  if (!query.isPaused && (!query.data || (query.isFetching && !query.isFetchedAfterMount))) {
    return <QueryNotice inset requireFresh sources={[query]} loading={copy.publicCourseLoading} />;
  }
  return (
    <LessonRules key={user.id} initial={query.data ?? defaultPracticeRules}>
      {children}
    </LessonRules>
  );
}

// A background refresh must not move the learner to a different activity mid-lesson.
function LessonRules({ initial, children }: Props & { initial: PracticeRules }) {
  const [rules] = useState(initial);
  return children(rules);
}
