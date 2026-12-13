import { useEducationStudyItems } from '../hooks/useEducationStudyItems';
import { App, Button, Popconfirm, Space, Typography } from 'antd';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { educationAuthoringApi } from '../../../api/educationAuthoringApi';
import { extractApiErrorMessage } from '../../../lib/errorMessage';
import { educationAuthoringKeys } from '../hooks/useEducationAuthoring';

export function PublishWordLessonButton({ courseId, objectiveId, userId, courseLanguage, zh }: {
  courseId: string; objectiveId: string; userId: string; courseLanguage?: string | null; zh: boolean;
}) {
  const client = useQueryClient();
  const { message } = App.useApp();
  const publish = useMutation({
    mutationFn: () => educationAuthoringApi.publishWordLesson(courseId, objectiveId),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: educationAuthoringKeys.assessments(userId, courseId) });
      message.success(zh ? '词汇练习已发布' : 'Word lesson published');
    },
    onError: error => message.error(extractApiErrorMessage(error, zh ? '发布失败' : 'Could not publish this lesson')),
  });
  const { items } = useEducationStudyItems(userId, courseId, objectiveId);
  const words = items.data?.filter(item => item.status === 'Published') ?? [];
  const drafts = (items.data?.length ?? 0) - words.length;
  const invalid = words.length < 1 || words.length > 100 ||
    words.some(word => !word.primary.trim() || word.primary.length > 120 || !(word.languageCode ?? courseLanguage)?.trim());
  const disabled = invalid || items.isFetching || items.isError;
  return <Space wrap>
    <Typography.Text type="secondary">
      {items.isPending || items.isError ? null : invalid
        ? (zh ? '请发布 1–100 个词，每词须有语言且不超过 120 字符' : 'Publish 1–100 words with a language, up to 120 characters each')
        : (zh ? words.length + ' 个已发布 · ' + drafts + ' 个草稿' : words.length + ' published · ' + drafts + ' drafts')}
    </Typography.Text>
    <Popconfirm disabled={disabled} title={zh ? '用已发布词条更新本单元练习？' : 'Replace this unit’s practice with its published words?'}
      description={zh ? '生成读词、听音、跟读和拼写练习。草稿不会加入。' : 'Build reading, listening, speaking and spelling practice. Drafts are excluded.'}
      onConfirm={() => publish.mutateAsync()}>
      <Button type="primary" disabled={disabled} loading={publish.isPending}>{zh ? '发布听说读写练习' : 'Publish word lesson'}</Button>
    </Popconfirm>
  </Space>;
}
