import { Alert, Button, Empty, Spin } from 'antd';
import type { ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useEducationText } from '../i18n/useEducationText';

export function QueryState<T>({
  query,
  children,
  emptyText,
}: {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
  emptyText?: string;
}) {
  const { t, language } = useEducationText();
  if (query.isPending)
    return (
      <div role="status" className="portal-query-status">
        <Spin />
        {t('loading')}
      </div>
    );
  if (query.isError)
    return (
      <Alert
        type="error"
        showIcon
        role="alert"
        message={t('loadError')}
        action={<Button onClick={() => void query.refetch()}>{t('retry')}</Button>}
      />
    );
  const data = query.data;
  if (Array.isArray(data) && data.length === 0)
    return (
      <div className="portal-query-status">
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={emptyText ?? (language === 'zh-Hans' ? '暂无记录。' : 'No records yet.')}
        />
      </div>
    );
  return <>{children(data)}</>;
}
