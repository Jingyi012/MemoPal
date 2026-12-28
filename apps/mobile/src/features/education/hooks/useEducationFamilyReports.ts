import { useAuth } from '@/contexts/AuthProvider';
import { useQuery } from '@tanstack/react-query';
import { educationFamilyReportApi } from '../api/educationFamilyReport.api';

export const EDUCATION_FAMILY_REPORT_KEYS = {
  children: (userId: string | null | undefined) => ['education-family-reports', userId, 'children'] as const,
  report: (userId: string | null | undefined, studentUserId: string | null | undefined) =>
    ['education-family-reports', userId, 'student', studentUserId] as const,
};

export function useEducationFamilyChildren() {
  const { user } = useAuth();
  return useQuery({
    queryKey: EDUCATION_FAMILY_REPORT_KEYS.children(user?.id),
    queryFn: educationFamilyReportApi.getChildren,
    enabled: Boolean(user?.id && user.accountMode !== 'RestrictedLearner'),
    staleTime: 30_000,
    refetchOnMount: 'always',
  });
}

export function useEducationFamilyReport(studentUserId?: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: EDUCATION_FAMILY_REPORT_KEYS.report(user?.id, studentUserId),
    queryFn: () => educationFamilyReportApi.getReport(studentUserId!),
    enabled: Boolean(user?.id && user.accountMode !== 'RestrictedLearner' && studentUserId),
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
    refetchInterval: studentUserId ? 60_000 : false,
    refetchIntervalInBackground: false,
  });
}
