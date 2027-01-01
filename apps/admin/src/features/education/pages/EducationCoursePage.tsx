import { CourseStudio } from '../components/CourseStudio';
import { CourseRelease } from '../components/CourseRelease';
import { CourseVisibilityButton } from '../components/CourseVisibilityButton';
import { CourseCoverSettings } from '../components/CourseCoverField';
import { isWordCourse } from '../utils/wordCourse';
import { useEffect, useRef, useState } from 'react';
import { EducationCourseAudienceForm } from '../components/EducationCourseAudienceForm';
import { EducationBackLink } from '../components/EducationBackLink';
import { EducationCourseOutlineEditor } from '../components/EducationCourseOutlineEditor';
import {
  Alert,
  Button,
  Card,
  Input,
  Modal,
  Popconfirm,
  Space,
  Table,
  Tabs,
  Tag,
  Typography,
  Skeleton,
} from 'antd';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../auth/AuthContext';
import { PortalPageContainer } from '../../../components/PortalPageContainer';
import { adminPaths } from '../../../navigation/adminPaths';
import { QueryState } from '../components/QueryState';
import { EducationResourceCreateButton } from '../components/EducationResourceCreateButton';
import { educationMemoryTypeLabel } from '../components/EducationObjectiveStudyEditor';
import { useEducationCourse, useEducationCourses } from '../hooks/useEducationAuthoring';
import { useCourseClassrooms } from '../hooks/useEducationStudyItems';
import { useEducationText } from '../i18n/useEducationText';

