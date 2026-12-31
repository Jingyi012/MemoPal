import { App } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { educationAuthoringApi as api } from '../../../api/educationAuthoringApi';
import type { EducationCourseOutlineRequest } from '../../../types/educationAuthoring';
import { educationAuthoringKeys } from './useEducationAuthoring';

export function useCourseStudio(userId: string, courseId: string, zh: boolean) {
  const client = useQueryClient();
  const { message } = App.useApp();
  const outlineKey = [...educationAuthoringKeys.courses(userId), courseId, 'outline'];
  const outline = useQuery({
    queryKey: outlineKey,
    queryFn: () => api.getCourseOutline(courseId),
    refetchOnWindowFocus: false,
  });
  const options = {
    retry: false,
    meta: { suppressGlobalErrorToast: true },
    onError: () =>
      message.error(
        zh
          ? '修改未保存。请检查网络或刷新课程后重试。'
          : 'Changes were not saved. Check your connection or refresh the course.',
      ),
  };
  const save = useMutation({
    ...options,
    mutationFn: (request: EducationCourseOutlineRequest) => api.updateCourseOutline(courseId, request),
    onSuccess: (result) => {
      client.setQueryData(outlineKey, result);
      message.success(zh ? '已保存课程目录' : 'Course outline saved');
    },
  });
  const create = useMutation({
    ...options,
    mutationFn: ({ title, unitId, version }: { title: string; unitId: string; version: number }) =>
      api.createObjective(courseId, title, undefined, true, { unitId, expectedOutlineVersion: version }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: [...educationAuthoringKeys.courses(userId), courseId] });
    },
  });
  return { outline, save, create, busy: save.isPending || create.isPending };
}
