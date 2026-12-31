import { useLibraryText } from '../useLibraryText';
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Button, Empty, Flex, Input, Select, Skeleton, Space, Tag, Tooltip, Typography } from 'antd';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { adminPredefinedMemoryLessonCategoriesApi } from '../../../api/adminPredefinedMemoryLessonsApi';
import '../../../components/content/contentStudio.css';
import { PortalPageContainer } from '../../../components/PortalPageContainer';
import { extractApiErrorMessage } from '../../../lib/errorMessage';
import { adminPaths } from '../../../navigation/adminPaths';
import type { PredefinedMemoryLessonCategoryDto } from '../../../types/predefinedMemoryLesson';
import { CategoryEditor } from '../components/CategoryEditor';
import { invalidateContentLibrary, useContentLibrary } from '../hooks/useContentLibrary';

export default function PredefinedMemoryLessonCategoriesPage() {
  const { t, zh } = useLibraryText();
  const { message, modal } = App.useApp();
  const client = useQueryClient();
  const library = useContentLibrary();
  const [params, setParams] = useSearchParams();
  const search = params.get('q') ?? '';
  const status = params.get('status') ?? 'all';
  const [editing, setEditing] = useState<PredefinedMemoryLessonCategoryDto | 'new'>();
  const categories = library.categories.data ?? [];
  const counts = (id: string) => ({ lessons: library.lessons.data?.filter(l => l.categoryId === id).length ?? 0, collections: library.collections.data?.filter(c => c.categoryId === id).length ?? 0 });
  const filtered = categories.filter(c => `${c.nameEn} ${c.nameZh} ${c.key}`.toLowerCase().includes(search.toLowerCase()) && (status === 'all' || c.isActive === (status === 'active')))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.nameEn.localeCompare(b.nameEn));
  const filter = (key: string, value: string) => setParams(previous => { const next = new URLSearchParams(previous); if (!value || value === 'all') next.delete(key); else next.set(key, value); return next; });
  const remove = useMutation({ mutationFn: adminPredefinedMemoryLessonCategoriesApi.delete, retry: false, meta: { suppressGlobalErrorToast: true },
    onSuccess: async () => { await invalidateContentLibrary(client); message.success(t('Category deleted.')); },
    onError: error => message.error(extractApiErrorMessage(error, t('Could not delete category.'))) });
  return <PortalPageContainer>
    <header className='studio-header'><div><div className='studio-eyebrow'>{t('LEGACY LIBRARY / ORGANIZATION')}</div><Typography.Title level={2}>{t('Categories')}</Typography.Title><Typography.Paragraph type='secondary'>{t('Give your library a clear structure. Group lessons and collections by topic.')}</Typography.Paragraph></div><Button aria-label={t('New category')} type='primary' size='large' icon={<PlusOutlined />} onClick={() => setEditing('new')}>{t('New category')}</Button></header>
    <div className='studio-stats'>{[[t('Total categories'), categories.length], [t('Active in catalogue'), categories.filter(c => c.isActive).length], [t('Hidden categories'), categories.filter(c => !c.isActive).length]].map(([label, value]) => <div className='studio-stat' key={label}><span>{label}</span><strong>{library.loading ? '—' : value}</strong></div>)}</div>
    <div className='studio-toolbar'><Input prefix={<SearchOutlined />} allowClear aria-label={t('Search categories')} placeholder={t('Search English, Chinese, or key…')} value={search} onChange={e => filter('q', e.target.value)} /><Select aria-label={t('Category visibility')} value={status} onChange={value => filter('status', value)} options={[{ value: 'all', label: t('All visibility') }, { value: 'active', label: t('Active') }, { value: 'hidden', label: t('Hidden') }]} /><Button aria-label={t('Refresh categories')} icon={<ReloadOutlined />} loading={library.categories.isFetching} onClick={() => void library.retry()} /></div>
    {library.error ? <Alert showIcon type='error' message={t('Could not load categories and their usage')} action={<Button onClick={() => void library.retry()}>{t('Retry')}</Button>} /> : library.loading ? <Skeleton active /> : !filtered.length ? <Empty description={categories.length ? t('No categories match your filters') : t('Create a category to organize your first lessons')}><Button onClick={() => categories.length ? setParams({}) : setEditing('new')}>{categories.length ? t('Clear filters') : t('New category')}</Button></Empty> : <div className='studio-card-grid'>
      {filtered.map(category => { const usage = counts(category.id); const inUse = usage.lessons + usage.collections > 0;
        return <article className='studio-card' key={category.id}>
          <div className='studio-card-body'><Flex gap={14} align='start'><span className='studio-category-icon'>{category.emoji}</span><div><Typography.Title level={4} style={{ margin: '0 0 4px' }}>{zh ? category.nameZh : category.nameEn}</Typography.Title><Typography.Text type='secondary'>{zh ? category.nameEn : category.nameZh}</Typography.Text></div></Flex>
            <Typography.Paragraph className='studio-card-description' ellipsis={{ rows: 2 }}>{category.descriptionEn || category.descriptionZh || t('Add a description to explain what belongs in this category.')}</Typography.Paragraph>
            <Space wrap><Tag color={category.isActive ? 'green' : 'default'}>{category.isActive ? t('Active') : t('Hidden')}</Tag><Typography.Text type='secondary'>{t('Order')} {category.sortOrder}</Typography.Text></Space>
            <div style={{ marginTop: 16 }}><Link to={`${adminPaths.memoryCollections}?category=${category.id}`}>{usage.lessons} {zh ? "节课" : "lessons"}</Link><Typography.Text type='secondary'> · {usage.collections} {zh ? "个合集" : "collections"}</Typography.Text></div>
          </div>
          <div className='studio-card-footer'><Button aria-label={t('Edit category')} icon={<EditOutlined />} onClick={() => setEditing(category)}>{t('Edit category')}</Button><Tooltip title={inUse ? t('Reassign its lessons and collections before deleting.') : t('Delete category')}><span><Button type='text' danger disabled={inUse || remove.isPending} aria-label={`Delete ${category.nameEn}`} icon={<DeleteOutlined />} onClick={() => modal.confirm({ title: zh ? `删除「${category.nameZh}」？` : `Delete ${category.nameEn}?`, content: t('This unused category will be removed from the catalogue.'), okText: t('Delete category'), okButtonProps: { danger: true }, onOk: () => remove.mutateAsync(category.id) })} /></span></Tooltip></div>
        </article>;
      })}
    </div>}
    {editing && <CategoryEditor key={editing === 'new' ? 'new' : editing.id} category={editing === 'new' ? undefined : editing} onClose={() => setEditing(undefined)} />}
  </PortalPageContainer>;
}
