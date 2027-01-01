import './courseList.css';
import { useState } from 'react';
import { Card, Input, Segmented, Select, Space, Table, Tag, Typography } from 'antd';
import { EducationStudyCourseDraftButton } from '../components/EducationStudyCourseDraftButton';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../auth/AuthContext';
import { PortalPageContainer } from '../../../components/PortalPageContainer';
import { adminPaths } from '../../../navigation/adminPaths';
import { QueryState } from '../components/QueryState';
import { CourseThumbnail } from '../components/CourseCoverField';
import { EducationResourceCreateButton } from '../components/EducationResourceCreateButton';
import { useEducationCourses } from '../hooks/useEducationAuthoring';
import type { EducationMessageKey } from '../i18n/educationMessages';
import { useEducationText } from '../i18n/useEducationText';

const languageKeys = new Map<string, EducationMessageKey>([
  ['en', 'langEn'],
  ['zh-hans', 'langZhHans'],
  ['zh-hant', 'langZhHant'],
  ['ms', 'langMs'],
]);

export default function EducationCoursesPage() {
  const { user, isAdmin } = useAuth();
  const { t, language } = useEducationText();
  const zh = language === 'zh-Hans';
  const [search, setSearch] = useState('');
  const [visibility, setVisibility] = useState<'all' | 'public' | 'private'>('all');
  const [scope, setScope] = useState<'all' | 'platform' | 'mine'>('all');
  function languageLabel(code?: string | null) {
    const key = languageKeys.get(code?.toLowerCase() ?? '');
    return key ? t(key) : code;
  }
  const query = search.trim().toLowerCase();
  const data = useEducationCourses(user?.id ?? '');
  return (
    <PortalPageContainer
      className="course-list-page"
      eyebrow={zh ? '教学工作区' : 'Teaching workspace'}
      title={zh ? '课程' : 'Courses'}
      description={
        isAdmin
          ? zh
            ? '按单元编辑词表，完成后在「发布管理」中公开课程。'
            : 'Edit lessons by unit, then open Publishing to list a course.'
          : zh
            ? '从词表创建课程，检查练习，再设置公开范围。'
            : 'Start with a word list, review the lessons and choose who can learn.'
      }
      actions={
        <div className="course-create-actions">
          <EducationStudyCourseDraftButton />
          {!isAdmin && (
            <EducationResourceCreateButton
              label={zh ? '新建课堂课程' : 'New classroom course'}
              noun={zh ? '课程' : 'Course'}
              loading={data.createCourse.isPending}
              onSubmit={(title) => data.createCourse.mutate(title)}
            />
          )}
        </div>
      }
    >
      <Card>
        <div className="course-filters">
          {isAdmin && (
            <Segmented
              aria-label={zh ? '课程归属' : 'Course ownership'}
              style={{ minWidth: 150 }}
              value={scope}
              onChange={setScope}
              options={[
                { value: 'all', label: zh ? '全部' : 'All' },
                { value: 'platform', label: zh ? '平台课程' : 'Platform courses' },
                { value: 'mine', label: zh ? '我的课程' : 'My courses' },
              ]}
            />
          )}
          <Input.Search
            allowClear
            aria-label={zh ? '搜索课程' : 'Search courses'}
            placeholder={zh ? '搜索课程名称' : 'Search by course title'}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select
            aria-label={zh ? '可见范围' : 'Visibility'}
            className="course-visibility-filter"
            value={visibility}
            onChange={setVisibility}
            options={[
              { value: 'all', label: zh ? '全部可见范围' : 'All visibility levels' },
              { value: 'public', label: t('publicStatus') },
              { value: 'private', label: t('privateStatus') },
            ]}
          />
        </div>
        <QueryState
          query={data.courses}
          emptyText={zh ? '创建第一门课程' : 'Create your first course to get started.'}
        >
          {(courses) => (
            <Table
              rowKey="id"
              scroll={{ x: 620 }}
              locale={{ emptyText: zh ? '未找到匹配的课程' : 'No matching courses' }}
              dataSource={courses
                .filter(
                  (course) =>
                    course.title.toLowerCase().includes(query) &&
                    (scope === 'all' || course.isPlatformCourse === (scope === 'platform')) &&
                    (visibility === 'all' || course.isPublic === (visibility === 'public')),
                )
                .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))}
              pagination={{ pageSize: 10 }}
              columns={[
                {
                  title: zh ? '课程' : 'Course',
                  dataIndex: 'title',
                  render: (title: string, row) => (
                    <Space size="middle" className="course-list-title">
                      <CourseThumbnail course={row} />
                      <Space direction="vertical" size={2}>
                        <Link to={adminPaths.educationCourse(row.id)}>{title}</Link>
                        <Typography.Text type="secondary">
                          {languageLabel(row.languageCode)}{' '}
                          {row.isPlatformCourse && <Tag color="purple">{t('platformCourse')}</Tag>}
                        </Typography.Text>
                      </Space>
                    </Space>
                  ),
                },
                {
                  title: zh ? '可见范围' : 'Visibility',
                  dataIndex: 'isPublic',
                  render: (visible: boolean) => (
                    <Tag color={visible ? 'green' : 'default'}>
                      {t(visible ? 'publicStatus' : 'privateStatus')}
                    </Tag>
                  ),
                },
                {
                  title: t('created'),
                  dataIndex: 'createdAt',
                  render: (date: string) => new Date(date).toLocaleDateString(zh ? 'zh-CN' : 'en-GB'),
                },
                {
                  title: '',
                  key: 'action',
                  render: (_: unknown, row) => (
                    <Link to={adminPaths.educationCourse(row.id)}>{zh ? '编辑课程' : 'Edit course'}</Link>
                  ),
                },
              ]}
            />
          )}
        </QueryState>
      </Card>
    </PortalPageContainer>
  );
}