export default function EducationCoursePage() {
  const { courseId = '' } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const { t, language } = useEducationText();
  const courses = useEducationCourses(user?.id ?? '');
  const course = courses.courses.data?.find((item) => item.id === courseId);
  const zh = language === 'zh-Hans';
  const wordCourse = !!isAdmin && isWordCourse(course);
  const data = useEducationCourse(user?.id ?? '', courseId, !!course && !wordCourse);
  const [params, setParams] = useSearchParams();
  function changeSection(section: string) {
    setParams(
      (prev) => {
        prev.set('section', section);
        return prev;
      },
      { replace: true },
    );
  }
  const associations = useCourseClassrooms(user?.id ?? '', courseId, !!course && !course.isPlatformCourse);
  const [titleModalOpen, setTitleModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const revisionGate = useRef(false);
  const [creatingRevisionId, setCreatingRevisionId] = useState<string | null>(null);

  useEffect(() => setTitle(course?.title ?? ''), [course?.title]);
  useEffect(() => setDescription(course?.description ?? ''), [course?.description]);

  const content = (release: boolean) => {
    if (!course || data.objectives.isPending) return <Skeleton active />;
    if (data.objectives.isError)
      return (
        <Alert
          type="error"
          message={t('loadError')}
          action={<Button onClick={() => void data.objectives.refetch()}>{t('retry')}</Button>}
        />
      );
    return release ? (
      <CourseRelease
        course={course}
        lessons={data.objectives.data}
        zh={zh}
        busy={courses.setCourseVisibility.isPending}
        onContent={() => changeSection('content')}
        onChange={(input) => courses.setCourseVisibility.mutate({ courseId, ...input })}
      />
    ) : (
      <CourseStudio
        key={courseId}
        courseId={courseId}
        userId={user?.id ?? ''}
        lessons={data.objectives.data}
        zh={zh}
      />
    );
  };

  const sections = [
    ...(wordCourse
      ? [{ key: 'content', label: zh ? '课程内容' : 'Curriculum', children: content(false) }]
      : [
          {
            key: 'outline',
            label: language === 'zh-Hans' ? '单元与路径' : 'Units & path',
            destroyOnHidden: false,
            children: data.objectives.isPending ? (
              <Card loading />
            ) : data.objectives.isError ? (
              <Alert
                type="error"
                message={t('loadError')}
                action={<Button onClick={() => void data.objectives.refetch()}>{t('retry')}</Button>}
              />
            ) : (
              <EducationCourseOutlineEditor
                userId={user?.id ?? ''}
                courseId={courseId}
                objectives={data.objectives.data ?? []}
              />
            ),
          },
          {
            key: 'objectives',
            label: t('objectives'),
            children: (
              <Card
                className="education-course-objectives-card"
                title={t('objectives')}
                extra={
                  <EducationResourceCreateButton
                    label={t('addObjective')}
                    noun={t('objectives')}
                    loading={data.createObjective.isPending}
                    memorySets={data.memorySets.data}
                    onSubmit={(title, recommendedMemorySetId) =>
                      data.createObjective.mutate({ title, recommendedMemorySetId, wordLesson: wordCourse })
                    }
                  />
                }
              >
                <QueryState query={data.objectives} emptyText={t('objectiveEmpty')}>
                  {(rows) => (
                    <Table
                      rowKey="id"
                      scroll={{ x: 'max-content' }}
                      pagination={{ pageSize: 10 }}
                      dataSource={rows}
                      columns={[
                        {
                          title: t('objectives'),
                          dataIndex: 'title',
                          render: (title: string, row) => (
                            <Link to={adminPaths.educationObjective(courseId, row.id)}>{title}</Link>
                          ),
                        },
                        {
                          title: t('memoryType'),
                          dataIndex: 'memoryContentType',
                          render: (value: string | undefined) => t(educationMemoryTypeLabel(value)),
                        },
                        {
                          title: t('review'),
                          dataIndex: 'reviewStatus',
                          render: (value?: string) => (
                            <Tag color={value === 'TeacherReviewed' ? 'green' : 'gold'}>
                              {value === 'TeacherReviewed' ? t('teacherReviewed') : t('unreviewed')}
                            </Tag>
                          ),
                        },
                        {
                          title: t('created'),
                          dataIndex: 'createdAt',
                          render: (date: string) => new Date(date).toLocaleDateString(),
                        },
                        {
                          title: '',
                          key: 'action',
                          render: (_: unknown, row) => (
                            <Space>
                              <Link to={adminPaths.educationObjective(courseId, row.id)}>
                                {t('manageContent')}
                              </Link>
                            </Space>
                          ),
                        },
                      ]}
                    />
                  )}
                </QueryState>
              </Card>
            ),
          },
          {
            key: 'assessments',
            label: t('assessment'),
            children: (
              <Card
                className="education-course-assessment-card"
                title={t('assessment')}
                extra={
                  <EducationResourceCreateButton
                    label={t('createAssessment')}
                    noun={t('assessment')}
                    loading={data.createAssessment.isPending}
                    onSubmit={(title) => data.createAssessment.mutate(title)}
                  />
                }
              >
                <Alert
                  type="info"
                  showIcon
                  message={t('publishedRevisionInfo')}
                  description={t('revisionDraftInfo')}
                  style={{ marginBottom: 16 }}
                />
                <QueryState query={data.assessments} emptyText={t('assessmentEmpty')}>
                  {(rows) => (
                    <Table
                      rowKey="id"
                      scroll={{ x: 'max-content' }}
                      pagination={false}
                      dataSource={rows}
                      columns={[
                        {
                          title: t('assessment'),
                          dataIndex: 'title',
                          render: (title: string, row) => (
                            <Link to={adminPaths.educationAssessment(row.id)}>{title}</Link>
                          ),
                        },
                        {
                          title: t('status'),
                          dataIndex: 'status',
                          render: (status: string, row) => (
                            <Space>
                              <Tag color={status === 'published' ? 'green' : 'gold'}>{status}</Tag>
                              {row.status === 'published' && (
                                <Tag color={row.isPublicPractice ? 'blue' : 'default'}>
                                  {row.isPublicPractice ? t('practiceVisible') : t('practiceHidden')}
                                </Tag>
                              )}
                            </Space>
                          ),
                        },
                        {
                          title: t('questions'),
                          dataIndex: 'questions',
                          render: (questions: unknown[]) => questions.length,
                        },
                        { title: t('version'), dataIndex: 'version' },
                        {
                          title: '',
                          key: 'action',
                          render: (_: unknown, row) => (
                            <Space wrap>
                              <Link to={adminPaths.educationAssessment(row.id)}>
                                {row.status === 'draft' ? t('editDraft') : t('view')}
                              </Link>
                              {row.status === 'published' && (
                                <>
                                  {!course?.isPlatformCourse && (
                                    <Link
                                      to={`${adminPaths.educationFamilyAssignments}?courseId=${encodeURIComponent(courseId)}&assessmentId=${encodeURIComponent(row.id)}`}
                                    >
                                      {language === 'zh-Hans' ? '分配给孩子' : 'Assign to children'}
                                    </Link>
                                  )}
                                  <Popconfirm
                                    title={row.isPublicPractice ? t('hidePractice') : t('showPracticeConfirm')}
                                    description={!row.isPublicPractice ? t('showPracticeConfirm') : undefined}
                                    okText={row.isPublicPractice ? t('unpublish') : t('showPractice')}
                                    cancelText={t('cancel')}
                                    onConfirm={() =>
                                      data.setAssessmentPublicPractice.mutate({
                                        assessmentId: row.id,
                                        isPublicPractice: !row.isPublicPractice,
                                        notConfidentialExamContent: !row.isPublicPractice,
                                      })
                                    }
                                  >
                                    <Button size="small" loading={data.setAssessmentPublicPractice.isPending}>
                                      {row.isPublicPractice ? t('hidePractice') : t('showPractice')}
                                    </Button>
                                  </Popconfirm>
                                  <Button
                                    size="small"
                                    loading={creatingRevisionId === row.id}
                                    disabled={
                                      revisionGate.current ||
                                      (!!creatingRevisionId && creatingRevisionId !== row.id)
                                    }
                                    onClick={() => void createRevision(row.id, row.version)}
                                  >
                                    {t('createRevisionDraft')}
                                  </Button>
                                </>
                              )}
                            </Space>
                          ),
                        },
                      ]}
                    />
                  )}
                </QueryState>
              </Card>
            ),
          },
        ]),
    ...(course && !course.isPlatformCourse
      ? [
          {
            key: 'classrooms',
            label: t('classrooms'),
            children: (
              <Card
                className="education-course-classrooms-card"
                title={t('classrooms')}
                extra={<Link to={adminPaths.educationClassrooms}>{t('openClassrooms')}</Link>}
              >
                <Typography.Paragraph type="secondary">{t('classroomManagementHelp')}</Typography.Paragraph>
                <QueryState query={associations.classrooms} emptyText={t('noClassrooms')}>
                  {(rows) => (
                    <Table
                      size="small"
                      rowKey="classroomId"
                      scroll={{ x: 'max-content' }}
                      pagination={false}
                      dataSource={rows}
                      columns={[
                        { title: t('classroom'), dataIndex: 'classroomName' },
                        {
                          title: t('attachedOn'),
                          dataIndex: 'attachedAtUtc',
                          render: (date: string) => new Date(date).toLocaleDateString(),
                        },
                        {
                          title: '',
                          render: (_: unknown, row) => (
                            <Popconfirm
                              title={t('unlinkTitle')}
                              description={t('unlinkDescription')}
                              okText={t('unlink')}
                              cancelText={t('cancel')}
                              onConfirm={() => associations.detach.mutate(row.classroomId)}
                            >
                              <Button danger loading={associations.detach.isPending}>
                                {t('unlink')}
                              </Button>
                            </Popconfirm>
                          ),
                        },
                      ]}
                    />
                  )}
                </QueryState>
              </Card>
            ),
          },
        ]
      : []),
    ...(course
      ? [
          {
            key: 'settings',
            label: wordCourse ? (zh ? '课程资料' : 'Course details') : t('courseSettings'),
            children: (
              <div className={wordCourse ? 'studio-info studio-word-info' : 'studio-info'}>
                <CourseCoverSettings key={course.id} course={course} userId={user?.id ?? ''} />
                <Card
                  title={t('editCourseTitle')}
                  extra={<Button onClick={() => setTitleModalOpen(true)}>{t('editTitle')}</Button>}
                >
                  <Typography.Text>{course.title}</Typography.Text>
                </Card>
                <Card title={language === 'zh-Hans' ? '课程介绍' : 'Course description'}>
                  <Input.TextArea
                    aria-label={language === 'zh-Hans' ? '课程介绍' : 'Course description'}
                    value={description}
                    maxLength={500}
                    showCount
                    rows={3}
                    onChange={(event) => setDescription(event.target.value)}
                  />
                  <Button
                    type="primary"
                    style={{ marginTop: 12 }}
                    loading={courses.updateCourseDescription.isPending}
                    disabled={description.trim() === (course.description ?? '')}
                    onClick={() =>
                      courses.updateCourseDescription.mutate({ courseId, description: description.trim() || null })
                    }
                  >
                    {language === 'zh-Hans' ? '保存介绍' : 'Save description'}
                  </Button>
                </Card>
                <EducationCourseAudienceForm
                  course={course}
                  saving={courses.updateCourseAudience.isPending}
                  onSave={(audience) => courses.updateCourseAudience.mutateAsync({ courseId, audience })}
                />
                {!wordCourse && (
                  <Card title={t('publicVisibility')}>
                    <Typography.Paragraph type="secondary">
                      {t('publicVisibilityDescription')}
                    </Typography.Paragraph>
                    <Space wrap>
                      <Tag color={course.isPublic ? 'green' : 'default'}>
                        {course.isPublic ? t('publicStatus') : t('privateStatus')}
                      </Tag>
                      <Typography.Text type="secondary">
                        {course.isPublic ? t('publicVisibilityOn') : t('publicVisibilityOff')}
                      </Typography.Text>
                    </Space>
                    <div style={{ marginTop: 16 }}>
                      <CourseVisibilityButton
                        key={course.id}
                        isPublic={course.isPublic}
                        busy={courses.setCourseVisibility.isPending}
                        onChange={(input) => courses.setCourseVisibility.mutate({ courseId, ...input })}
                      />
                    </div>
                  </Card>
                )}
              </div>
            ),
          },
        ]
      : []),
    ...(wordCourse ? [{ key: 'release', label: zh ? '发布管理' : 'Publishing', children: content(true) }] : []),
  ];

  const tab = sections.find((item) => item.key === params.get('section'))?.key ?? sections[0].key;
  const lessons = data.objectives.data ?? [];
  const published = lessons.filter((lesson) => lesson.hasPublicPractice).length;
  return (
    <PortalPageContainer
      className="education-course-page"
      eyebrow={course?.isPlatformCourse ? (zh ? '平台课程' : 'Platform course') : t('courseEyebrow')}
      title={course?.title ?? t('courseEyebrow')}
      description={wordCourse ? undefined : t('courseDescription')}
      actions={
        wordCourse && course ? (
          <div className="studio-summary">
            <Tag color={course.isPublic ? 'green' : 'default'}>
              {course.isPublic ? (zh ? '已公开' : 'Public') : zh ? '未公开' : 'Not public'}
            </Tag>
            {data.objectives.isSuccess && (
              <span>
                {zh
                  ? `已发布练习 ${published}/${lessons.length} 课节`
                  : `Practice published for ${published}/${lessons.length} lessons`}
              </span>
            )}
          </div>
        ) : undefined
      }
      navigation={
        <EducationBackLink to={adminPaths.educationCourses}>
          {language === 'zh-Hans' ? '返回课程列表' : 'Back to courses'}
        </EducationBackLink>
      }
    >
      <Modal
        title={t('editTitle')}
        open={titleModalOpen}
        okText={t('saveTitle')}
        cancelText={t('cancel')}
        confirmLoading={courses.updateCourseTitle.isPending}
        okButtonProps={{ disabled: !title.trim() || title.trim() === course?.title }}
        onCancel={() => setTitleModalOpen(false)}
        onOk={async () => {
          await courses.updateCourseTitle.mutateAsync({ courseId, title: title.trim() });
          setTitleModalOpen(false);
        }}
      >
        <Input
          aria-label={t('updateTitle')}
          value={title}
          maxLength={200}
          onChange={(event) => setTitle(event.target.value)}
        />
      </Modal>
      {courses.courses.isPending ? (
        <Skeleton active />
      ) : !course ? (
        <Alert
          type="error"
          message={t('loadError')}
          action={<Button onClick={() => void courses.courses.refetch()}>{t('retry')}</Button>}
        />
      ) : (
        <Tabs
          key={course.id}
          className="education-course-tabs"
          activeKey={tab}
          onChange={changeSection}
          items={sections}
        />
      )}
    </PortalPageContainer>
  );

  async function createRevision(assessmentId: string, expectedVersion: number) {
    if (revisionGate.current) return;
    revisionGate.current = true;
    setCreatingRevisionId(assessmentId);
    try {
      const draft = await data.createRevisionDraft.mutateAsync({ assessmentId, expectedVersion });
      navigate(adminPaths.educationAssessment(draft.id));
    } catch {
      revisionGate.current = false;
      setCreatingRevisionId(null);
    }
  }
}
